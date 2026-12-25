// The chat commands: show, approve and start. Plain rules, no AI. ("stop posting" is in .claude/hooks/chat.mjs itself.)
// Only .claude/hooks/chat.mjs uses this file. It hands over what a person typed.
import crypto from 'node:crypto';
import fs from 'node:fs';
import { allowPosting, at, isoNow, now, stopped, withLock } from './base.mjs';
import { USED, changeApprovals, log, readApprovals, readSealed, restartApprovals, scramble, twins, writeSealed } from './approvals.mjs';
import { AUTOMATIC, OPEN, changeRows, readCalendar, rowKey } from './calendar.mjs';
import { checkCalendar, today } from './check.mjs';
import { config } from './config.mjs';
import { open } from './open.mjs';
import { addressesAreGood } from './products.mjs';
import { buildReview } from './review.mjs';
import { DAYS, addDays, dateIsReal, mondayOf, toMs, weekday } from './time.mjs';

const LIFE = 24 * 3_600_000; const TRIES = 5;
const tidy = (text) => text.trim().replace(/\s+/g, ' ').toLowerCase();

/** Which command is this? null when it is a normal message. The whole message must fit. */
export function command(text) {
  const t = tidy(text);
  let m;
  if (t === 'show next week') return { name: 'show' };
  if ((m = /^show week (\d{4}-\d{2}-\d{2})$/.exec(t))) return { name: 'show', date: m[1] };
  if ((m = /^approve (\d{4})(?: except (\d{1,3}(?:(?: ?, ?| and | )\d{1,3})*))?$/.exec(t))) return { name: 'approve', number: m[1], except: (m[2]?.match(/\d+/g) ?? []).map(Number) };
  if (t === 'start posting') return { name: 'list' };
  if ((m = /^start (\d{4})$/.exec(t))) return { name: 'start', number: m[1] };
  return null;
}

const readPending = () => { try { return readSealed('pending.json') ?? {}; } catch { return {}; } };

/** Makes a new number for one purpose. Only its scrambled form is saved. */
function newNumber(kind, more) {
  let number;
  do number = String(crypto.randomInt(1000, 10_000)); while (/^(19|20)/.test(number)); // never something that looks like a year
  const salt = crypto.randomBytes(16).toString('hex');
  const pending = readPending();
  pending[kind] = { salt, scrambled: scramble(salt, number), made: now(), tries: 0, ...more };
  writeSealed('pending.json', pending, { make: true });
  return number;
}
const dropNumber = (kind) => { const p = readPending(); delete p[kind]; writeSealed('pending.json', p, { make: true }); };
const fits = (p, number) => crypto.timingSafeEqual(Buffer.from(p.scrambled), Buffer.from(scramble(p.salt, number)));

/** Checks a typed number. Counts the try before it answers. Gives the saved part back, or a text that says why not. */
function useNumber(kind, number, again) {
  const pending = readPending(); const p = pending[kind];
  if (!p) return `There is no open number. Type: ${again}`;
  if (now() - p.made > LIFE || p.made > now() + 60_000) { dropNumber(kind); return `That number is older than 24 hours. Type: ${again}`; }
  p.tries++;
  if (!fits(p, number)) {
    if (p.tries >= TRIES) { dropNumber(kind); return `Wrong number, five times. It no longer works. Type: ${again}`; }
    writeSealed('pending.json', pending, { make: true });
    return `That is not the number. Nothing was changed. ${TRIES - p.tries} tries left.`;
  }
  dropNumber(kind); // a number works once
  return p;
}

/** Is the open number somewhere in a normal message? Then the AI would read it, so the number has to go. */
export function numberInText(text) {
  if (!fs.existsSync(at('pending.json'))) return false;
  return withLock('chat', () => {
    const pending = readPending(); let found = false;
    for (const number of new Set(text.match(/(?<!\d)\d{4}(?!\d)/g) ?? [])) for (const kind of Object.keys(pending)) if (pending[kind] && fits(pending[kind], number)) { delete pending[kind]; found = true; }
    if (found) writeSealed('pending.json', pending, { make: true });
    return found;
  });
}

const line = (n, row, text) => `${n}. ${DAYS[weekday(row.date)].slice(0, 3)} ${row.date} ${row.time}  ${row.platform} ${row.format}: ${text}`;
const start = (text, most = 70) => { const t = text.replace(/\s+/g, ' '); return [...t].length > most ? [...t].slice(0, most).join('') + '...' : t; };
const ms = (row, c) => toMs(row.date, row.time, c.get('TIMEZONE'));

/** The numbers are only for the chat program. Another program that loads this file gets nothing. */
function onlyChatProgram() {
  let program = ''; try { program = fs.realpathSync(process.argv[1]); } catch { /* none */ }
  if (program !== at('.claude', 'hooks', 'chat.mjs')) throw new Error('Only the chat program may do this');
}

function approvalsOrNew() {
  try { return readApprovals(); } catch (e) { if (!e.broken) throw e; return null; }
}

