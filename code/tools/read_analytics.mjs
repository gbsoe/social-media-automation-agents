#!/usr/bin/env node
// Reads the visits and orders from Google Analytics. Only for ANALYTICS: api. It can only read.
//   node tools/read_analytics.mjs               last Monday to Sunday
//   node tools/read_analytics.mjs 2027-03-01    the week of this date
//   node tools/read_analytics.mjs --month       last month, or --month 2027-02. The monthly report needs it
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ROOT, addSecret, at, isoNow, main, needEnv, noteRun, now, safeWrite, say, stopped } from './lib/base.mjs';
import { alert } from './lib/alerts.mjs';
import { today } from './lib/check.mjs';
import { config } from './lib/config.mjs';
import { googleError, meaning } from './lib/errors.mjs';
import { request } from './lib/http.mjs';
import { addDays, dateIsReal, isoWeek, mondayOf, monthBefore, monthEnd } from './lib/time.mjs';

const DIMENSIONS = ['sessionSource', 'sessionMedium', 'sessionCampaignName', 'sessionManualAdContent'];
const METRICS = ['sessions', 'engagedSessions', 'ecommercePurchases', 'purchaseRevenue'];
const TOKEN = 'https://oauth2.googleapis.com/token';
const PAGE = 10_000;

/** Signs in as the report account (a Google service account) with its key file. */
async function signIn() {
  const file = path.resolve(needEnv('GOOGLE_REPORTS_KEY').replace(/^~(?=$|[\\/])/, os.homedir()));
  if ((file + path.sep).startsWith(ROOT + path.sep)) throw new Error('The Google key file must lie outside this folder, so that it never gets into a backup');
  let k; try { k = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { throw new Error('The Google key file is not there, or it is damaged (guide-google.md, section 4)'); }
  if (k.type !== 'service_account' || !k.private_key || !k.client_email) throw new Error('GOOGLE_REPORTS_KEY is not the key file of a Google service account');
  addSecret(k.private_key); const seconds = Math.floor(now() / 1000); const pack = (x) => Buffer.from(JSON.stringify(x)).toString('base64url');
  const ask = `${pack({ alg: 'RS256', typ: 'JWT', kid: k.private_key_id })}.${pack({ iss: k.client_email, scope: 'https://www.googleapis.com/auth/analytics.readonly', aud: TOKEN, iat: seconds, exp: seconds + 3600 })}`;
  const assertion = `${ask}.${crypto.sign('sha256', Buffer.from(ask), k.private_key).toString('base64url')}`;
  const a = await request(TOKEN, { method: 'POST', form: { grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion } });
  if (!a.ok || !a.json?.access_token) throw googleError(a, 'analytics');
  addSecret(a.json.access_token); return a.json.access_token;
}

await main(async () => {
  if (stopped()) { say('STOP.txt is there. No numbers were read.'); return 0; }
  const c = config();
  if (c.get('ANALYTICS') !== 'api') { say('ANALYTICS in config.md is not "api". Nothing was read.'); return 0; }
  const property = c.get('GA_PROPERTY_ID'); const monthly = process.argv[2] === '--month'; const date = process.argv[monthly ? 3 : 2];
  if (!/^\d+$/.test(property)) throw new Error('GA_PROPERTY_ID in config.md must be the property\'s number, not the G- code');
  if (date && !dateIsReal(monthly ? `${date}-01` : date)) throw new Error(monthly ? 'Write the month like 2027-02' : 'Write the date like 2027-03-01');
  const from = monthly ? `${date ?? monthBefore(today().slice(0, 7))}-01` : date ? mondayOf(date) : addDays(mondayOf(today()), -7); const to = monthly ? monthEnd(from.slice(0, 7)) : addDays(from, 6);
  if (to >= today()) throw new Error(`This ${monthly ? 'month' : 'week'} is not over yet`);
  try {
    const key = await signIn(); const rows = []; let total = Infinity; let note = '';
    while (rows.length < total) {
      const a = await request(`https://analyticsdata.googleapis.com/v1beta/properties/${property}:runReport`, { method: 'POST', headers: { authorization: `Bearer ${key}` }, json: { dateRanges: [{ startDate: from, endDate: to }], dimensions: DIMENSIONS.map((name) => ({ name })), metrics: METRICS.map((name) => ({ name })), limit: String(PAGE), offset: String(rows.length) } });
      if (!a.ok) throw googleError(a, 'analytics');
      const j = a.json ?? {}; const part = j.rows ?? []; const metrics = (j.metricHeaders ?? []).map((h) => h.name);
      total = Number(j.rowCount ?? 0);
      if (j.metadata?.subjectToThresholding) note = 'Google left out some rows to protect visitors.';
      if (part.length && METRICS.some((m) => !metrics.includes(m))) throw new Error('Google\'s answer has other columns than expected');
      rows.push(...part.map((r) => [...r.dimensionValues.map((v) => v.value), ...METRICS.map((m) => r.metricValues[metrics.indexOf(m)]?.value ?? 'not checked')]));
      if (!part.length) break;
    }
    if (rows.length < total) note += ` Only ${rows.length} of ${total} rows came.`;
    const cell = (x) => String(x).replace(/[\t\r\n]+/g, ' ').slice(0, 300); const span = monthly ? `month-${from.slice(0, 7)}` : `week-${isoWeek(from).slice(6)}`;
    const name = `reports/analytics-${span}.tsv`; const text = [`# ${from} to ${to}, read ${isoNow().slice(0, 16)}. Only visitors who said yes to cookies are counted. ${note}`.trim(), ['source', 'medium', 'campaign', 'post', 'sessions', 'engaged_sessions', 'orders', 'sales'].join('\t'), ...rows.map((r) => r.map(cell).join('\t'))].join('\n') + '\n';
    safeWrite(at(name), text);
    noteRun('analytics', true, `${span.replace('-', ' ')}, ${rows.length} rows. ${note}`.trim());
    say(`${name} is ready: ${rows.length} rows for ${from} to ${to}. ${rows.length ? '' : 'Google gave no visits. Check the tag on the website before you read this as zero.'} ${note}`.trim());
    return 0;
  } catch (e) {
    noteRun('analytics', false, meaning(e).text);
    await alert(`The numbers from Google Analytics could not be read. ${meaning(e).text}`);
    return 1;
  }
});
