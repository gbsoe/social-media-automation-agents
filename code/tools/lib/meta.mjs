// Facebook Page and Instagram, through Meta's official Graph API.
// Every platform file has the same parts:
//   identity()            the name of the account that the key belongs to
//   prepare(post, saved)  everything before the last step. Nothing is public yet
//   send(post, ready)     the one call that makes the post public. Gives its id
//   confirm(post, sent)   reads the post back and gives its public address
import { addSecret, needEnv, sleep } from './base.mjs';
import { config } from './config.mjs';
import { PlatformError, StillBusy, metaError } from './errors.mjs';
import { request } from './http.mjs';

const MINUTE = 60_000;
const version = () => { const v = config().get('META_API_VERSION'); if (!v) throw new PlatformError('facebook', 'META_API_VERSION is missing in config.md', 'platform'); return v; };
const id = (name) => { const v = needEnv(name); if (!/^\d+$/.test(v)) throw new PlatformError('facebook', `${name} in .env must be a number`, 'platform'); return v; };

async function graph(platform, path, { key, form, timeout = MINUTE } = {}) {
  const a = await request(`https://graph.facebook.com/${version()}/${path}`, { method: form ? 'POST' : 'GET', form, headers: { authorization: `Bearer ${key}` }, timeout });
  if (!a.ok || !a.json || a.json.error) throw metaError(platform, a);
  return a.json;
}

let page = null;
/** The Page's name and its own key. Both Facebook and Instagram posts use that key. It stays in memory only. */
async function getPage() {
  if (!page) {
    const p = await graph('facebook', `${id('FB_PAGE_ID')}?fields=id,name,access_token`, { key: needEnv('META_TOKEN') });
    if (!p.access_token) throw new PlatformError('facebook', 'Meta gave no key for the Page. The system user needs full rights on the Page', 'platform');
    addSecret(p.access_token);
    page = { id: String(p.id ?? ''), name: p.name, key: p.access_token };
  }
  return page;
}
export const pageCall = async (platform, path, options = {}) => graph(platform, path, { ...options, key: (await getPage()).key });

async function sendFile(platform, address, data) {
  if (new URL(address).hostname !== 'rupload.facebook.com') throw new PlatformError(platform, 'Meta gave an unknown upload address', 'hold');
  const a = await request(address, { method: 'POST', body: data, headers: { authorization: `OAuth ${(await getPage()).key}`, offset: '0', file_size: String(data.length), 'content-type': 'application/octet-stream' }, timeout: 30 * MINUTE });
  if (!a.ok || a.json?.success !== true) throw metaError(platform, a);
}

/** When Meta says that a key ends. { valid, ends } with ends in milliseconds, or 0 for never. */
export async function keyInfo() {
  const key = needEnv('META_TOKEN');
  const d = (await graph('facebook', `debug_token?input_token=${encodeURIComponent(key)}`, { key })).data ?? {};
  const times = [d.expires_at, d.data_access_expires_at].filter((t) => t > 0).map((t) => t * 1000);
  return { valid: d.is_valid === true, ends: times.length ? Math.min(...times) : 0 };
}

// ---------- Facebook ----------

function photoForm(post, i, more) {
  const m = post.media[i]; const ending = /\.(png|gif)$/i.exec(m.name)?.[1].toLowerCase() ?? 'jpg';
  const form = new FormData();
  form.append('source', new Blob([m.data], { type: ending === 'jpg' ? 'image/jpeg' : `image/${ending}` }), `photo-${i + 1}.${ending}`);
  form.append('alt_text_custom', post.meta.alt_text[i]);
  for (const [k, v] of Object.entries(more)) form.append(k, v);
  return form;
}

