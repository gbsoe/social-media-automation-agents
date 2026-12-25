#!/usr/bin/env node
// The daily check. No AI. It writes reports/TODAY.md: today's posts, what needs a person, the last run of every job,
// and what could not be checked. Then it sends one message if something needs a person. On Mondays it always sends one,
// so that silence is never mistaken for good news.
//   node tools/daily_check.mjs           the job at 18:00
//   node tools/daily_check.mjs --quiet   only writes the file. The agent runs this for "How is social media today?"
import fs from 'node:fs';
import { at, env, lastRun, main, noteRun, now, readJson, readOwn, safeWrite, say, stopped, stoppedSince } from './lib/base.mjs';
import { alert } from './lib/alerts.mjs';
import { readApprovals } from './lib/approvals.mjs';
import { AUTOMATIC, readCalendar, rowKey } from './lib/calendar.mjs';
import { checkCalendar, today } from './lib/check.mjs';
import { config } from './lib/config.mjs';
import { meaning } from './lib/errors.mjs';
import { facebook, instagram, keyInfo } from './lib/meta.mjs';
import { threads } from './lib/threads.mjs';
import { DAYS, MONTHS, addDays, dateIsReal, local, mondayOf, monthAfter, toMs, weekday } from './lib/time.mjs';
import { videoState, youtubeIdentity } from './lib/youtube.mjs';

const HOUR = 3_600_000; const DAY = 24 * HOUR;

