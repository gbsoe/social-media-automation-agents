#!/usr/bin/env node
// Writes the weekly and the monthly report. No AI: every number comes from a file, and a missing number is never a 0.
//   node tools/report.mjs --week  [2027-03-01]   the week of this date, or last week      -> reports/WEEK-2027-W09.md
//   node tools/report.mjs --month [2027-02]      this month, or last month                -> reports/MONTH-2027-02.md
//   with --quiet as the first word it only writes the file and sends no message
// Two files are for the agent. This script reads them and never changes them:
//   reports/numbers-by-hand.tsv         numbers that a person read out from an app
//   reports/SUGGESTIONS-2027-02.md      the agent's suggestions, copied to the end of the monthly report
import { at, lastRun, main, noteRun, now, readOwn, safeWrite, say } from './lib/base.mjs';
import { alert } from './lib/alerts.mjs';
import { readCalendar, rowKey } from './lib/calendar.mjs';
import { today } from './lib/check.mjs';
import { config } from './lib/config.mjs';
import { readText } from './lib/post.mjs';
import { prepareFolder } from './lib/prepare.mjs';
import { RESULTS } from './lib/results.mjs';
import { MONTHS, addDays, dateIsReal, isoWeek, local, mondayOf, monthBefore, monthEnd, toMs } from './lib/time.mjs';

const DAY = 86_400_000;
const ENOUGH = 8; // below this many posts of a kind, a pattern is only a hint
/** The one number that sorts the posts of a platform. */
const MAIN = { instagram: 'reach', facebook: 'reach', threads: 'views', tiktok: 'views', reddit: 'views', youtube: 'watched_percent' };
const WORDS = { reach: 'reach', views: 'views', likes: 'likes', comments: 'comments', shares: 'shares', reposts: 'reposts', saves: 'saves', link_clicks: 'link clicks', profile_visits: 'profile visits', watched_percent: 'watched, in %' };

