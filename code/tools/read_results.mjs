#!/usr/bin/env node
// Reads the numbers of each post seven days after it went out, so that every post had the same time. Only for RESULTS: api.
// A number that a platform does not give is written as "not checked", never as 0.
import fs from 'node:fs';
import { at, isoNow, main, noteRun, now, readJson, redactValues, safeAppend, safeWrite, say, stopped } from './lib/base.mjs';
import { readApprovals } from './lib/approvals.mjs';
import { config } from './lib/config.mjs';
import { meaning } from './lib/errors.mjs';
import { pageCall } from './lib/meta.mjs';
import { threadsCall } from './lib/threads.mjs';
import { RESULTS, RESULTS_HEAD } from './lib/results.mjs';
import { google } from './lib/youtube.mjs';

const DAY = 86_400_000;
const value = (a) => { const v = a?.data?.[0]; const n = v?.values?.[0]?.value ?? v?.total_value?.value; return typeof n === 'number' ? n : undefined; };

/** Asks for each number alone, because one unknown name would make the whole call fail. */
async function each(call, path, names, why) {
  const out = {};
  for (const [column, metric] of Object.entries(names)) { try { out[column] = value(await call(`${path}?metric=${metric}`)); } catch (e) { why.push(`${column}: ${meaning(e).text}`); } }
  return out;
}

const READ = {
  // Instagram gives profile visits for photos and carousels, not for Reels.
  instagram: (id, why, day, video) => each((p) => pageCall('instagram', p), `${id}/insights`, { reach: 'reach', views: 'views', likes: 'likes', comments: 'comments', shares: 'shares', saves: 'saved', ...(video ? {} : { profile_visits: 'profile_visits' }) }, why),
  // A photo or text post has an id with "_" in it. A Reel has a plain number, and other names for its numbers.
  facebook: (id, why) => (String(id).includes('_') ? each((p) => pageCall('facebook', p), `${id}/insights`, { reach: 'post_total_media_view_unique', views: 'post_media_view', link_clicks: 'post_clicks' }, why)
    : each((p) => pageCall('facebook', p), `${id}/video_insights`, { reach: 'post_impressions_unique', views: 'blue_reels_play_count' }, why)),
  threads: (id, why) => each((p) => threadsCall(p), `${id}/insights`, { views: 'views', likes: 'likes', comments: 'replies', shares: 'shares', reposts: 'reposts' }, why),
  async youtube(id, why, day) {
    const out = {};
    try { const s = (await google(`https://www.googleapis.com/youtube/v3/videos?part=statistics&id=${encodeURIComponent(id)}`)).items?.[0]?.statistics ?? {}; for (const [k, n] of [['views', s.viewCount], ['likes', s.likeCount], ['comments', s.commentCount]]) if (n !== undefined) out[k] = Number(n); } catch (e) { why.push(meaning(e).text); }
    try { const a = await google(`https://youtubeanalytics.googleapis.com/v2/reports?${new URLSearchParams({ ids: 'channel==MINE', startDate: day, endDate: isoNow().slice(0, 10), metrics: 'averageViewPercentage', filters: `video==${id}` })}`); const n = a.rows?.[0]?.[0]; if (typeof n === 'number') out.watched_percent = Math.round(n * 10) / 10; } catch (e) { why.push(`watched_percent: ${meaning(e).text}`); }
    return out;
  },
};

await main(async () => {
  if (stopped()) { say('STOP.txt is there. No numbers were read.'); return 0; }
  if (config().get('RESULTS') !== 'api') { say('RESULTS in config.md is not "api". Read the numbers in each app instead.'); return 0; }
  const file = at('reports', 'results.tsv'); let text = '';
  try { text = fs.readFileSync(file, 'utf8'); } catch (e) { if (e.code !== 'ENOENT') throw e; }
  if (!text) safeAppend(file, RESULTS_HEAD);
  const have = new Set(text.split('\n').map((l) => l.split('\t')[0])); let read = 0; const why = [];
  const notes = at('reports', 'last-run', 'results-missing.json'); const reasons = readJson(notes, {}); // the reports say why a number is missing
  for (const [key, e] of Object.entries(readApprovals())) {
    const age = now() - (e.sent_at ?? Date.parse(e.at));
    if (e.state !== 'done' || !READ[e.platform] || have.has(key) || age < 7 * DAY || age > 30 * DAY) continue;
    const missing = []; const n = await READ[e.platform](e.id, missing, key.slice(0, 10), e.video);
    why.push(...missing.map((m) => `${key}: ${m}`)); if (missing.length) reasons[key] = missing; else delete reasons[key];
    if (!Object.values(n).some((v) => v !== undefined)) continue; // nothing at all came: try again on the next run
    safeAppend(file, [key, e.platform, isoNow().slice(0, 16), ...RESULTS.map((k) => n[k] ?? 'not checked')].join('\t')); read++;
  }
  safeWrite(notes, `${JSON.stringify(redactValues(reasons))}\n`); noteRun('results', !why.length, `${read} posts read, ${why.length} numbers missing`);
  say(`${read} posts read into reports/results.tsv. ${why.length} numbers are missing.`);
  for (const w of why.slice(0, 20)) say(`- ${w}`);
  return 0;
});
