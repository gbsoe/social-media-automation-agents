#!/usr/bin/env node
// The publisher. No AI. It posts only what a person approved, at its time, and never the same post twice.
//   node tools/publish.mjs             a dry run: it checks everything and sends nothing
//   node tools/publish.mjs --dry-run   the same
//   node tools/publish.mjs --live      posts for real. Only the computer's scheduler or a person starts this
import { at, isoNow, main, noteRun, now, readJson, safeWrite, say, sleep, startedByAgent, stopPosting, stopped, takeLock } from './lib/base.mjs';
import { alert, alertOnce } from './lib/alerts.mjs';
import { log, moveApproval, readApprovals, readLog, rememberSent, twins, wasSent } from './lib/approvals.mjs';
import { AUTOMATIC, changeRows, readCalendar, rowKey, several } from './lib/calendar.mjs';
import { checkPost, offersIn } from './lib/check.mjs';
import { config, configMistakes } from './lib/config.mjs';
import { PlatformError, StillBusy, meaning } from './lib/errors.mjs';
import { clock, publicAddress } from './lib/http.mjs';
import { facebook, instagram } from './lib/meta.mjs';
import { loadPost } from './lib/post.mjs';
import { addressesAreGood, productIsGood } from './lib/products.mjs';
import { threads } from './lib/threads.mjs';
import { local, toMs } from './lib/time.mjs';
import * as youtube from './lib/youtube.mjs';

const HOUR = 3_600_000;
const LATE = 2 * HOUR;        // an older post is never sent late by itself
const EARLY = 3 * HOUR;       // a YouTube video is uploaded, as private, this long before its time
const MOST_IN_A_DAY = 2;      // posts for each platform in 24 hours, whatever the calendar says
const MOST_TRIES = 3;
const PLATFORMS = { facebook, instagram, threads };
const EVERY_STATE = ['approved', 'started', 'waiting', 'uploaded', 'sending'];

const args = process.argv.slice(2);
const live = args[0] === '--live';
const problems = [];          // goes to the person as one message at the end
const closed = new Set();     // platforms that are left alone for the rest of this run
let c;

const name = (row) => `${row.platform}, ${row.date} ${row.time}`;
const due = (row) => toMs(row.date, row.time, c.get('TIMEZONE'));

// ---------- what can happen to a post that does not go out ----------

/** Nobody is sure, or a person must decide. It is never tried again. */
function hold(row, why) {
  const key = rowKey(row);
  if (live) {
    if (readApprovals()[key]) moveApproval(key, EVERY_STATE, 'held', { why });
    log('held', key, { platform: row.platform, why });
    changeRows([{ key, status: 'held', notes: why }]);
  }
  problems.push(`${name(row)}: held. ${why}`);
}

/** It did not go out, that is certain. It needs a change and a new approval. */
function withdraw(row, why) {
  const key = rowKey(row);
  if (live) {
    if (readApprovals()[key]) moveApproval(key, EVERY_STATE, 'withdrawn', { why });
    log('withdrawn', key, { platform: row.platform, why });
    changeRows([{ key, status: 'changes', notes: why }]);
  }
  problems.push(`${name(row)}: not sent. ${why}`);
}

/** It did not go out, and the next run may try again. */
function later(row, why, from, countsAsTry) {
  const key = rowKey(row); const entry = readApprovals()[key];
  if (!live) { say(`${name(row)}: would wait for the next run. ${why}`); return; }
  if (from === 'uploaded') { log('waits', key, { platform: row.platform, why }); return; }
  const tries = (entry.tries ?? 0) + (countsAsTry ? 1 : 0);
  if (tries >= MOST_TRIES) { hold(row, `It was tried ${MOST_TRIES} times and did not work, so it was not sent. ${why}`); return; }
  moveApproval(key, ['approved', 'started', 'waiting'], 'approved', { tries, saved: null });
  log('not-sent', key, { platform: row.platform, why, tries });
}

function stopEverything(why) {
  if (live && !stopped()) stopPosting(`The publisher stopped posting at ${isoNow()}.\n${why}\nTo go on, type in the chat: start posting\n`);
  problems.push(`Posting is stopped. ${why}`);
}