async function show(date) {
  const c = config();
  const check = checkCalendar();
  const general = check.wrong.filter((w) => !w.line);
  if (general.length) return `The posts cannot be shown yet:\n${general.map((w) => `- ${w.text}`).join('\n')}`;
  if (date && !dateIsReal(date)) return `"${date}" is not a real date. Write it like: show week 2027-03-01`;
  const monday = date ? mondayOf(date) : addDays(mondayOf(today()), 7);
  const sunday = addDays(monday, 6);
  const approvals = approvalsOrNew() ?? {};
  const items = [];
  for (const row of [...check.rows].sort((a, b) => (rowKey(a) < rowKey(b) ? -1 : 1))) {
    const key = rowKey(row);
    const wrong = check.wrong.filter((w) => w.line === row.line).map((w) => w.text);
    if (!OPEN.includes(row.status) && !wrong.length) continue;
    const post = check.posts.get(key) ?? { key, row, caption: '', meta: {}, media: [], fingerprint: '' };
    const entry = approvals[key];
    const approved = row.status === 'approved' && entry?.state === 'approved' && entry.fingerprint === post.fingerprint && !wrong.length;
    const inWeek = row.date >= monday && row.date <= sunday;
    const past = !(ms(row, c) > now());
    // Without a date, an earlier post that still needs a yes is shown too, for example one that was moved to this afternoon.
    if (!inWeek && !(!date && row.date < monday && row.date >= today() && !approved && !past)) continue;
    if (OPEN.includes(row.status) && !approved) {
      if (past) wrong.push('its time has passed. Give it a new time');
      else if (USED.includes(entry?.state)) wrong.push('this time was already used for a post. Give it a new time');
    }
    const notes_ = check.notes.filter((x) => x.line === row.line).map((x) => x.text); const careful = [];
    if (!approved) for (const t of twins(approvals, key, post.content)) {
      const old = check.rows.find((r) => rowKey(r) === t.key);
      if (t.state === 'done' && old?.status !== 'removed') wrong.push(`this very post already went out on ${t.key.slice(0, 16)}${t.url ? `: ${t.url}` : ''}`);
      else careful.push(t.state === 'done' ? `the same post was live on ${t.key.slice(0, 16)}, and the calendar says it was removed` : `the same post was started on ${t.key.slice(0, 16)}, and nobody knows whether it is public. Look at ${row.platform} first`);
    }
    items.push({ n: items.length + 1, careful, key, post, wrong, approved, notes: [...careful, ...notes_], state: approved ? 'already approved' : entry ? 'changed, needs your approval' : 'new, needs your approval' });
  }
  // The pictures that Meta will download must be the ones that the person sees here.
  const net = items.filter((i) => !i.approved && !i.wrong.length && i.post.meta.media_urls?.length);
  await Promise.race([
    Promise.all(net.map(async (i) => { const r = await addressesAreGood(i.post); if (!r.ok) (r.later ? i.notes : i.wrong).push(r.why); i.seen = true; })),
    new Promise((done) => { setTimeout(done, 25_000).unref(); }),
  ]);
  for (const i of net) if (!i.seen) i.notes.push('the public address did not answer in time. The publisher checks it again');

  if (!items.length) return `There are no open posts from ${monday} to ${sunday}.`;
  const ready = items.filter((i) => !i.approved && !i.wrong.length); const bad = items.filter((i) => i.wrong.length); const old = items.filter((i) => i.approved);
  const page = buildReview(items, c, `${monday} to ${sunday}`);
  const opened = await open(page);
  const out = [`${items.length} posts, ${monday} to ${sunday}. ${ready.length} need your approval, ${old.length} are already approved, ${bad.length} have a mistake.`,
    opened ? 'The page with all pictures and videos is open.' : 'Open this page to see all pictures and videos: reports/review.html', ''];
  for (const i of items) {
    if (i.approved && items.length > 30) continue;
    out.push(line(i.n, i.post.row, start(i.post.meta.title || i.post.caption || '(no text)')) + (i.approved ? '  [approved]' : ''));
    for (const w of i.wrong) out.push(`     MISTAKE: ${w}`);
    if (!i.approved) for (const w of i.notes) out.push(`     Look: ${w}`);
  }
  let text = out.join('\n');
  if (text.length > 8000) text = `${text.slice(0, 8000)}\n... The rest is on the page.`;
  if (!ready.length) return `${text}\n\nThere is nothing to approve.`;
  const number = newNumber('approve', { shown: ready.map((i) => ({ n: i.n, key: i.key, fingerprint: i.post.fingerprint })), all: items.length });
  const risky = ready.filter((i) => i.careful.length);
  if (risky.length) text += `\n\nCAREFUL: ${risky.map((i) => `post ${i.n}: ${i.careful.join('. ')}`).join('.\n')}.\nIf you approve it, it can be there twice. To leave it out, type: approve ${number} except ${risky.map((i) => i.n).join(', ')}`;
  return `${text}\n\n${bad.length ? `The ${bad.length} with a mistake cannot be approved yet.\n` : ''}To approve${ready.length < items.length ? ` the ${ready.length}` : ''}, type: approve ${number}`;
}

