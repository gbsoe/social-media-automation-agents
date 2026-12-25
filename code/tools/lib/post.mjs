// Loads one post with all its files, and makes its fingerprint.
// The publisher sends exactly the bytes that were read here, so a file that changes later cannot slip in.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { at } from './base.mjs';
import { rowKey, several } from './calendar.mjs';
import { config } from './config.mjs';

const MAX_FILE = 1_000_000_000;
export const sha = (data) => crypto.createHash('sha256').update(data).digest('hex');

/** Reads a file of a post. It must be a normal file inside content/, also after following links. */
export function readContent(name) {
  if (!name || path.isAbsolute(name) || /^[a-z]:/i.test(name) || name.split(/[\\/]/).includes('..')) throw new Error(`"${name}" must be a file inside content/`);
  const full = at(name);
  let real;
  try { real = fs.realpathSync(full); } catch { throw new Error(`the file ${name} is missing`); }
  if (!real.startsWith(at('content') + path.sep)) throw new Error(`"${name}" must be a file inside content/`);
  const stat = fs.statSync(real);
  if (!stat.isFile()) throw new Error(`"${name}" is not a file`);
  if (stat.nlink > 1) throw new Error(`${name} has a second name somewhere else (a hard link). Make a real copy of the file`);
  if (stat.size > MAX_FILE) throw new Error(`${name} is bigger than 1 GB`);
  if (stat.size === 0) throw new Error(`${name} is empty`);
  return { name, path: real, data: fs.readFileSync(real) };
}

export function readText(name) {
  const f = readContent(name);
  try { f.text = new TextDecoder('utf-8', { fatal: true }).decode(f.data).replace(/\r\n/g, '\n').trim(); } catch { throw new Error(`${name} is not plain UTF-8 text`); }
  return f;
}

export const metaName = (captionFile) => captionFile.replace(/\.[^./\\]+$/, '') + '.meta.json';

/** Loads everything of a post. What cannot be read is listed in problems. */
export function loadPost(row) {
  const post = { row, key: rowKey(row), caption: '', meta: {}, media: [], thumbnail: null, problems: [], fingerprint: '', content: '' };
  const attempt = (work) => { try { return work(); } catch (e) { post.problems.push(e.message); return null; } };
  const caption = attempt(() => readText(row.caption_file));
  if (caption) post.caption = caption.text;
  const meta = caption && attempt(() => readText(metaName(row.caption_file)));
  if (meta) {
    const value = attempt(() => { try { return JSON.parse(meta.text); } catch { throw new Error(`${meta.name} is not correct JSON`); } });
    if (value && typeof value === 'object' && !Array.isArray(value)) post.meta = value; else if (value !== null) post.problems.push(`${meta.name} must start with { and end with }`);
  }
  for (const name of several(row.media_file)) { const f = attempt(() => readContent(name)); if (f) post.media.push({ ...f, sha: sha(f.data) }); }
  if (row.platform === 'youtube' && post.meta.thumbnail_file) {
    const beside = path.posix.join(path.posix.dirname(row.caption_file.replaceAll('\\', '/')), String(post.meta.thumbnail_file));
    const f = attempt(() => readContent(beside));
    if (f) post.thumbnail = { ...f, sha: sha(f.data) };
  }
  if (!post.problems.length) {
    const c = config();
    post.fingerprint = sha(JSON.stringify(['v1', c.get('BRAND_CODE'), c.get('COUNTRY_CODE'), row.date, row.time, row.platform, row.format, row.product, row.link,
      sha(caption.data), sha(meta.data), post.thumbnail?.sha ?? '', post.media.map((m) => m.sha)]));
    // The same post at another time or with another link has the same content.
    post.content = sha(JSON.stringify(['v1', row.platform, post.caption, String(post.meta.title ?? ''), post.media.map((m) => m.sha)]));
  }
  return post;
}
