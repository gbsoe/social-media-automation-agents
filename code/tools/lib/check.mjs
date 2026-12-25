// All checks before a post may be approved. Plain rules, no AI: a weak AI model cannot talk its way around them.
import path from 'node:path';
import { at, readJson, now } from './base.mjs';
import { AUTOMATIC, PLATFORMS, STATUSES, readCalendar, rowKey, several } from './calendar.mjs';
import { config, configMistakes } from './config.mjs';
import { publicAddress } from './http.mjs';
import { mp4Layout, pictureInfo, videoInfo } from './media.mjs';
import { loadPost } from './post.mjs';
import { dateIsReal, local, mondayOf, toMs } from './time.mjs';
import fs from 'node:fs';

const FORMATS = { youtube: ['short', 'long'], reddit: ['text', 'photo', 'link'], facebook: ['photo', 'carousel', 'video', 'text'], threads: ['photo', 'carousel', 'video', 'text'], instagram: ['photo', 'carousel', 'video'], tiktok: ['photo', 'carousel', 'video'] };
const MB = 1_000_000;
const letters = (text) => [...text].length;

/** Threads counts an emoji as its number of bytes, and any other character as one. */
export function threadsLength(text) {
  let n = 0;
  for (const { segment } of new Intl.Segmenter('en', { granularity: 'grapheme' }).segment(text)) {
    n += /\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(segment) ? Buffer.byteLength(segment) : letters(segment);
  }
  return n;
}