/** An error before the last step. The post is not public. */
function failedBefore(row, error, from) {
  const { text, action } = meaning(error);
  if (action === 'hold') return hold(row, text);
  if (action === 'stop') { hold(row, text); return stopEverything(text); }
  if (action === 'platform' || action === 'pause') { closed.add(row.platform); problems.push(text); }
  if (action === 'pause' && live) safeWrite(at('reports', 'platform-pause.json'), JSON.stringify({ ...readJson(at('reports', 'platform-pause.json'), {}), [row.platform]: now() + 24 * HOUR }));
  return later(row, text, from, action === 'again');
}

// ---------- the checks right before a post goes out ----------

function sentLately(platform) {
  return Object.values(readApprovals()).filter((e) => e.platform === platform && e.sent_at && now() - e.sent_at < 24 * HOUR).length;
}

/** Is the post still exactly what was approved? */
function stillApproved(row, post) {
  const fresh = readCalendar().rows.filter((r) => rowKey(r) === rowKey(row));
  return fresh.length === 1 && fresh[0].status === row.status && loadPost(fresh[0]).fingerprint === post.fingerprint && readApprovals()[rowKey(row)]?.fingerprint === post.fingerprint;
}

/** The last look before a platform is called: did this very post go out already, by another row or from another copy of this folder? */
function sentBefore(row, post, entry) {
  if (wasSent(post.fingerprint)) return 'This post was already sent from this computer, perhaps from a copy of this folder';
  // A person saw the warning about older ones. Only what happened after the approval is new.
  const twin = twins(readApprovals(), rowKey(row), post.content).find((t) => !(t.at < entry.approved_at));
  return twin ? `The very same post was sent on ${twin.key.slice(0, 16)}` : '';
}

/** Product, offer, public addresses and the limit for a day. True when the post may go out now. */
async function allGood(row, post, from) {
  const day = local(now(), c.get('TIMEZONE')).date;
  const over = offersIn(post, c).find((o) => day < o.first || day > o.last);
  if (over) { withdraw(row, `The offer ${over.code} runs from ${over.first} to ${over.last}`); return false; }
  for (const id of several(row.product)) {
    const p = await productIsGood(id, c);
    if (!p.ok) { if (p.later) later(row, p.why, from, true); else withdraw(row, `${p.why[0].toUpperCase()}${p.why.slice(1)}`); return false; }
  }
  if (row.platform !== 'facebook' && row.platform !== 'youtube' && post.media.length && post.meta.media_urls?.length) {
    const a = await addressesAreGood(post);
    if (!a.ok) { if (a.later) later(row, a.why, from, true); else withdraw(row, a.why); return false; }
  }
  if (sentLately(row.platform) >= MOST_IN_A_DAY) { problems.push(`${name(row)}: waits, because ${MOST_IN_A_DAY} posts already went out on ${row.platform} in the last 24 hours`); return false; }
  return true;
}

function finished(row, id, url, entry = {}) {
  moveApproval(rowKey(row), ['sending'], 'done', { id: String(id), url, ...entry });
  log('done', rowKey(row), { platform: row.platform, id: String(id), url });
  changeRows([{ key: rowKey(row), status: 'live', live_url: url }]);
  say(`${name(row)}: live, ${url}`);
}

const UNSURE = 'It may have been published all the same. Look at the account before you do anything else.';

// ---------- Facebook, Instagram and Threads ----------

async function sendPost(row, entry) {
  const key = rowKey(row); const post = loadPost(row); const platform = PLATFORMS[row.platform];
  if (post.fingerprint !== entry.fingerprint) return withdraw(row, `It was changed after the approval${post.problems.length ? ` (${post.problems[0]})` : ''}. Type: show next week`);
  const { wrong } = checkPost(post, c, true);
  if (wrong.length) return withdraw(row, wrong[0]);
  if (!(await allGood(row, post, entry.state))) return undefined;
  const before = sentBefore(row, post, entry);
  if (before) return hold(row, `${before}. It was not sent again`);
  if (!live) { say(`${name(row)}: would be posted now. "${post.caption.slice(0, 60).replace(/\s+/g, ' ')}"`); log('dry-run', key, { platform: row.platform }); return undefined; }
  if (stopped()) return undefined;

  // From here on a run that is cut off leaves "started" on the disk, and nothing is tried again.
  const saved = entry.state === 'waiting' ? entry.saved : null;
  moveApproval(key, ['approved', 'waiting'], 'started');
  log('started', key, { platform: row.platform, content: post.content });
  let ready;
  try { ready = await platform.prepare(post, saved); } catch (e) {
    if (e instanceof StillBusy) { moveApproval(key, ['started'], 'waiting', { saved: e.saved }); log('waiting', key, { platform: row.platform }); return undefined; }
    return failedBefore(row, e, 'started');
  }
  if (stopped()) return later(row, 'Posting was stopped', 'started', false);
  if (!stillApproved(row, post)) return withdraw(row, 'It was changed while it was being prepared. Type: show next week');

  rememberSent(post.fingerprint);
  moveApproval(key, ['started'], 'sending', { sent_at: now(), saved: ready });
  log('sending', key, { platform: row.platform });
  let id;
  try { id = await platform.send(post, ready); if (!id) throw new PlatformError(row.platform, `${row.platform} gave no clear answer`, 'hold'); } catch (e) {
    const m = meaning(e);
    hold(row, `${m.text}. ${UNSURE}`);
    if (m.action === 'stop') stopEverything(m.text);
    if (['platform', 'pause'].includes(m.action)) closed.add(row.platform);
    return undefined;
  }
  let url; let why = 'its address could not be read';
  for (let i = 0; i < 3 && !url; i++) { if (i) await sleep(10_000); try { url = publicAddress(await platform.confirm(post, id))?.href; } catch (e) { why = meaning(e).text; } }
  if (!url) return hold(row, `${row.platform} took the post (number ${id}), but it is not confirmed: ${why}. Look at the account. If it is there, mark it as live`);
  return finished(row, id, url);
}

