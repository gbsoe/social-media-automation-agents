// Builds reports/review.html: every post as it would go out. The page has no scripts and loads nothing from the internet.
import path from 'node:path';
import { at, safeWrite } from './base.mjs';
import { DAYS, weekday } from './time.mjs';

const safe = (text) => String(text ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const address = (file) => safe('../' + path.relative(at(), file).split(path.sep).map(encodeURIComponent).join('/'));

export function buildReview(items, c, title) {
  const cards = items.map(({ n, post, wrong, notes, state }) => {
    const { row, meta } = post;
    const files = post.media.map((m, i) => (/\.(mp4|mov)$/i.test(m.name) || row.format === 'video' || row.platform === 'youtube'
      ? `<video controls preload="metadata" src="${address(m.path)}"></video>`
      : `<figure><img src="${address(m.path)}" alt="${safe(meta.alt_text?.[i])}"><figcaption>${safe(meta.alt_text?.[i])}</figcaption></figure>`)).join('');
    const facts = [
      ['Title', meta.title], ['Community', meta.community && `r/${meta.community}`], ['Flair', meta.flair], ['Tags', Array.isArray(meta.tags) ? meta.tags.join(', ') : ''], ['Topic', meta.topic_tag],
      ['Link', row.link], ['Link card', meta.link_attachment], ['Product', row.product], ['Offer', meta.offer], ['Marked as made with AI', meta.is_ai_generated ? 'yes' : 'no'],
      ['Photos and videos from', meta.photo_source], ['Music', meta.music_source], ['Notes', row.notes],
      ...(row.platform === 'youtube' ? [['Who can see it', 'everyone (YouTube, public)'], ['Made for kids', meta.made_for_kids ? 'yes' : 'no']] : []),
      ...(row.platform === 'reddit' ? [['Promotion', meta.is_promotion ? 'yes' : 'no']] : []), ['Public addresses', Array.isArray(meta.media_urls) ? meta.media_urls.join(' ') : ''],
    ].filter(([, v]) => v).map(([k, v]) => `<dt>${safe(k)}</dt><dd>${safe(v)}</dd>`).join('');
    const thumb = post.thumbnail ? `<figure><img src="${address(post.thumbnail.path)}" alt=""><figcaption>Thumbnail</figcaption></figure>` : '';
    return `<article class="${wrong.length ? 'bad' : ''}"><h2>${n}. ${DAYS[weekday(row.date)]} ${safe(row.date)}, ${safe(row.time)}</h2>
<p class="kind">${safe(row.platform)}, ${safe(row.format)} <b>${safe(state)}</b></p>
${wrong.map((w) => `<p class="wrong">Mistake: ${safe(w)}</p>`).join('')}${notes.map((w) => `<p class="note">Look at this: ${safe(w)}</p>`).join('')}
<div class="files">${files}${thumb}</div><pre>${safe(post.caption)}</pre><dl>${facts}</dl></article>`;
  }).join('\n');
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src 'self' file:; media-src 'self' file:; style-src 'unsafe-inline'">
<title>${safe(title)}</title><style>
:root{color-scheme:light dark}body{font:16px/1.5 system-ui,sans-serif;max-width:900px;margin:2rem auto;padding:0 1rem}
article{border:1px solid #8886;border-radius:12px;padding:1rem 1.25rem;margin:1.25rem 0}.bad{border-color:#c33}h2{margin:.2rem 0;font-size:1.15rem}.kind{margin:.2rem 0;opacity:.85}
.wrong{color:#c33;font-weight:600}.note{border-left:3px solid #c80;padding-left:.6rem}.files{display:flex;flex-wrap:wrap;gap:.75rem}figure{margin:0;max-width:260px}img,video{max-width:100%;max-height:420px;border-radius:8px}video{max-width:320px}
figcaption{font-size:.85rem;opacity:.8}pre{white-space:pre-wrap;overflow-wrap:anywhere;font:inherit;background:#8881;padding:.75rem;border-radius:8px}dl{display:grid;grid-template-columns:auto 1fr;gap:.15rem .9rem;font-size:.9rem}dt{opacity:.7}dd{margin:0;overflow-wrap:anywhere}
</style></head><body><h1>${safe(c.get('BRAND'))}: ${safe(title)}</h1><p>All times are in ${safe(c.get('TIMEZONE'))}. To approve, go back to the chat and type the number that is shown there.</p>
${cards || '<p>No posts.</p>'}</body></html>\n`;
  safeWrite(at('reports', 'review.html'), html);
  return at('reports', 'review.html');
}
