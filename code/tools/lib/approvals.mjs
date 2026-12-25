// What a person approved, and what happened to it since (approvals.json).
//
// Three protections:
// 1. The file is sealed with a key that lies outside this folder. If an agent or a script edits the file,
//    the seal no longer fits and nothing is approved.
// 2. An approval can be used once. It is marked "started" on the disk before a platform is called,
//    so a run that was cut off can never send the same post a second time.
// 3. Every post that goes out is also written down beside the key, outside this folder. An old backup of this folder cannot undo that.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { ROOT, at, readJson, safeWrite, safeAppend, withLock, redactValues, isoNow } from './base.mjs';
import { config } from './config.mjs';

const keyFile = () => path.join(os.homedir(), '.social-approval', 'key');

function sealKey(make) {
  try {
    const key = fs.readFileSync(keyFile(), 'utf8').trim();
    if (/^[0-9a-f]{64}$/.test(key)) return key;
  } catch (e) { if (e.code !== 'ENOENT') throw new Error('The approval key in your home folder cannot be read'); }
  if (!make) return null;
  safeWrite(keyFile(), crypto.randomBytes(32).toString('hex') + '\n', 0o600);
  try { fs.chmodSync(path.dirname(keyFile()), 0o700); } catch { /* Windows */ }
  return fs.readFileSync(keyFile(), 'utf8').trim();
}

// The folder's own place is part of the seal. So a copy of the folder, or a backup that was unpacked somewhere else, cannot post.
const context = (name) => `v2|${name}|${config().get('BRAND_CODE')}|${config().get('COUNTRY_CODE')}|${ROOT}|`;
const hmac = (key, text) => crypto.createHmac('sha256', key).update(text).digest('hex');
const same = (a, b) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));

/** Scrambles the 4-digit number. Without the key outside this folder, nobody can find the number by trying all of them. */
export const scramble = (salt, number) => hmac(sealKey(true), `number|${salt}|${number}`);

export function writeSealed(name, body, { make = false } = {}) {
  const key = sealKey(make);
  if (!key) throw new Error('The approval key in your home folder is missing');
  safeWrite(at(name), JSON.stringify({ body, seal: hmac(key, context(name) + JSON.stringify(body)) }, null, 1) + '\n', 0o600);
}

/** The content of a sealed file, null when there is no file, or an error when somebody changed it. */
export function readSealed(name) {
  if (!fs.existsSync(at(name))) return null;
  const file = readJson(at(name), null);
  const key = sealKey(false);
  if (!key || !file?.body || typeof file.seal !== 'string' || !same(file.seal, hmac(key, context(name) + JSON.stringify(file.body)))) {
    const e = new Error(`${name} was changed by something other than the chat program, or it comes from another computer or folder. Nothing in it counts. Type: show next week`);
    e.broken = true;
    throw e;
  }
  return file.body;
}

// ---------- what went out, outside this folder ----------

const sentFile = () => path.join(os.homedir(), '.social-approval', 'sent.txt');
export function wasSent(fingerprint) {
  try { return fs.readFileSync(sentFile(), 'utf8').split('\n').some((l) => l.split(' ')[1] === fingerprint); } catch (e) { if (e.code === 'ENOENT') return false; throw e; }
}
/** Written before the call that makes a post public. */
export const rememberSent = (fingerprint) => safeAppend(sentFile(), `${isoNow()} ${fingerprint}`);

// ---------- the approvals ----------
// States: approved > started > (waiting | uploaded) > sending > done, or held when nobody is sure.

export const readApprovals = () => readSealed('approvals.json') ?? {};

export function changeApprovals(work, options) {
  return withLock('approvals', () => {
    const entries = readApprovals();
    const answer = work(entries);
    writeSealed('approvals.json', entries, options);
    return answer;
  });
}

/** Moves one approval to its next state, but only from a state where that is allowed. */
export function moveApproval(key, from, state, more = {}) {
  return changeApprovals((entries) => {
    const entry = entries[key];
    if (!entry || !from.includes(entry.state)) throw new Error(`${key} is "${entry?.state ?? 'not approved'}" and cannot become "${state}"`);
    Object.assign(entry, { state, at: isoNow() }, more);
    return { ...entry };
  });
}

/**
 * Starts a new approvals.json when the old one no longer counts, for example on a new computer.
 * Every post that the log knows as started or done stays used, so it cannot go out again.
 */
export function restartApprovals() {
  return withLock('approvals', () => {
    if (fs.existsSync(at('approvals.json'))) fs.renameSync(at('approvals.json'), at('reports', `approvals-not-valid-${Date.now()}.json`));
    const entries = {}; const content = {};
    for (const line of readLog().lines) if (line.content) content[line.key] = line.content;
    for (const line of readLog().lines) if (['started', 'uploaded', 'sending', 'done', 'held'].includes(line.event)) entries[line.key] = { state: line.event === 'done' ? 'done' : 'held', platform: line.platform, fingerprint: '', content: content[line.key] ?? '', at: line.at, id: line.id, url: line.url };
    writeSealed('approvals.json', entries, { make: true });
  });
}

export const USED = ['started', 'waiting', 'uploaded', 'sending', 'done', 'held'];
/** Other approvals of the very same post, at another time, that were sent or may have been sent. */
export const twins = (entries, key, content) => Object.entries(entries).filter(([k, e]) => k !== key && content && e.content === content && USED.includes(e.state)).map(([k, e]) => ({ key: k, ...e }));

// ---------- the log that people can read ----------

const logFile = () => at('reports', 'publish-log.jsonl');

export function log(event, key, more = {}) {
  // Only the values are cleaned. Cleaning the finished line would take the post's own "key" for a secret.
  safeAppend(logFile(), JSON.stringify(redactValues({ at: isoNow(), event, key, ...more })));
}

export function readLog() {
  let text = '';
  try { text = fs.readFileSync(logFile(), 'utf8'); } catch (e) { if (e.code !== 'ENOENT') throw e; }
  const lines = []; const broken = [];
  for (const line of text.split('\n')) {
    if (!line.trim()) continue;
    try { const v = JSON.parse(line); if (v && typeof v.key === 'string' && typeof v.event === 'string') lines.push(v); else broken.push(line); } catch { broken.push(line); }
  }
  return { lines, broken };
}