// ---------- YouTube ----------

async function sendVideo(row, entry) {
  const key = rowKey(row); const post = loadPost(row);
  const isUp = entry.state === 'uploaded';
  if (post.fingerprint !== entry.fingerprint) return withdraw(row, `It was changed after the approval. Type: show next week${isUp ? '. The first version is on YouTube as a private video. Delete it in YouTube Studio' : ''}`);
  const { wrong } = checkPost(post, c, true);
  if (wrong.length) return withdraw(row, wrong[0]);

  const before = sentBefore(row, post, entry);
  if (before) return hold(row, `${before}. It was not sent again`);
  if (!isUp) {
    if (!live) { say(`${name(row)}: would be uploaded now as private, and made public at its time. "${post.meta.title}"`); log('dry-run', key, { platform: row.platform }); return undefined; }
    if (stopped()) return undefined;
    moveApproval(key, ['approved'], 'started');
    log('started', key, { platform: 'youtube', content: post.content });
    let id;
    try { id = await youtube.upload(post); } catch (e) {
      if (meaning(e).action === 'hold') return hold(row, `${e.message}. ${await lookOnYouTube(post)}`);
      return failedBefore(row, e, 'started');
    }
    entry = moveApproval(key, ['started'], 'uploaded', { id, thumbnail: false });
    log('uploaded', key, { platform: 'youtube', id });
    changeRows([{ key, status: 'uploaded', notes: `YouTube video ${id}, still private` }]);
    row.status = 'uploaded';
  }

  const video = entry.id;
  let state;
  try { state = await youtube.videoState(video); } catch (e) { return failedBefore(row, e, 'uploaded'); }
  if (state.gone) return hold(row, 'The uploaded video is no longer on YouTube');
  if (['failed', 'rejected', 'deleted'].includes(state.upload) || ['failed', 'terminated'].includes(state.processing)) return hold(row, `YouTube could not use the video ${state.why}. It is not public. Look in YouTube Studio`);
  if (state.processing !== 'succeeded' && state.upload !== 'processed') { say(`${name(row)}: YouTube is still working on the video`); return undefined; }
  if (post.thumbnail && !entry.thumbnail && live) {
    try { await youtube.setThumbnail(video, post.thumbnail); } catch (e) {
      const m = meaning(e);
      if (['again', 'wait'].includes(m.action)) return later(row, m.text, 'uploaded');
      return hold(row, `YouTube did not take the thumbnail, so the video is still private. Verify the channel's phone number, or set thumbnail and visibility in YouTube Studio. ${m.text}`);
    }
    entry = moveApproval(key, ['uploaded'], 'uploaded', { thumbnail: true });
  }
  if (now() < due(row)) return undefined;

  if (!(await allGood(row, post, 'uploaded'))) return undefined;
  if (!live) { say(`${name(row)}: would be made public now`); return undefined; }
  if (stopped()) return undefined;
  if (!stillApproved(row, post)) return withdraw(row, 'It was changed after the approval. Type: show next week. The first version is on YouTube as a private video. Delete it in YouTube Studio');
  rememberSent(post.fingerprint);
  moveApproval(key, ['uploaded'], 'sending', { sent_at: now() });
  log('sending', key, { platform: 'youtube', id: video });
  let error = '';
  try { await youtube.makePublic(post, video); } catch (e) { error = `${meaning(e).text}. `; }
  for (let i = 0; i < 3; i++) {
    if (i) await sleep(10_000);
    try { state = await youtube.videoState(video); if (state.privacy === 'public') return finished(row, video, youtube.watchAddress(post, video)); } catch (e) { error ||= `${meaning(e).text}. `; state = {}; }
  }
  return hold(row, state.privacy === 'private' ? `${error}The video is uploaded but still private. Open YouTube Studio and set this video to Public` : `${error}${UNSURE}`);
}