function approve({ number, except }) {
  const p = useNumber('approve', number, 'show next week');
  if (typeof p === 'string') return p;
  const c = config();
  const unknown = except.filter((n) => !p.shown.some((s) => s.n === n));
  if (unknown.length) return `Number ${unknown.join(', ')} was not one of the posts to approve. Nothing was approved. Type: show next week`;
  const chosen = p.shown.filter((s) => !except.includes(s.n));
  if (!chosen.length) return 'No post is left, so nothing was approved.';
  const check = checkCalendar();
  const changed = []; const late = [];
  for (const s of chosen) {
    const post = check.posts.get(s.key); const row = post?.row;
    if (!post || post.fingerprint !== s.fingerprint || check.wrong.some((w) => w.line === row.line) || !OPEN.includes(row.status)) changed.push(s.n);
    else if (!(ms(row, c) > now())) late.push(s);
  }
  if (changed.length) return `Post ${changed.join(', ')} changed since you saw it. Nothing was approved. Type: show next week`;
  const good = chosen.filter((s) => !late.includes(s));
  if (approvalsOrNew() === null) restartApprovals();
  const who = c.get('APPROVER');
  const used = changeApprovals((entries) => {
    const not = [];
    for (const s of good) {
      if (USED.includes(entries[s.key]?.state)) { not.push(s); continue; }
      entries[s.key] = { state: 'approved', platform: check.posts.get(s.key).row.platform, video: check.posts.get(s.key).row.format === 'video', fingerprint: s.fingerprint, content: check.posts.get(s.key).content, by: who, approved_at: isoNow(), tries: 0 };
    }
    return not;
  }, { make: true });
  const done = good.filter((s) => !used.includes(s));
  changeRows(done.map((s) => ({ key: s.key, status: 'approved', approved_by: who })));
  const next = done.filter((s) => AUTOMATIC.includes(check.posts.get(s.key).row.platform)).map((s) => check.posts.get(s.key).row).sort((a, b) => ms(a, c) - ms(b, c))[0];
  const out = [`${done.length} post${done.length === 1 ? '' : 's'} approved.`];
  if (next) out.push(`The first goes out on ${DAYS[weekday(next.date)]} ${next.date} at ${next.time}.`);
  if (late.length) out.push(`Post ${late.map((s) => s.n).join(', ')} was not approved, because its time has passed. Give it a new time.`);
  if (used.length) out.push(`Post ${used.map((s) => s.n).join(', ')} was not approved, because this time was already used for a post. Give it a new time.`);
  if (stopped()) out.push('Posting is still stopped. Type: start posting');
  return out.join(' ');
}

function listStart() {
  if (!stopped()) return 'Posting is already on.';
  const c = config(); const { rows, mistakes } = readCalendar();
  if (mistakes.length) return `Posting stays off until the calendar is right:\n${mistakes.map((m) => `- ${m}`).join('\n')}`;
  const waiting = rows.filter((r) => ['approved', 'uploaded'].includes(r.status) && AUTOMATIC.includes(r.platform)).sort((a, b) => ms(a, c) - ms(b, c));
  const next = waiting.filter((r) => ms(r, c) > now()); const past = waiting.filter((r) => !(ms(r, c) > now()));
  const number = newNumber('start', {});
  return [next.length ? `These ${next.length} go out next:` : 'No approved post is waiting.', ...next.slice(0, 25).map((r, i) => line(i + 1, r, r.product || r.caption_file)), ...(next.length > 25 ? [`... and ${next.length - 25} more`] : []),
    ...(past.length ? ['', `${past.length} have missed their time. They become "held" and are not sent late.`] : []), '', `To start posting again, type: start ${number}`].join('\n');
}

function startAgain(number) {
  if (!stopped()) return 'Posting is already on.';
  const p = useNumber('start', number, 'start posting');
  if (typeof p === 'string') return p;
  const c = config();
  const past = readCalendar().rows.filter((r) => ['approved', 'uploaded'].includes(r.status) && AUTOMATIC.includes(r.platform) && !(ms(r, c) > now())).map(rowKey);
  if (past.length) {
    if (approvalsOrNew() !== null && fs.existsSync(at('approvals.json'))) changeApprovals((entries) => { for (const key of past) if (entries[key] && entries[key].state !== 'done') Object.assign(entries[key], { state: 'held', at: isoNow() }); });
    for (const key of past) log('held', key, { why: 'its time passed while posting was stopped' });
    changeRows(past.map((key) => ({ key, status: 'held', notes: 'Its time passed while posting was stopped' })));
  }
  allowPosting();
  return `Posting is on again.${past.length ? ` ${past.length} post${past.length === 1 ? '' : 's'} missed the time and became "held".` : ''}`;
}

export async function run(c) {
  onlyChatProgram();
  if (c.name === 'show') return show(c.date);
  return withLock('chat', () => (c.name === 'approve' ? approve(c) : c.name === 'list' ? listStart() : startAgain(c.number)));
}