await main(async () => {
  const quiet = process.argv[2] === '--quiet';
  if (process.argv.length > 3 || (process.argv[2] && !quiet)) throw new Error('Use: node tools/daily_check.mjs [--quiet]');
  if (stopped() && !quiet) {
    // Silence must never mean "forgotten", so this message comes every day until a person starts posting again.
    let waiting = ''; try { const n = readCalendar().rows.filter((r) => ['approved', 'uploaded'].includes(r.status) && AUTOMATIC.includes(r.platform)).length; waiting = ` ${n} approved post${n === 1 ? ' is' : 's are'} waiting.`; } catch { /* the calendar may be broken too */ }
    const text = `Posting is still stopped, since ${stoppedSince().toISOString().slice(0, 10)}.${waiting} Nothing goes out. To go on, type in the chat: start posting`;
    const sent = await alert(text); noteRun('daily-check', sent, sent ? 'posting is stopped' : 'the alert could not be sent'); say(text); return 0;
  }
  const c = config(); const day = today(); const zone = c.get('TIMEZONE');
  const found = []; const blind = []; const add = (text) => found.push(text);
  if (stopped()) add('Posting is stopped. To go on, type: start posting');

  const check = checkCalendar();
  for (const w of check.wrong.slice(0, 10)) add(w.line ? `Calendar line ${w.line} (${w.key}): ${w.text}` : w.text);
  if (check.wrong.length > 10) add(`and ${check.wrong.length - 10} more mistakes in the calendar`);
  let entries = {};
  try { entries = readApprovals(); } catch (e) { add(e.message); }
  const good = check.rows.filter((r) => dateIsReal(r.date));
  const label = (r) => `${r.platform}, ${r.date} ${r.time}`;
  const ms = (r) => { try { return toMs(r.date, r.time, zone); } catch { return NaN; } };

  // Posts that should be out
  for (const r of good) {
    if (r.status === 'held') { add(`${label(r)}: held. Look at the live account first. ${r.notes}`); continue; }
    if (['live', 'removed', 'failed'].includes(r.status) || r.date < addDays(day, -14)) continue;
    if (r.platform === 'reddit') { if (r.date < day) add(`${label(r)}: the Reddit post is late. Type: Give me the Reddit post`); continue; }
    if (r.platform === 'tiktok') { if (ms(r) < now()) add(`${label(r)}: not confirmed live. Look in TikTok Studio`); continue; }
    if (r.status === 'uploaded') {
      if (!(now() - ms(r) > HOUR)) continue;
      const id = entries[rowKey(r)]?.id; let state = {};
      try { state = id ? await videoState(id) : {}; } catch { blind.push(`${label(r)}: YouTube did not say whether the video is public`); continue; }
      add(state.privacy === 'public' ? `${label(r)}: the video is public, but the calendar does not say so yet` : `${label(r)}: the YouTube video is still private an hour after its time. Open YouTube Studio and look`);
      continue;
    }
    if (ms(r) < now()) add(`${label(r)}: not confirmed live. Look at the account first`);
  }

  // Next week, from Friday on
  if (weekday(day) >= 4) {
    const monday = addDays(mondayOf(day), 7); const next = good.filter((r) => r.date >= monday && r.date <= addDays(monday, 6));
    if (!next.length) add('There are no posts for next week yet');
    const open = next.filter((r) => ['draft', 'changes'].includes(r.status) || (r.status === 'approved' && entries[rowKey(r)]?.state !== 'approved'));
    if (open.length) add(`${open.length} post${open.length === 1 ? '' : 's'} for next week still need${open.length === 1 ? 's' : ''} your approval. Type: show next week`);
    const tiktok = next.filter((r) => r.platform === 'tiktok' && r.status === 'approved');
    if (tiktok.length) add(`${tiktok.length} TikTok video${tiktok.length === 1 ? ' is' : 's are'} not scheduled yet. Type: Give me the TikTok videos`);
    for (let i = 0; i < 7; i++) { const d = addDays(monday, i); if (fs.existsSync(at('content', d, 'clip.md')) && !fs.existsSync(at('content', d, 'clip.mp4'))) add(`The AI scene for ${DAYS[i]} ${d} is still missing. Type: make the clips`); }
  }

  // From the 20th on: is the plan for next month agreed? This is only a reminder, and it stops nothing.
  const month = monthAfter(day.slice(0, 7)); let plan = '';
  if (Number(day.slice(8)) >= 20) {
    let words = ''; try { words = readOwn('reports', `PLAN-${month}.md`) ?? ''; } catch { /* a link counts as no plan */ }
    if (!/^AGREED: \d{4}-\d\d-\d\d, *[^\s<]/m.test(words)) plan = `No agreed plan for ${MONTHS[Number(month.slice(5)) - 1]} yet. Type: Plan next month`;
  }

  // Did every job run in time?
  const jobs = [
    ['publisher', 'Publisher', HOUR, true], ['daily-check', 'Daily check at 18:00', 26 * HOUR, false], ['weekly-drafts', 'Weekly drafts', 7.5 * DAY, false], ['backup', 'Backup', 7.5 * DAY, false],
    ['weekly-report', 'Weekly report', 7.5 * DAY, false], ['monthly-report', 'Monthly report', 32 * DAY, false],
    ...(c.yes('THREADS') ? [['threads-key', 'Threads key', 8 * DAY, false]] : []), ...(c.get('COMMENTS') === 'read' ? [['comments', 'Comments', 26 * HOUR, false]] : []),
    ...(c.get('RESULTS') === 'api' ? [['results', 'Results', 8 * DAY, false]] : []), ...(c.get('ANALYTICS') === 'api' ? [['analytics', 'Google Analytics', 8 * DAY, false]] : []),
  ];
  const table = jobs.map(([id, title, most, needed]) => {
    const last = lastRun(id); const age = last ? now() - Date.parse(last.at) : Infinity; const when = last && local(Date.parse(last.at), zone);
    if (!stopped()) {
      if (id === 'publisher' && !(age <= most)) add(`The publisher has not run in the last hour${when ? `. Its last run was on ${when.date} at ${when.time}` : ' (never)'}. Check that the computer is on and awake, and that the job is in the scheduler`);
      else if (last && age > most) add(`${title}: the last run was on ${when.date}. The job may not be running`);
      if (last && !last.ok && !needed) add(`${title}: the last run had a problem. ${last.text}`);
    }
    return `| ${title} | ${when ? `${when.date} ${when.time}` : 'never'} | ${!last ? 'has not run yet' : `${last.ok ? 'fine' : 'problem'}${last.text ? `: ${last.text.replace(/[|\r\n]+/g, ' ').slice(0, 200)}` : ''}`} |`;
  });
  if (/^dry run/.test(lastRun('publisher')?.text ?? '') && good.some((r) => r.status === 'approved' && AUTOMATIC.includes(r.platform))) add('The publisher makes dry runs only. Approved posts do not go out until its job has --live');

  // Do the keys still work?
  const soon = (ends, what) => { if (ends && ends - now() < 14 * DAY) add(ends < now() ? `${what} has ended` : `${what} ends in ${Math.floor((ends - now()) / DAY)} days`); };
  const plain = (x) => String(x ?? '').normalize('NFC').trim().replace(/^@/, '').toLowerCase();
  const look = async (what, work) => {
    try { const i = await work(); if (i && plain(i.found) !== plain(i.wanted)) add(`The ${what} key belongs to "${i.found}", but ${i.setting} says "${i.wanted}"`); } catch (e) {
      const m = meaning(e); if (m.noAnswer || ['again', 'wait'].includes(m.action)) blind.push(`${what}: ${m.text}`); else add(m.text);
    }
  };
  if (c.get('FACEBOOK_PAGE') || c.get('INSTAGRAM_ACCOUNT')) await look('Meta', async () => { const k = await keyInfo(); if (!k.valid) add('Facebook and Instagram have signed out: the Meta key is no longer valid. The account owner makes a new one (guide-meta.md, section 1)'); soon(k.ends, 'The Meta key'); });
  if (c.get('FACEBOOK_PAGE')) await look('Facebook', facebook.identity);
  if (c.get('INSTAGRAM_ACCOUNT')) await look('Instagram', instagram.identity);
  if (c.yes('THREADS')) { await look('Threads', threads.identity); soon(Date.parse(readJson(at('reports', 'threads-key.json'), {}).ends ?? '') || 0, 'The Threads key (it should renew itself every week)'); }
  if (c.yes('YOUTUBE')) await look('YouTube', youtubeIdentity);
  if (process.platform !== 'win32' && fs.existsSync(at('.env')) && fs.statSync(at('.env')).mode & 0o077) add('Other users of this computer can read .env. Type in a terminal in this folder: chmod 600 .env');
  if (!env('ALERT_WEBHOOK') && !env('SMTP_HOST')) add('No way to send alerts is set in .env');
  if (blind.length && !quiet) add(`${blind.length} thing${blind.length === 1 ? '' : 's'} could not be checked. ${blind[0]}`);

  // The page shows the missing plan every day. The message names it once for each month.
  const remind = plan && !quiet && !lastRun(`plan-${month}`);
  const list = [...(remind ? [plan] : []), ...new Set(found)]; const page = [...new Set(found), ...(plan ? [plan] : [])]; const bullets = (l) => l.map((t) => `- ${t}`).join('\n'); const time = local(now(), zone);
  const mine = good.filter((r) => r.date === day).sort((a, b) => (a.time < b.time ? -1 : 1));
  const text = `# ${DAYS[weekday(day)]} ${day}

Checked at ${time.time} (${zone}). This page comes from the calendar, the approvals and the platforms' official connections. Look at the real accounts too.

## Posts of today

${mine.length ? mine.map((r) => `- ${r.time} ${r.platform} ${r.format}: **${r.status}**${r.live_url ? `, ${r.live_url}` : ms(r) > now() ? ', its time has not come yet' : ', no link'}`).join('\n') : 'No posts are planned for today.'}

## What needs you

${page.length ? bullets(page) : 'Nothing.'}

## Last run of each job

| Job | Last run | Result |
|---|---|---|
${table.join('\n')}

## Not checked

${bullets([...blind, 'Whether customers can see the posts. Open one in a private window', 'New comments, private messages and warnings from the platforms', ...(mine.some((r) => ['tiktok', 'reddit'].includes(r.platform)) ? ['TikTok and Reddit have no connection here. Look there by hand'] : [])])}
`;
  safeWrite(at('reports', 'TODAY.md'), text);
  say(quiet ? 'reports/TODAY.md is up to date.' : list.length ? bullets(list) : 'All is well.');
  if (quiet) return 0;
  let sent = true;
  if (list.length) sent = await alert(`Daily check, ${list.length} thing${list.length === 1 ? '' : 's'} to look at:\n${bullets(list.slice(0, 15))}${list.length > 15 ? '\n- more in reports/TODAY.md' : ''}`);
  else if (weekday(day) === 0) sent = await alert(`Monday: all is well. ${mine.filter((r) => r.status === 'live').length} posts live today, ${good.filter((r) => ['approved', 'uploaded', 'scheduled'].includes(r.status) && r.date >= day).length} waiting.`);
  if (remind && sent) noteRun(`plan-${month}`, true, 'the person was reminded');
  noteRun('daily-check', sent, sent ? `${list.length} thing(s) to look at` : 'the alert could not be sent');
  return sent ? 0 : 1;
});
