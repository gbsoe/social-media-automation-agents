// Reads config.md. A setting is a line like  BRAND: My Brand
// A list is a setting with nothing behind the colon, and lines that start with "- " under it.
import fs from 'node:fs';
import { at } from './base.mjs';
import { dateIsReal, zoneIsReal } from './time.mjs';

export const SETTINGS = ['BRAND', 'BRAND_CODE', 'COUNTRY', 'COUNTRY_CODE', 'SHOP_URL', 'SHOP_TYPE', 'PRODUCT_LIST', 'TIMEZONE', 'LANGUAGES',
  'LANGUAGE_CHECKERS', 'POST_TIME', 'FIRST_WEEK', 'FACEBOOK_PAGE', 'FACEBOOK_PAGE_ID', 'INSTAGRAM_ACCOUNT', 'TIKTOK_ACCOUNT', 'THREADS', 'THREADS_ACCOUNT', 'YOUTUBE',
  'YOUTUBE_CHANNEL', 'REDDIT', 'REDDIT_ACCOUNT', 'REDDIT_COMMUNITIES', 'META_API_VERSION', 'APPROVER', 'BACKUP_APPROVER', 'DISCLAIMER_ACCEPTED', 'OFFERS',
  'FORBIDDEN_WORDS', 'REQUIRED_TEXT', 'ADVERTISING_RULES', 'AI_VIDEO_VIA', 'VOICE_VIA', 'MUSIC_VIA', 'SFX_VIA', 'AI_MONTHLY_LIMIT_USD',
  'WEEKLY_MODEL', 'ELEVENLABS_VOICE_ID', 'GEMINI_VOICE', 'CHROME_SITES', 'COMMENTS', 'RESULTS', 'ANALYTICS', 'GA_PROPERTY_ID', 'ADS_DAILY_LIMIT', 'PICTURE_HOST', 'BACKUP_FOLDER', 'AGENT', 'COMPUTER', 'ALERTS', 'DATES'];
const known = new Set(SETTINGS);

export function parseConfig(text) {
  const values = {}; const lists = {}; const twice = [];
  let open = null;
  for (const line of text.replace(/^\uFEFF/, '').split(/\r?\n/)) {
    const m = /^\s*(?:[-*]\s+)?[`*]*([A-Z][A-Z0-9_]+)[`*]*\s*:[`*]*\s*(.*?)\s*$/.exec(line);
    if (m && known.has(m[1])) {
      const value = m[2].replace(/^`(.*)`$/, '$1');
      if (m[1] in values) twice.push(m[1]);
      values[m[1]] = /^(MISSING|none yet)$/i.test(value) ? '' : value;
      lists[m[1]] = [];
      open = value === '' ? m[1] : null;
      continue;
    }
    const item = /^\s*[-*]\s+(.*?)\s*$/.exec(line);
    if (item && open) { if (!/^(MISSING|none)$/i.test(item[1])) lists[open].push(item[1].replace(/^`(.*)`$/, '$1')); } else if (line.trim() !== '') open = null;
  }
  const get = (name) => values[name] ?? '';
  const list = (name) => (lists[name]?.length ? lists[name] : get(name).split(',').map((s) => s.trim()).filter(Boolean));
  const yes = (name) => /^yes$/i.test(get(name));
  const offers = (lists.OFFERS ?? []).map((line) => {
    const [code = '', first = '', last = '', words = ''] = line.split('|').map((s) => s.trim());
    return { code, first, last, words };
  });
  const communities = (lists.REDDIT_COMMUNITIES ?? []).map((line) => /^r\/([A-Za-z0-9_]{2,21})\b/.exec(line)?.[1].toLowerCase()).filter(Boolean);
  return { get, list, yes, offers, communities, twice };
}

let cache = null;
export function config() {
  if (!cache) {
    let text;
    try { text = fs.readFileSync(at('config.md'), 'utf8'); } catch { throw new Error('config.md is missing. Copy config.example.md to config.md and fill it in'); }
    cache = parseConfig(text);
  }
  return cache;
}

/** Mistakes in config.md that would make the scripts do the wrong thing. */
export function configMistakes(c) {
  const out = [];
  const need = (name, ok, text) => { if (!ok) out.push(`config.md: ${name} ${text}`); };
  for (const name of c.twice) out.push(`config.md: ${name} is there twice. Keep one line`);
  for (const name of ['BRAND', 'APPROVER']) need(name, c.get(name), 'is missing');
  need('BRAND_CODE', /^[a-z0-9-]{1,40}$/.test(c.get('BRAND_CODE')), 'must be a short name in small letters, no spaces');
  need('COUNTRY_CODE', /^[a-z]{2}$/.test(c.get('COUNTRY_CODE')), 'must be two small letters');
  need('SHOP_URL', /^https:\/\/[^/\s]+(\/[^\s]*[^/\s])?$/.test(c.get('SHOP_URL')), 'must start with https:// and have no slash at the end');
  need('SHOP_TYPE', ['shopify', 'other'].includes(c.get('SHOP_TYPE')), 'must be shopify or other');
  need('TIMEZONE', zoneIsReal(c.get('TIMEZONE')), 'must be an official name, such as Asia/Singapore');
  need('POST_TIME', !c.get('POST_TIME') || /^([01]\d|2[0-3]):[0-5]\d$/.test(c.get('POST_TIME')), 'must look like 12:00');
  for (const name of ['THREADS', 'YOUTUBE', 'REDDIT']) need(name, /^(yes|no|)$/i.test(c.get(name)), 'must be yes or no');
  if (c.yes('THREADS')) need('THREADS_ACCOUNT', c.get('THREADS_ACCOUNT'), 'is missing');
  // Names of Pages and channels are not unique. Their numbers are.
  if (c.get('FACEBOOK_PAGE') || c.get('FACEBOOK_PAGE_ID')) { need('FACEBOOK_PAGE_ID', /^\d{5,}$/.test(c.get('FACEBOOK_PAGE_ID')), 'must be the number of the Page (on Facebook: the Page, About, Page transparency)'); need('FACEBOOK_PAGE', c.get('FACEBOOK_PAGE'), 'is missing'); }
  if (c.yes('YOUTUBE')) need('YOUTUBE_CHANNEL', /^UC[\w-]{22}$/.test(c.get('YOUTUBE_CHANNEL')), 'must be the channel\'s id. It starts with UC and has 24 characters (YouTube: Settings, Advanced settings)');
  need('META_API_VERSION', !c.get('META_API_VERSION') || /^v\d+\.\d+$/.test(c.get('META_API_VERSION')), 'must look like v25.0');
  need('WEEKLY_MODEL', !c.get('WEEKLY_MODEL') || /^[A-Za-z0-9][A-Za-z0-9._:/@-]*$/.test(c.get('WEEKLY_MODEL')), 'must be a model name, such as haiku');
  for (const o of c.offers) {
    if (!o.code || !dateIsReal(o.first) || !dateIsReal(o.last) || o.last < o.first) out.push(`config.md: the offer "${o.code || '?'}" must look like  - CODE | 2027-03-01 | 2027-03-07 | what it is`);
  }
  if (!c.offers.length && c.get('OFFERS') && !/^none$/i.test(c.get('OFFERS'))) out.push('config.md: write each offer on its own line under OFFERS, starting with "- "');
  return out;
}