const addresses = (text) => [...new Set((text.match(/https?:\/\/[^\s<>"']+/gi) ?? []).map((a) => a.replace(/[.,;:!?)\]]+$/, '')))];
const plain = (text) => text.normalize('NFKC').replace(/[\u200B-\u200D\u2060\uFEFF\u00AD]/g, '').toLowerCase();

/** Finds a word or phrase. In scripts with spaces it must be a whole word, in others (such as Thai or Chinese) any place counts. */
export function hasWord(text, word) {
  const w = plain(word).trim(); const t = plain(text).replace(/\s+/g, ' ');
  if (!w) return false;
  if (/[\p{Script=Han}\p{Script=Thai}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u.test(w)) return t.includes(w);
  return new RegExp(`(?<![\\p{L}\\p{N}])${w.replace(/\s+/g, ' ').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'u').test(t);
}

const MONEY = /(?:[$€£¥₹฿₫₱₩₽]|(?<![\p{L}])(?:usd|eur|gbp|sgd|myr|idr|thb|php|vnd|inr|aud|nzd|cad|hkd|twd|jpy|krw|cny|aed|sar|chf|s\$|rm|rp))\.?\s?\d[\d.,]*|(?<!\d)\d[\d.,]*\s?(?:[€£¥฿₫₱₩₽]|(?:usd|eur|gbp|sgd|myr|idr|thb|php|vnd|inr|aud|cad|hkd|dollars?|euros?|pounds?|rupiah|ringgit|baht|pesos?|rupees?|yen)(?![\p{L}]))/giu;
const PERCENT_OFF = /\d+\s?%\s*(?:off|discount|less|cheaper|sale|diskon|potongan|rabatt|de descuento|de réduction|de desconto|korting|sconto|ลด|折)|(?:off|discount|save|diskon|hemat|rabatt|descuento|réduction|desconto|korting|sconto|ลด)\s*(?:of|up to|sampai|hingga|bis zu|de|di)?\s*\d+\s?%/giu;

/** The offers that a post names, by their code or in its .meta.json file. */
export function offersIn(post, c) {
  const text = [post.caption, post.meta.title ?? ''].join('\n');
  return c.offers.filter((o) => o.code && (hasWord(text, o.code) || post.meta.offer === o.code));
}

/**
 * Everything that is wrong with one post. Mistakes stop the approval. Notes are only shown to the person.
 * With sending = true the saved product list is left out, because the publisher asks the website itself.
 */
export function checkPost(post, c, sending = false) {
  const { row, meta, caption, media } = post;
  const wrong = [...post.problems]; const notes = [];
  const must = (ok, text) => { if (!ok) wrong.push(text); };
  const isText = (v) => typeof v === 'string';
  if (post.problems.length) return { wrong, notes };
  const p = row.platform;
  const isVideo = row.format === 'video' || p === 'youtube';
  const title = isText(meta.title) ? meta.title.trim() : '';
  const alt = Array.isArray(meta.alt_text) ? meta.alt_text : [];
  const words = [caption, title, ...alt.filter(isText), ...(Array.isArray(meta.tags) ? meta.tags : []), meta.topic_tag ?? ''].join('\n');

  must(caption.length > 0, 'the caption is empty');
  must(typeof meta.is_ai_generated === 'boolean', 'is_ai_generated must be true or false');
  if (isVideo && meta.is_ai_generated !== true && media.some((m) => fs.existsSync(path.join(path.dirname(m.path), 'clip.mp4')))) wrong.push('there is an AI scene (clip.mp4) in this folder, so is_ai_generated must be true');

  // Rights (guide-care.md, section 3). Both words are asked for, so that a forgotten one stops the post too.
  if (media.length || meta.photo_source !== undefined) {
    must(['brand', 'customer'].includes(meta.photo_source), 'photo_source must be "brand" (pictures and videos of the brand) or "customer" (a customer\'s photo, video or review)');
    if (meta.photo_source === 'customer') must(/(^|[^\p{L}\p{N}])P-\d+/u.test(row.notes), 'this is marked as a customer\'s photo or review, so the notes column needs the number of the written permission, like P-012');
  }
  if (isVideo || meta.music_source !== undefined) {
    must(['none', 'music_via', 'other'].includes(meta.music_source), 'music_source must be "none", "music_via" (made or taken as MUSIC_VIA in config.md says) or "other"');
    if (meta.music_source === 'music_via') must(!['', 'none'].includes(c.get('MUSIC_VIA')), 'music_source is "music_via", but MUSIC_VIA in config.md is none');
    if (meta.music_source === 'other') must(/(^|[^\p{L}\p{N}])M-\d+/u.test(row.notes), 'this music is not from MUSIC_VIA, so the notes column needs the number of the licence, like M-004');
  }

  // Files
  const count = media.length;
  if (['photo', 'video'].includes(row.format) || p === 'youtube') must(count === 1, `it needs exactly one file, not ${count}`);
  if (['text', 'link'].includes(row.format)) must(count === 0, 'a text or link post may not have a file');
  if (row.format === 'carousel') { const most = p === 'threads' ? 20 : 10; must(count >= 2 && count <= most, `a carousel needs 2 to ${most} pictures, not ${count}`); }
  if (count && !isVideo) must(alt.length === count && alt.every((a) => isText(a) && a.trim()), `alt_text needs one description for each picture (${count})`);
  must(alt.every((a) => isText(a) && letters(a) <= 1000), 'a picture description is longer than 1,000 characters');
  const shapes = new Set();
  for (const m of media) {
    if (isVideo) checkVideo(m, row, must); else {
      const i = pictureInfo(m.data); const size = m.data.length;
      if (!i) { wrong.push(`${m.name} is not a picture that this program knows. Use JPEG`); continue; }
      const shape = i.width / i.height; shapes.add(shape.toFixed(2));
      if (p === 'instagram') { must(i.type === 'jpeg', `${m.name} is ${i.type.toUpperCase()}. Instagram takes only JPEG`); must(size <= 8 * MB, `${m.name} is over 8 MB`); must(shape >= 0.795 && shape <= 1.915, `${m.name} has a shape that Instagram refuses. It must be between 4:5 and 1.91:1`); must(i.width >= 320 && i.width <= 1440, `${m.name} is ${i.width} pixels wide. Instagram takes 320 to 1440`); }
      if (p === 'threads') { must(['jpeg', 'png'].includes(i.type), `${m.name}: Threads takes only JPEG or PNG`); must(size <= 8 * MB, `${m.name} is over 8 MB`); must(shape <= 10 && shape >= 0.1, `${m.name} is too long or too wide for Threads`); must(i.width >= 320 && i.width <= 1440, `${m.name} is ${i.width} pixels wide. Threads takes 320 to 1440`); }
      if (p === 'facebook') { must(['jpeg', 'png', 'gif'].includes(i.type), `${m.name}: use JPEG for Facebook`); must(size <= 4 * MB, `${m.name} is over 4 MB. Meta's pages name 4 MB and 10 MB for Facebook, so this keeps to the smaller one`); if (i.type === 'png' && size > MB) notes.push(`${m.name} is a PNG over 1 MB and may look blurred on Facebook. JPEG is better`); }
      if (p === 'reddit' || p === 'tiktok') must(['jpeg', 'png'].includes(i.type), `${m.name}: use JPEG or PNG`);
    }
  }
  if (row.format === 'carousel' && shapes.size > 1) notes.push('the pictures have different shapes. Instagram cuts all of them to the shape of the first one');

  // Files that Meta downloads by itself need a public address
  const needsAddress = (p === 'instagram' && ['photo', 'carousel'].includes(row.format)) || (p === 'threads' && row.format !== 'text');
  if (needsAddress) must(Array.isArray(meta.media_urls) && meta.media_urls.length === count && meta.media_urls.every((u) => isText(u) && publicAddress(u)), `media_urls in the .meta.json file needs one public https address for each file (${count}), in the same order`);

  // Text limits
  if (p === 'instagram') { must(letters(caption) <= 2200, `the caption has ${letters(caption)} characters. Instagram takes 2,200`); must((caption.match(/#[\p{L}\p{N}_]+/gu) ?? []).length <= 30, 'more than 30 hashtags'); must((caption.match(/@[\w.]+/g) ?? []).length <= 20, 'more than 20 mentions'); }
  if (p === 'tiktok') must(letters(caption) <= 2200, `the caption has ${letters(caption)} characters. This guide allows 2,200 for TikTok`);
  if (p === 'threads') {
    must(threadsLength(caption) <= 500, `the text counts as ${threadsLength(caption)} characters. Threads takes 500, and an emoji counts as several`);
    const link = threadsLink(post);
    must(new Set([...addresses(caption), ...(link ? [link] : [])]).size <= 5, 'more than 5 links');
    if (meta.topic_tag) must(isText(meta.topic_tag) && letters(meta.topic_tag) <= 50 && !/[.&]/.test(meta.topic_tag), 'topic_tag may have 1 to 50 characters, no full stop and no &');
    if (meta.link_attachment) must(row.format === 'text' && publicAddress(meta.link_attachment), 'link_attachment must be a public https address, and only for a text post');
  }
  if (p === 'youtube') {
    must(title && letters(title) <= 100 && !/[<>]/.test(title), 'the title needs 1 to 100 characters, without < or >');
    must(letters(caption) <= 5000 && !/[<>]/.test(caption), 'the description may have 5,000 characters, without < or >');
    must(Array.isArray(meta.tags) && meta.tags.every((t) => isText(t) && t.trim() && !/[<>,]/.test(t)), 'tags must be a list of words, without commas');
    if (Array.isArray(meta.tags)) must(meta.tags.reduce((n, t) => n + letters(String(t)) + (/\s/.test(t) ? 2 : 0) + 1, -1) <= 500, 'the tags have more than 500 characters together');
    must(typeof meta.made_for_kids === 'boolean', 'made_for_kids must be true or false');
    if (post.thumbnail) { const i = pictureInfo(post.thumbnail.data); must(i && ['jpeg', 'png'].includes(i.type) && post.thumbnail.data.length <= 50 * MB, 'the thumbnail must be a JPEG or PNG of 50 MB at most'); } else if (row.format === 'long') notes.push('no thumbnail. YouTube will choose one');
  }
  if (p === 'reddit') {
    must(isText(meta.community) && c.communities.includes(meta.community.toLowerCase()), `the community r/${meta.community ?? '?'} is not in REDDIT_COMMUNITIES in config.md`);
    must(title && letters(title) <= 300, 'the title needs 1 to 300 characters');
    must(meta.says_it_is_the_brand === true, 'says_it_is_the_brand must be true, and the text must say so');
    must(typeof meta.is_promotion === 'boolean', 'is_promotion must be true or false');
    if (row.format === 'link') must(row.link, 'a link post needs a link');
  }
  // Facebook has a mark for Reels only. For pictures and texts its page names none.
  if (meta.is_ai_generated === true && (['threads', 'reddit'].includes(p) || (p === 'facebook' && !isVideo))) must(/(?<![\p{L}])(AI|KI|IA|A\.I\.)(?![\p{L}])/u.test(caption), 'this kind of post has no sure AI mark, so the text itself must say what was made with AI');

  // Links
  if (row.link) {
    const link = publicAddress(row.link);
    must(link, 'the link must be a public https address');
    if (link && p !== 'reddit') must(sameSite(link.hostname, new URL(c.get('SHOP_URL')).hostname), `the link goes to ${link.hostname}, not to the brand's website`);
    if (['facebook', 'youtube'].includes(p) && row.format !== 'text' && !caption.includes(row.link)) notes.push('the link is not in the text, so customers will not see it');
  }
  for (const a of addresses(caption)) { const u = publicAddress(a); if (!u || !sameSite(u.hostname, new URL(c.get('SHOP_URL')).hostname)) notes.push(`the text has an address outside the brand's website: ${a}`); }

  // Offers, prices and words
  const named = offersIn(post, c);
  for (const o of named) must(row.date >= o.first && row.date <= o.last, `the offer ${o.code} runs from ${o.first} to ${o.last}, not on ${row.date}`);
  if (meta.offer) must(c.offers.some((o) => o.code === meta.offer), `the offer "${meta.offer}" is not in config.md`);
  const allowed = plain(named.map((o) => o.words).join(' ')).replace(/\s+/g, '');
  for (const found of words.match(MONEY) ?? []) must(allowed.includes(plain(found).replace(/\s+/g, '').replace(/[.,]+$/, '')), `it names a price or amount ("${found.trim()}"). Prices are not allowed, because they can change. Only the words of an offer in config.md may name one`);
  for (const found of words.match(PERCENT_OFF) ?? []) { const n = /\d+/.exec(found)[0]; must(allowed.includes(`${n}%`), `it promises "${found.trim()}", but names no offer from config.md with ${n}%`); }
  for (const w of c.list('FORBIDDEN_WORDS')) must(!hasWord(words, w), `it has the forbidden word "${w}"`);
  for (const w of c.list('REQUIRED_TEXT')) must(plain(caption).replace(/\s+/g, ' ').includes(plain(w).replace(/\s+/g, ' ').trim()), `the text must have: "${w}"`);

  // Products
  const list = sending ? null : readJson(at('content', 'products.json'), null)?.products;
  for (const id of sending ? [] : several(row.product)) {
    const product = list?.find((x) => x.id === id);
    if (!list) { wrong.push('content/products.json is missing. Run: node tools/fetch_products.mjs'); break; }
    must(product, `the product "${id}" is not in the product list. Use its id from content/products.json`);
    if (product) must(product.available, `the product "${id}" was sold out when the list was last read`);
  }
  if (!row.product && p !== 'reddit') notes.push('no product is named in the product column, so its stock will not be checked');
  if (row.product && count && !isVideo) {
    const known = new Set((list ?? []).flatMap((x) => (x.photos ?? []).map((f) => f.sha)));
    if (media.some((m) => !known.has(m.sha))) notes.push('a picture is not an unchanged photo from the website. Look closely: is it the real product?');
  }
  return { wrong: [...new Set(wrong)], notes: [...new Set(notes)] };
}

const sameSite = (host, shop) => { const a = host.replace(/^www\./, ''); const b = shop.replace(/^www\./, ''); return a === b || a.endsWith('.' + b); };
export const threadsLink = (post) => (post.row.format === 'text' ? post.meta.link_attachment || post.row.link || '' : '');

function checkVideo(m, row, must) {
  const layout = mp4Layout(m.data); const p = row.platform;
  if (!layout.isMp4) { must(false, `${m.name} is not an MP4 video`); return; }
  const v = videoInfo(m.path);
  if (!v) { must(false, `${m.name} cannot be played. Make it again`); return; }
  const shape = v.width / v.height; const size = m.data.length;
  const between = (n, a, b) => n >= a - 0.05 && n <= b + 0.05;
  must(['h264', 'hevc'].includes(v.codec), `${m.name} is ${v.codec}. Use H.264`);
  must(!v.audio || v.audio === 'aac', `${m.name} has ${v.audio} sound. Use AAC`);
  if (p !== 'youtube') must(layout.indexFirst && !layout.editList, `${m.name} is not ready for Instagram and Threads. Run: node tools/finish_media.mjs ${m.name}`);
  const slow = p === 'facebook' ? 24 : 23;
  // The number of frames a second is measured, so 24 can come out as 23.9.
  if (p !== 'youtube') must(v.fps >= slow - 0.2 && v.fps <= 60.2, `${m.name} has ${v.fps.toFixed(1)} frames a second. It must be ${slow} to 60`);
  if (p === 'instagram') { must(between(v.seconds, 3, 900), `${m.name} is ${v.seconds.toFixed(1)} seconds long. Instagram takes 3 seconds to 15 minutes`); must(size <= 300 * MB, `${m.name} is over 300 MB`); must(v.width <= 1920, `${m.name} is wider than 1920 pixels`); }
  if (p === 'facebook') { must(between(v.seconds, 3, 90), `${m.name} is ${v.seconds.toFixed(1)} seconds long. A Facebook Reel takes 3 to 90`); must(Math.abs(shape - 9 / 16) < 0.01, `${m.name} must be 9:16, such as 1080 x 1920`); must(v.width >= 540 && v.height >= 960, `${m.name} must be at least 540 x 960`); }
  if (p === 'threads') { must(v.seconds > 0 && v.seconds <= 300, `${m.name} is longer than 5 minutes`); must(v.width <= 1920, `${m.name} is wider than 1920 pixels`); }
  if (p === 'youtube' && row.format === 'short') { must(v.seconds <= 180, `${m.name} is longer than 3 minutes, so it is not a Short`); must(shape <= 1.001, `${m.name} is wide. A Short is upright or square`); }
  if (p === 'youtube' && row.format === 'long') { must(v.seconds <= 900, `${m.name} is longer than 15 minutes`); must(shape > 1.001, `${m.name} must be wide, 16:9`); }
}

const pieces = (text) => { const w = plain(text).replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(Boolean); return new Set(w.length < 3 ? w : w.slice(2).map((_, i) => w.slice(i, i + 3).join(' '))); };
function alike(a, b) { const x = pieces(a); const y = pieces(b); if (!x.size || !y.size) return false; let both = 0; for (const s of x) if (y.has(s)) both++; return both / Math.min(x.size, y.size) >= 0.6; }

/**
 * Checks the whole calendar. `wrong` is a list of { line, key, text }. `posts` holds the open posts with their fingerprints.
 * The big files are dropped again after each check, so that a long calendar does not fill the memory.
 */
export function checkCalendar() {
  const c = config();
  const general = configMistakes(c);
  const { rows, mistakes } = readCalendar();
  const wrong = [...general, ...mistakes].map((text) => ({ line: 0, key: '', text }));
  const posts = new Map(); const notes = [];
  const seen = new Map(); const captions = new Map(); const reddit = [];
  const zoneOk = !general.some((g) => g.includes('TIMEZONE')); const shopOk = !general.some((g) => g.includes('SHOP_URL'));
  for (const row of rows) {
    const key = rowKey(row); const add = (text) => wrong.push({ line: row.line, key, text });
    const before = wrong.length;
    if (!PLATFORMS.includes(row.platform)) add(`"${row.platform}" is not a platform. Use one of: ${PLATFORMS.join(', ')}`);
    else if (!FORMATS[row.platform].includes(row.format)) add(`"${row.format}" is not a format for ${row.platform}. Use one of: ${FORMATS[row.platform].join(', ')}`);
    if (!STATUSES.includes(row.status)) add(`"${row.status}" is not a status. Use one of: ${STATUSES.join(', ')}`);
    if (!dateIsReal(row.date)) add(`"${row.date}" is not a real date. Write it like 2027-03-01`);
    else if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(row.time)) add(`"${row.time}" is not a time. Write it like 12:00`);
    else if (zoneOk && Number.isNaN(toMs(row.date, row.time, c.get('TIMEZONE')))) add('this time does not exist on that day, because the clocks change');
    if (row.status === 'uploaded' && row.platform !== 'youtube') add('only YouTube rows can be "uploaded"');
    if (row.status === 'scheduled' && row.platform !== 'tiktok') add('only TikTok rows can be "scheduled"');
    if (row.status === 'live' && !publicAddress(row.live_url)) add('a live row needs its address in live_url');
    if (seen.has(key)) add(`the same platform, date and time is already in line ${seen.get(key)}`); else seen.set(key, row.line);
    for (const [name, off] of [['threads', !c.yes('THREADS')], ['youtube', !c.yes('YOUTUBE')], ['reddit', !c.yes('REDDIT')]]) if (row.platform === name && off && ['draft', 'approved', 'changes', 'uploaded'].includes(row.status)) add(`${name} is turned off in config.md`);
    if (wrong.length > before || !shopOk) continue;

    const open = ['draft', 'changes', 'approved', 'uploaded'].includes(row.status);
    let post = null;
    if (open) {
      post = loadPost(row);
      const result = checkPost(post, c);
      for (const text of result.wrong) add(text);
      for (const text of result.notes) notes.push({ line: row.line, key, text });
    }
    if (!['failed', 'removed'].includes(row.status)) {
      let text = post?.caption;
      if (!open) { try { text = loadPost({ ...row, media_file: '' }).caption; } catch { text = ''; } }
      if (text) {
        const same = `${row.platform}|${plain(text).replace(/\s+/g, ' ')}`;
        if (captions.has(same) && row.platform !== 'reddit') { if (open) add(`the same text was already used on ${row.platform} in line ${captions.get(same)}`); } else captions.set(same, row.line);
        if (row.platform === 'reddit') reddit.push({ row, key, text, open, post, meta: post?.meta ?? loadPost({ ...row, media_file: '' }).meta });
      }
    }
    if (post) {
      const { data: _drop, ...thumb } = post.thumbnail ?? {};
      posts.set(key, { ...post, thumbnail: post.thumbnail ? thumb : null, media: post.media.map(({ data: _d, ...m }) => ({ ...m, size: _d.length })) });
    }
  }

  // Not more than two posts for each platform in 24 hours
  if (zoneOk) {
    for (const platform of AUTOMATIC) {
      const times = rows.filter((r) => r.platform === platform && ['draft', 'changes', 'approved', 'uploaded', 'live', 'held'].includes(r.status)).map((r) => ({ r, ms: toMs(r.date, r.time, c.get('TIMEZONE')) })).filter((x) => x.ms).sort((a, b) => a.ms - b.ms);
      times.forEach((x, i) => { if (i >= 2 && x.ms - times[i - 2].ms < 86_400_000 && ['draft', 'changes', 'approved', 'uploaded'].includes(x.r.status)) wrong.push({ line: x.r.line, key: rowKey(x.r), text: `this is the third post on ${platform} within 24 hours. The most is two` }); });
    }
  }

  // Reddit's own rules
  reddit.sort((a, b) => (a.key < b.key ? -1 : 1));
  reddit.forEach((x, i) => {
    const add = (text) => { if (x.open) wrong.push({ line: x.row.line, key: x.key, text }); };
    const earlier = reddit.slice(0, i);
    const week = earlier.filter((y) => mondayOf(y.row.date) === mondayOf(x.row.date));
    if (week.length >= 2) add('there are already two Reddit posts in this week');
    if (week.some((y) => y.meta.community?.toLowerCase() === x.meta.community?.toLowerCase())) add('there is already a post for this community in this week');
    const twin = earlier.find((y) => alike(y.text, x.text));
    if (twin) add(`the text is almost the same as the Reddit post in line ${twin.row.line}`);
    if (x.meta.is_promotion && reddit.slice(Math.max(0, i - 9), i).some((y) => y.meta.is_promotion)) add('only one of ten Reddit posts may be a promotion');
  });
  return { rows, posts, wrong, notes };
}

export const today = () => local(now(), config().get('TIMEZONE')).date;