export const facebook = {
  /** The number decides, because two Pages can have the same name. The name is looked at too. */
  async identity() {
    const p = await getPage(); const wanted = config().get('FACEBOOK_PAGE_ID');
    if (p.id !== wanted) return { found: `${p.name} (number ${p.id})`, wanted, setting: 'FACEBOOK_PAGE_ID' };
    return { found: p.name, wanted: config().get('FACEBOOK_PAGE'), setting: 'FACEBOOK_PAGE' };
  },

  async prepare(post) {
    const pageId = id('FB_PAGE_ID');
    if (post.row.format === 'carousel') {
      const photos = [];
      for (let i = 0; i < post.media.length; i++) photos.push((await pageCall('facebook', `${pageId}/photos`, { form: photoForm(post, i, { published: 'false' }), timeout: 5 * MINUTE })).id);
      return { photos };
    }
    if (post.row.format === 'video') {
      const started = await pageCall('facebook', `${pageId}/video_reels`, { form: { upload_phase: 'start' } });
      if (!started.video_id || !started.upload_url) throw new PlatformError('facebook', 'Meta did not start the video upload', 'again');
      await sendFile('facebook', started.upload_url, post.media[0].data);
      return { video: started.video_id };
    }
    return {};
  },

  async send(post, ready) {
    const pageId = id('FB_PAGE_ID');
    if (post.row.format === 'photo') { const a = await pageCall('facebook', `${pageId}/photos`, { form: photoForm(post, 0, { caption: post.caption }), timeout: 5 * MINUTE }); return a.post_id ?? a.id; }
    if (post.row.format === 'video') {
      const a = await pageCall('facebook', `${pageId}/video_reels`, { form: { upload_phase: 'finish', video_id: ready.video, video_state: 'PUBLISHED', description: post.caption, ...(post.meta.is_ai_generated ? { is_ai_generated: 'true' } : {}) } });
      return a.success === false ? undefined : ready.video;
    }
    const form = { message: post.caption };
    if (ready.photos) form.attached_media = JSON.stringify(ready.photos.map((p) => ({ media_fbid: p })));
    else if (post.row.link) form.link = post.row.link;
    return (await pageCall('facebook', `${pageId}/feed`, { form })).id;
  },

  async confirm(post, sent) {
    const video = post.row.format === 'video';
    for (let i = 0; video; i++) {
      const { status = {} } = await pageCall('facebook', `${sent}?fields=status`);
      // "ready" only means that the video was processed. Whether it is public stands in the last phase.
      const last = status.publishing_phase ?? {};
      if (last.status === 'complete' && (last.publish_status === undefined || last.publish_status === 'published')) break;
      if ([status.processing_phase?.status, status.publishing_phase?.status, status.video_status].includes('error')) throw new PlatformError('facebook', `Facebook could not finish the video. ${status.processing_phase?.error?.message ?? ''}`, 'hold');
      if (i >= 5) throw new PlatformError('facebook', 'Facebook did not say within five minutes that the video is public', 'hold');
      await sleep(MINUTE);
    }
    const a = await pageCall('facebook', `${sent}?fields=permalink_url${video ? '' : ',created_time'}`);
    return a.permalink_url && new URL(a.permalink_url, 'https://www.facebook.com').href;
  },
};

// ---------- Instagram ----------

/** Waits for a container. Looks once a minute, five times at most, as Meta asks. */
export async function waitForContainer(platform, look, saved) {
  for (let i = 0; i < 5; i++) {
    const { state, why } = await look();
    if (state === 'FINISHED') return;
    if (state === 'PUBLISHED') throw new PlatformError(platform, 'This was already published', 'hold');
    if (state === 'EXPIRED') throw new PlatformError(platform, 'The prepared post is older than 24 hours', 'again');
    if (state === 'ERROR') throw new PlatformError(platform, `${platform} could not use the file. ${why ?? ''}`, 'hold');
    await sleep(MINUTE);
  }
  throw new StillBusy(saved);
}

/** After an unclear answer to the last step: was the post published after all? This only looks, it never sends. */
export async function sendOnce(publish, look) {
  try { const sent = await publish(); if (sent) return sent; } catch (e) {
    const found = await look().catch(() => undefined);
    if (found) return found;
    throw e;
  }
  return look();
}

const igLook = (container) => async () => { const a = await pageCall('instagram', `${container}?fields=status_code,status`); return { state: a.status_code, why: a.status }; };

export const instagram = {
  async identity() { return { found: (await pageCall('instagram', `${id('IG_USER_ID')}?fields=username`)).username, wanted: config().get('INSTAGRAM_ACCOUNT'), setting: 'INSTAGRAM_ACCOUNT' }; },

  async prepare(post, saved) {
    const { meta, caption, row } = post; const ai = meta.is_ai_generated ? { is_ai_generated: 'true' } : {};
    const make = async (form) => pageCall('instagram', `${id('IG_USER_ID')}/media`, { form });
    let container = saved?.container;
    if (!container && row.format === 'photo') container = (await make({ image_url: meta.media_urls[0], caption, alt_text: meta.alt_text[0], ...ai })).id;
    else if (!container && row.format === 'carousel') {
      const children = [];
      for (let i = 0; i < post.media.length; i++) children.push((await make({ image_url: meta.media_urls[i], alt_text: meta.alt_text[i], is_carousel_item: 'true' })).id);
      for (const child of children) await waitForContainer('instagram', igLook(child));
      // The AI mark belongs only on this last container. On the single pictures it is an error.
      container = (await make({ media_type: 'CAROUSEL', children: children.join(','), caption, ...ai })).id;
    } else if (!container) {
      const a = await make({ media_type: 'REELS', upload_type: 'resumable', caption, share_to_feed: 'true', ...(Number.isInteger(meta.cover_ms) ? { thumb_offset: String(meta.cover_ms) } : {}), ...ai });
      if (!a.uri) throw new PlatformError('instagram', 'Meta gave no upload address', 'again');
      await sendFile('instagram', a.uri, post.media[0].data);
      container = a.id;
    }
    if (!container) throw new PlatformError('instagram', 'Meta gave no container', 'again');
    await waitForContainer('instagram', igLook(container), { container });
    return { container };
  },

  send(post, ready) {
    return sendOnce(
      async () => (await pageCall('instagram', `${id('IG_USER_ID')}/media_publish`, { form: { creation_id: ready.container } })).id,
      async () => {
        if ((await igLook(ready.container)()).state !== 'PUBLISHED') return undefined;
        const list = (await pageCall('instagram', `${id('IG_USER_ID')}/media?fields=id,caption&limit=5`)).data ?? [];
        return list.find((m) => (m.caption ?? '').trim() === post.caption)?.id;
      },
    );
  },

  async confirm(post, sent) { return (await pageCall('instagram', `${sent}?fields=permalink,media_product_type,timestamp`)).permalink; },
};