// The agent can read a report. So nothing from outside reports/ and content/ may come into it, also not through a link.
const refused = new Set();
const own = (name) => { try { return readOwn('reports', name) ?? ''; } catch (e) { refused.add(e.message); return ''; } };
const lines = (name) => own(name).split(/\r?\n/).filter((l) => l.trim());
const round = (n) => (Number.isInteger(n) ? n : Math.round(n * 10) / 10);
const mean = (list) => (list.length ? round(list.reduce((a, b) => a + b, 0) / list.length) : undefined);
const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const clean = (s, most = 90) => { const t = String(s ?? '').replace(/[|\r\n\t<>`]+/g, ' ').replace(/ +/g, ' ').trim(); return t.length > most ? `${t.slice(0, most - 3)}...` : t; };
const table = (head, rows) => [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map((r) => `| ${r.join(' | ')} |`)].join('\n');
const bullets = (list) => list.map((t) => `- ${t}`).join('\n');

/** All numbers: { 'date time platform': { reach: { n, hand } } }. A number from the platform wins over one that was read out. */
function numbers(mistakes) {
  const all = {}; const [head, ...rows] = lines('results.tsv').map((l) => l.split('\t'));
  const put = (key, name, n, hand) => { (all[key] ??= {})[name] = { n, hand }; };
  lines('numbers-by-hand.tsv').slice(1).forEach((l, i) => {
    const [post = '', name = '', value = '', who = ''] = l.split('\t').map((s) => s.trim());
    if (!/^\d{4}-\d\d-\d\d \d\d:\d\d [a-z]+$/.test(post) || !RESULTS.includes(name) || !/^\d+(\.\d+)?$/.test(value) || !who) mistakes.push(`reports/numbers-by-hand.tsv, line ${i + 2}, was not used. It needs four cells with tabs between them: post, number, value, said_by`);
    else put(post, name, Number(value), who);
  });
  for (const r of rows) for (const name of RESULTS) { const v = r[head.indexOf(name)]; if (v !== undefined && /^\d+(\.\d+)?$/.test(v)) put(r[0], name, Number(v), ''); }
  return all;
}

/** The posts of some days, with their numbers. `ripe` means live for seven days. */
function posts(rows, from, to, all, zone) {
  return rows.filter((r) => r.date >= from && r.date <= to && r.status !== 'removed').map((r) => {
    const key = rowKey(r); const has = all[key] ?? {}; const main = has[MAIN[r.platform]];
    let subject = ''; try { subject = readText(r.caption_file).text.split('\n')[0]; } catch { /* the text is gone, or it is not inside content/ */ }
    return { ...r, key, has, main, subject: clean(subject, 60), ripe: r.status === 'live' && now() - toMs(r.date, r.time, zone) >= 7 * DAY };
  });
}

const kinds = (list) => { const out = new Map(); for (const p of list) { const k = `${p.platform}|${p.format}`; out.set(k, [...(out.get(k) ?? []), p]); } return [...out].sort(([a], [b]) => (a < b ? -1 : 1)); };
const known = (list, name) => list.filter((p) => p.has[name]).map((p) => p.has[name].n);
const basis = (n) => (!n ? 'no numbers yet' : n >= ENOUGH ? count(n, 'post') : `${count(n, 'post')}, a hint`);

function resultsTable(list) {
  const used = RESULTS.filter((name) => list.some((p) => p.has[name]));
  if (!used.length) return 'There are no numbers yet. See "Missing numbers" below.';
  return `The average of each kind of post, seven days after it went out. "-" means that there is no number. It does not mean 0.\n\n${table(['Platform', 'Format', 'Based on', ...used.map((n) => WORDS[n])], kinds(list).map(([k, l]) => { const [p, f] = k.split('|'); return [p, f, basis(l.filter((x) => Object.keys(x.has).length).length), ...used.map((n) => { const v = known(l, n); return v.length ? `${mean(v)}${v.length < l.length ? ` (${v.length} of ${l.length})` : ''}` : '-'; })]; }))}`;
}

function bestAndWorst(list) {
  const out = [];
  for (const platform of Object.keys(MAIN)) {
    const sorted = list.filter((p) => p.platform === platform && p.main).sort((a, b) => b.main.n - a.main.n); if (sorted.length < 2) continue;
    const half = Math.min(3, Math.floor(sorted.length / 2)); const row = (what) => (p) => { const same = sorted.filter((x) => x.format === p.format); return [what, `${p.date} ${p.time}`, p.format, p.subject || '-', p.product || '-', `${p.main.n}${p.main.hand ? ' *' : ''}`, same.length > 1 ? String(mean(same.map((x) => x.main.n))) : '-']; };
    out.push(`**${platform}**, by ${WORDS[MAIN[platform]]}:\n\n${table(['', 'Post', 'Format', 'First words', 'Product', WORDS[MAIN[platform]], `average of this format`], [...sorted.slice(0, half).map(row('best')), ...sorted.slice(-half).map(row('worst'))])}`);
  }
  return out.length ? out.join('\n\n') : 'There are too few posts with numbers to compare.';
}

/** Which number is missing, and why. */
function missing(list, c) {
  const api = c.get('RESULTS') === 'api'; let why = {}; try { why = JSON.parse(own('last-run/results-missing.json') || '{}') ?? {}; } catch { /* half written */ } const read = new Set(lines('results.tsv').map((l) => l.split('\t')[0])); const ask = []; const other = [];
  for (const p of list.filter((x) => x.ripe && !x.main)) {
    const what = WORDS[MAIN[p.platform]];
    if (!api || ['tiktok', 'reddit'].includes(p.platform)) ask.push(`${p.platform}, ${p.date} ${p.time}: ${what}${p.subject ? ` ("${p.subject}")` : ''}`);
    else other.push(`${p.platform}, ${p.date} ${p.time}: no ${what}. ${clean([why[p.key] ?? []].flat().filter((x) => typeof x === 'string').join('; '), 250) || (read.has(p.key) ? 'The platform did not give it' : 'The job that reads the results has not read this post')}`);
  }
  const young = list.filter((p) => p.status === 'live' && !p.ripe).length;
  if (young) other.push(`${count(young, 'post')} ${young === 1 ? 'is' : 'are'} not seven days old yet`);
  return { ask, text: [ask.length && `**Read these numbers in the apps and type them in the chat,** for example "TikTok of 2 March: 1200 views":\n\n${bullets(ask)}`, other.length && bullets(other)].filter(Boolean).join('\n\n') || 'None.' };
}

/** Visits and orders of exactly these days, from the file that read_analytics.mjs made. */
function website(c, name, from, to) {
  if (c.get('ANALYTICS') !== 'api') return { text: 'Google Analytics is not connected, so visits and orders are not known here.' };
  const [first = '', head = '', ...rows] = lines(name);
  if (!first.startsWith(`# ${from} to ${to},`)) return { text: `The numbers of Google Analytics for ${from} to ${to} are missing. ${clean(lastRun('analytics')?.ok === false ? lastRun('analytics').text : 'The job that reads them has not run for these days', 250)}. This does not mean 0.` };
  if (!rows.length) return { text: 'Google gave no visits. Check the tag on the website before you read this as 0.' };
  const names = head.split('\t'); const cells = rows.map((l) => Object.fromEntries(l.split('\t').map((v, i) => [names[i], v])));
  const sum = (list, k) => (list.some((r) => !/^-?\d+(\.\d+)?$/.test(r[k])) ? undefined : round(list.reduce((n, r) => n + Number(r[k]), 0)));
  const campaign = `${c.get('BRAND_CODE')}_${c.get('COUNTRY_CODE')}`; const social = cells.filter((r) => r.medium === 'social' || r.campaign === campaign);
  const row = (title, l) => [title, ...['sessions', 'orders', 'sales'].map((k) => sum(l, k) ?? '-')];
  return { visits: sum(social, 'sessions'), text: `${table(['', 'Visits', 'Orders', 'Sales'], [row('From the social media posts', social), row('The whole website', cells)])}\n\n${clean(first.slice(2), 300)}` };
}

/** The plan of a month: { agreed, wishes, rows }. */
function plan(month) {
  const text = own(`PLAN-${month}.md`); if (!text) return null;
  const wishes = (/^#+ *What the person asked for *\r?\n([\s\S]*?)(?=^#|^\|)/im.exec(`${text}\n#`)?.[1] ?? '').trim();
  const rows = text.split(/\r?\n/).map((l) => l.trim()).filter((l) => /^\| *\d{4}-\d\d-\d\d *\|/.test(l)).map((l) => l.replace(/^\||\|$/g, '').split('|').map((s) => s.trim())).filter((r) => r[1]);
  return { agreed: /^AGREED: \d{4}-\d\d-\d\d, *[^\s<]/m.test(text), wishes, rows: rows.flatMap(([date, platforms, format = '', subject = '']) => platforms.toLowerCase().split(/[,;]/).map((s) => s.trim()).filter(Boolean).map((platform) => ({ date, platform, format, subject }))) };
}

function planAgainst(p, list, month) {
  if (!p) return `There was no plan (reports/PLAN-${month}.md).`;
  const live = list.filter((x) => x.status === 'live'); const same = (a, b) => a.date === b.date && a.platform === b.platform; const mine = p.rows.filter((r) => r.date.startsWith(month));
  const out = mine.filter((r) => live.some((x) => same(x, r))); const not = mine.filter((r) => !out.includes(r)); const extra = live.filter((x) => !mine.some((r) => same(x, r)));
  const state = (r) => list.find((x) => same(x, r))?.status;
  return [`${p.agreed ? '' : 'The plan has no AGREED line. '}${count(mine.length, 'post')} in the plan, ${out.length} of them went out on their day. ${count(extra.length, 'other post')} went out too.`,
    not.length && `In the plan, but not out on that day:\n\n${bullets(not.slice(0, 40).map((r) => `${r.date} ${clean(r.platform, 20)}, ${clean(r.subject)}: ${state(r) ?? 'not in the calendar'}`))}${not.length > 40 ? `\n- and ${not.length - 40} more` : ''}`].filter(Boolean).join('\n\n');
}

function comparison(list, before, name) {
  const rows = kinds(list).flatMap(([k, l]) => {
    const [platform, format] = k.split('|'); const a = known(l, MAIN[platform]); const b = known(before.filter((p) => p.platform === platform && p.format === format), MAIN[platform]); if (!a.length || !b.length) return [];
    const x = mean(a); const y = mean(b); return [[platform, format, WORDS[MAIN[platform]], `${y} (${count(b.length, 'post')})`, `${x} (${count(a.length, 'post')})`, y ? `${x >= y ? '+' : ''}${Math.round(((x - y) / y) * 100)}%` : '-', Math.min(a.length, b.length) >= ENOUGH ? '' : 'only a hint']];
  });
  return rows.length ? table(['Platform', 'Format', 'Number', name, 'This month', 'Change', ''], rows) : `There is nothing to compare: no kind of post has numbers in both months.`;
}

function spent(month, zone, mistakes) {
  let sum = 0; let n = 0;
  for (const l of lines('ai-spend.tsv').slice(1)) { const [when, , usd] = l.split('\t'); const ms = Date.parse(when); if (Number.isNaN(ms) || usd === undefined || !Number.isFinite(Number(usd))) { mistakes.push('reports/ai-spend.tsv has a line that cannot be read, so the money below may be too low'); continue; } if (local(ms, zone).date.startsWith(month)) { sum += Number(usd); n++; } }
  return n ? `USD ${sum.toFixed(2)} by the scripts for AI scenes, voices and music.` : 'The scripts spent nothing on AI.';
}

/** The agent's own part. It stays in its own file, so that a new report can never lose it. */
function suggestions(month, mistakes) {
  const text = own(`SUGGESTIONS-${month}.md`).trim();
  if (!text) return '';
  if ((text.match(/^\d+\. /gm) ?? []).length > 5) mistakes.push(`reports/SUGGESTIONS-${month}.md has more than five suggestions. Keep the best five`);
  return text.replace(/^#+ /gm, '### ').slice(0, 12_000);
}

await main(async () => {
  const words = process.argv.slice(2); const quiet = words[0] === '--quiet'; if (quiet) words.shift();
  const [kind, wanted, ...rest] = words; const weekly = kind === '--week';
  if (!['--week', '--month'].includes(kind) || rest.length || (wanted && !dateIsReal(weekly ? wanted : `${wanted}-01`))) throw new Error('Use: node tools/report.mjs [--quiet] --week [2027-03-01], or --month [2027-02]');
  const c = config(); const zone = c.get('TIMEZONE'); const mistakes = []; prepareFolder();
  const from = weekly ? (wanted ? mondayOf(wanted) : addDays(mondayOf(today()), -7)) : `${wanted ?? monthBefore(today().slice(0, 7))}-01`; const month = from.slice(0, 7); const to = weekly ? addDays(from, 6) : monthEnd(month);
  if (to >= today()) throw new Error(`This ${weekly ? 'week' : 'month'} is not over yet`);
  const { rows, mistakes: wrong } = readCalendar(); mistakes.push(...wrong.slice(0, 5)); const all = numbers(mistakes);
  const list = posts(rows, from, to, all, zone);
  // A week's own posts are not seven days old on Monday. So the weekly report shows the results of the week before it.
  const judged = weekly ? posts(rows, addDays(from, -7), addDays(from, -1), all, zone) : list;
  const ripe = judged.filter((p) => p.ripe); const gone = missing(judged, c); const n = (...s) => list.filter((r) => s.includes(r.status)).length;
  const counts = [['Planned', list.length], ['Live', n('live')], ['Held, a person must look', n('held')], ['Failed', n('failed')], ['Not confirmed or not approved', n('draft', 'changes', 'approved', 'uploaded', 'scheduled')]];
  const id = weekly ? isoWeek(from) : month; const name = `reports/${weekly ? 'WEEK' : 'MONTH'}-${id}.md`; const title = weekly ? `Week ${id.slice(6)}, ${from} to ${to}` : `${MONTHS[Number(month.slice(5)) - 1]} ${month.slice(0, 4)}`;
  const platforms = [...new Set(list.map((p) => p.platform))].sort(); const site = website(c, weekly ? `analytics-week-${id.slice(6)}.tsv` : `analytics-month-${month}.tsv`, from, to);
  const parts = [['Posts', list.length ? `${table(['', 'Posts'], counts)}\n\n${table(['Platform', 'Planned', 'Live', 'Held or failed'], platforms.map((p) => { const l = list.filter((x) => x.platform === p); return [p, l.length, l.filter((x) => x.status === 'live').length, l.filter((x) => ['held', 'failed'].includes(x.status)).length]; }))}` : `No posts were in the calendar for this ${weekly ? 'week' : 'month'}.`]];
  const about = weekly ? `These are the posts of ${addDays(from, -7)} to ${addDays(from, -1)}, because each post gets seven days first.\n\n` : '';
  parts.push(['Results', about + (ripe.length ? resultsTable(ripe) : 'No post is seven days old and live, so there are no results.')], ['Best and worst', bestAndWorst(ripe)], ['Missing numbers', gone.text], ['Visits and orders', site.text]);
  let advice = '';
  if (!weekly) {
    const last = monthBefore(month); const p = plan(month); advice = suggestions(month, mistakes);
    parts.push(['Compared with the month before', comparison(ripe, posts(rows, `${last}-01`, monthEnd(last), all, zone).filter((x) => x.ripe), MONTHS[Number(last.slice(5)) - 1])], ['The plan and what went out', planAgainst(p, list, month)], ['What you asked for', p?.wishes ? p.wishes.split(/\r?\n/).map((l) => `> ${l}`).join('\n') : 'No wishes were written in the plan.'], ['Money for AI', spent(month, zone, mistakes)],
      ['Suggestions for next month', advice ? `Written by the agent. Everything above comes from plain code.\n\n${advice}` : 'Not written yet. Type: Give me the suggestions for next month']);
  }
  mistakes.push(...refused);
  if (mistakes.length) parts.splice(0, 0, ['Look at this first', bullets([...new Set(mistakes)].slice(0, 15))]);
  const hand = ripe.some((p) => Object.values(p.has).some((x) => x.hand)) ? '\nA number with * was read out by a person. Numbers from the apps are in reports/numbers-by-hand.tsv.' : ''; const time = local(now(), zone);
  safeWrite(at(name), `# ${title}\n\n${c.get('BRAND')}, ${c.get('COUNTRY')}. Written on ${time.date} at ${time.time} (${zone}) by plain code, from the calendar and the platforms' numbers.${hand}\n\n${parts.map(([h, t]) => `## ${h}\n\n${t}`).join('\n\n')}\n`);
  say(`${name} is ready.${mistakes.length ? `\n${bullets([...new Set(mistakes)])}` : ''}`);
  if (quiet) return 0;
  // One message for each report, also when the job runs twice.
  const job = weekly ? 'weekly-report' : 'monthly-report'; const old = lastRun(job); if (old?.ok && old.text === id) { noteRun(job, true, id); return 0; }
  const head = list.length ? `${count(list.length, 'post')} planned, ${n('live')} live${n('held', 'failed') ? `, ${n('held', 'failed')} held or failed` : ''}` : 'no posts were planned';
  const sent = await alert([`${weekly ? `Weekly report, ${from} to ${to}` : `Monthly report, ${title}`}: ${head}.`, site.visits !== undefined && `${count(site.visits, 'visit')} from the posts.`, gone.ask.length && `${count(gone.ask.length, 'post')} still ${gone.ask.length === 1 ? 'needs its number' : 'need their numbers'} from the apps.`, `Type: Show the ${weekly ? 'weekly' : 'monthly'} report`].filter(Boolean).join(' '));
  noteRun(job, sent, sent ? id : 'the message could not be sent'); return sent ? 0 : 1;
});