async function lookOnYouTube(post) {
  try {
    const id = await youtube.newestWithTitle(post.meta.title);
    return id ? `A video with this title is on YouTube as private (${id}). Do not upload it again` : 'No video with this title is among the newest uploads';
  } catch { return 'YouTube could not be asked. Look in YouTube Studio'; }
}

// ---------- one run ----------

/** A run that was cut off left "started" or "sending". Nobody knows what happened, so a person looks first. */
async function holdCutOff(rows) {
  const entries = readApprovals(); const { lines, broken } = readLog(); const last = new Map(lines.map((l) => [l.key, l.event]));
  if (broken.length) problems.push(`reports/publish-log.jsonl has ${broken.length} line(s) that cannot be read, probably from a power cut`);
  for (const [key, entry] of Object.entries(entries)) {
    const cut = ['started', 'sending'].includes(entry.state);
    // The log is a second witness. If it knows more than the approvals do, the post is not sent.
    const doubt = entry.state === 'approved' && (['started', 'sending', 'uploaded', 'done', 'held'].includes(last.get(key)) || broken.some((l) => l.includes(key)));
    if (!cut && !doubt) continue;
    const row = rows.find((r) => rowKey(r) === key) ?? { date: key.slice(0, 10), time: key.slice(11, 16), platform: entry.platform, caption_file: '', media_file: '' };
    const more = row.platform === 'youtube' && cut && !closed.has('youtube') ? await lookOnYouTube(loadPost(row)) : UNSURE;
    hold(row, `A run was cut off in the middle. ${more}`);
    row.status = 'held';
  }
}

/** Brings the calendar in line with what really happened, for example when somebody changed a finished row. */
function repairCalendar() {
  const entries = readApprovals(); const changes = [];
  for (const row of readCalendar().rows) {
    const e = entries[rowKey(row)];
    if (e?.state === 'done' && e.url && ['draft', 'changes', 'approved', 'uploaded'].includes(row.status)) changes.push({ key: rowKey(row), status: 'live', live_url: e.url });
    if (e?.state === 'held' && ['approved', 'uploaded'].includes(row.status)) changes.push({ key: rowKey(row), status: 'held' });
    if (e?.state === 'uploaded' && row.status === 'approved') changes.push({ key: rowKey(row), status: 'uploaded' });
  }
  if (live) changeRows(changes);
}

/** Do the keys belong to the accounts in config.md? If one does not, nothing at all goes out. */
async function rightAccounts(platforms) {
  for (const p of platforms) {
    try {
      const { found, wanted, setting } = await (p === 'youtube' ? youtube.youtubeIdentity() : PLATFORMS[p].identity());
      const same = (x) => String(x ?? '').normalize('NFC').trim().replace(/^@/, '').toLowerCase();
      if (!wanted || same(found) !== same(wanted)) { problems.push(`Nothing was sent. The ${p} key belongs to "${found}", but ${setting} says "${wanted || 'nothing'}". It may be the key of another brand or country`); return false; }
      if (!live) say(`${p}: the key belongs to ${found}, as config.md says`);
    } catch (e) {
      const m = meaning(e);
      closed.add(p);
      if (m.action === 'stop') { stopEverything(m.text); return false; }
      if (['platform', 'pause', 'hold'].includes(m.action)) problems.push(m.text); else say(`${p}: ${m.text}. It tries again on the next run`);
    }
  }
  if (Math.abs(clock.offBy) > 5 * 60_000) { problems.push(`Nothing was sent. This computer's clock is wrong by about ${Math.round(Math.abs(clock.offBy) / 60_000)} minutes. Set date and time to automatic`); return false; }
  return true;
}

