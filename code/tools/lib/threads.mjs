// Threads, through its official API. The parts are explained in meta.mjs.
import { needEnv, sleep } from './base.mjs';
import { threadsLink } from './check.mjs';
import { config } from './config.mjs';
import { PlatformError, metaError } from './errors.mjs';
import { request } from './http.mjs';
import { sendOnce, waitForContainer } from './meta.mjs';

const HOST = 'https://graph.threads.com';
const user = () => { const v = needEnv('THREADS_USER_ID'); if (!/^\d+$/.test(v)) throw new PlatformError('threads', 'THREADS_USER_ID in .env must be a number', 'platform'); return v; };

/** Threads' own pages show the key as a field, not as a header. It never gets into a log. */
export async function threadsCall(path, form) {
  const key = needEnv('THREADS_TOKEN');
  const a = form ? await request(`${HOST}/v1.0/${path}`, { method: 'POST', form: { ...form, access_token: key } })
    : await request(`${HOST}/v1.0/${path}${path.includes('?') ? '&' : '?'}access_token=${encodeURIComponent(key)}`);
  if (!a.ok || !a.json || a.json.error) throw metaError('threads', a);
  return a.json;
}

/** Gets a new key for the old one. `first` turns the first key of one hour into one of 60 days. */
export async function newThreadsKey(first) {
  const old = encodeURIComponent(needEnv('THREADS_TOKEN'));
  const a = await request(HOST + (first ? `/access_token?grant_type=th_exchange_token&client_secret=${encodeURIComponent(needEnv('THREADS_APP_SECRET'))}&access_token=${old}` : `/refresh_access_token?grant_type=th_refresh_token&access_token=${old}`));
  if (!a.ok || !a.json?.access_token) throw metaError('threads', a);
  return { key: a.json.access_token, seconds: Number(a.json.expires_in) };
}

const look = (container) => async () => { const a = await threadsCall(`${container}?fields=status,error_message`); return { state: a.status, why: a.error_message }; };

export const threads = {
  async identity() {
    const me = await threadsCall('me?fields=id,username');
    if (String(me.id) !== user()) return { found: `the account with the number ${me.id}`, wanted: user(), setting: 'THREADS_USER_ID (in .env)' };
    return { found: me.username, wanted: config().get('THREADS_ACCOUNT'), setting: 'THREADS_ACCOUNT' };
  },

  async prepare(post, saved) {
    const { row, meta, media, caption } = post;
    const make = async (form) => { const c = (await threadsCall(`${user()}/threads`, form)).id; if (!c) throw new PlatformError('threads', 'Threads gave no container', 'again'); return c; };
    // Meta's page names this mark for the post itself, not for the single pictures of a carousel. If Threads does not know it, the post goes without it:
    // the text says it in any case (see check.mjs), and nothing is public yet at this point.
    const makePost = async (form) => {
      if (!meta.is_ai_generated) return make(form);
      try { return await make({ ...form, is_made_with_ai: 'true' }); } catch (e) { if (e.code !== '100') throw e; return make(form); }
    };
    const topic = meta.topic_tag ? { topic_tag: meta.topic_tag } : {};
    const file = (i) => ({ ...(row.format === 'video' ? { media_type: 'VIDEO', video_url: meta.media_urls[i] } : { media_type: 'IMAGE', image_url: meta.media_urls[i] }), ...(meta.alt_text?.[i] ? { alt_text: meta.alt_text[i] } : {}) });
    let container = saved?.container;
    if (!container) {
      if (row.format === 'text') { const link = threadsLink(post); container = await makePost({ media_type: 'TEXT', text: caption, ...(link ? { link_attachment: link } : {}), ...topic }); } else if (row.format === 'carousel') {
        const children = [];
        for (let i = 0; i < media.length; i++) children.push(await make({ ...file(i), is_carousel_item: 'true' }));
        await sleep(30_000);
        for (const child of children) await waitForContainer('threads', look(child));
        container = await makePost({ media_type: 'CAROUSEL', children: children.join(','), text: caption, ...topic });
      } else container = await makePost({ ...file(0), text: caption, ...topic });
      await sleep(30_000);
    }
    await waitForContainer('threads', look(container), { container });
    return { container };
  },

  send(post, ready) {
    return sendOnce(
      async () => (await threadsCall(`${user()}/threads_publish`, { creation_id: ready.container })).id,
      async () => {
        if ((await look(ready.container)()).state !== 'PUBLISHED') return undefined;
        const list = (await threadsCall('me/threads?fields=id,text&limit=5')).data ?? [];
        return list.find((m) => (m.text ?? '').trim() === post.caption)?.id;
      },
    );
  },

  async confirm(post, sent) { return (await threadsCall(`${sent}?fields=id,permalink,timestamp`)).permalink; },
};