async function run() {
  c = config();
  const mistakes = configMistakes(c);
  if (mistakes.length) { problems.push(`The publisher did not run. ${mistakes[0]}`); return 1; }
  const calendar = readCalendar();
  for (const m of calendar.mistakes) problems.push(m);
  let entries;
  try { entries = readApprovals(); } catch (e) { problems.push(`Nothing was sent. ${e.message}`); return 1; }

  // Two rows for the same platform and time: nobody can tell which one was approved.
  const count = new Map(); for (const r of calendar.rows) count.set(rowKey(r), (count.get(rowKey(r)) ?? 0) + 1);
  const rows = calendar.rows.filter((r) => { if (count.get(rowKey(r)) === 1) return true; if (['approved', 'uploaded'].includes(r.status)) problems.push(`${name(r)}: not sent, because this row is in the calendar twice`); return false; });

  await holdCutOff(rows);
  repairCalendar();
  entries = readApprovals();

  const todo = []; const time = now();
  for (const row of rows) {
    if (!AUTOMATIC.includes(row.platform)) continue;
    const key = rowKey(row); const entry = entries[key]; const at_ = due(row);
    if (Number.isNaN(at_)) { if (['approved', 'uploaded'].includes(row.status)) problems.push(`${name(row)}: not sent, because the date or time is wrong`); continue; }
    if (['draft', 'changes'].includes(row.status)) { if (time >= at_ && time - at_ < LATE && entry?.state !== 'done' && entry?.state !== 'withdrawn') problems.push(`${name(row)}: not sent, because nobody approved it`); continue; }
    if (!['approved', 'uploaded'].includes(row.status) || ['done', 'held'].includes(entry?.state)) continue;
    if (!entry || entry.state === 'withdrawn') {
      problems.push(`${name(row)}: not sent. The calendar says "${row.status}", but no person approved it in the chat`);
      if (live) changeRows([{ key, status: 'draft', approved_by: '' }]);
      continue;
    }
    if (time - at_ > LATE) { hold(row, `Its time has passed by more than two hours, so it was not sent late.${entry.state === 'uploaded' ? ' The video is on YouTube as private' : ''}`); continue; }
    const early = row.platform === 'youtube' && (entry.state === 'uploaded' || at_ - time <= EARLY);
    if (time >= at_ || early) todo.push({ row, entry, at_ });
  }
  todo.sort((a, b) => a.at_ - b.at_);

  const pause = readJson(at('reports', 'platform-pause.json'), {});
  for (const p of AUTOMATIC) if (pause[p] > time) closed.add(p);
  const on = { facebook: c.get('FACEBOOK_PAGE'), instagram: c.get('INSTAGRAM_ACCOUNT'), threads: c.yes('THREADS'), youtube: c.yes('YOUTUBE') };
  const wanted = AUTOMATIC.filter((p) => !closed.has(p) && (todo.some((t) => t.row.platform === p) || (!live && on[p])));
  if (!(await rightAccounts(wanted))) return 1;

  for (const { row, entry } of todo) {
    if (stopped()) break;
    if (closed.has(row.platform)) continue;
    if ((row.platform === 'threads' || row.platform === 'youtube') && !on[row.platform]) { problems.push(`${name(row)}: not sent, because ${row.platform} is turned off in config.md`); continue; }
    try { await (row.platform === 'youtube' ? sendVideo : sendPost)(row, entry); } catch (e) { problems.push(`${name(row)}: ${meaning(e).text}. The next run looks at it again`); }
  }
  if (!todo.length) say(live ? 'Nothing is due.' : 'Dry run: no approved post is due at this moment.');
  return 0;
}

await main(async () => {
  if (args.length > 1 || (args[0] && !['--live', '--dry-run'].includes(args[0]))) throw new Error('Use: node tools/publish.mjs [--dry-run | --live]');
  if (live && startedByAgent()) throw new Error('--live works only from the computer\'s scheduler, or when a person types it in a normal terminal window');
  if (stopped()) { say('STOP.txt is there. Nothing was sent.'); return 0; }
  const release = takeLock('publisher');
  if (!release) { say('Another run is still busy. Nothing was sent.'); return 0; }
  let code = 1;
  try { code = await run(); } catch (e) { problems.push(`The publisher stopped with an error: ${e.message}`); } finally {
    for (const p of [...new Set(problems)]) say(`! ${p}`);
    if (live) { try { await alertOnce(problems); } catch { await alert(problems.join('\n')); } }
    noteRun('publisher', code === 0 && !problems.length, `${live ? 'live' : 'dry run'}${problems.length ? `, ${problems.length} problem(s)` : ''}`);
    release();
  }
  return code;
});
