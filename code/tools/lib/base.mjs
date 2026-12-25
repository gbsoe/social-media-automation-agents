// Shared basics: folders, secrets, safe file writing, locks, the clock.
// Plain Node.js, no packages.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

export const ROOT = fs.realpathSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..'));
export const at = (...parts) => path.join(ROOT, ...parts);

// ---------- .env and secrets ----------

// These values may be printed. Every other value in .env is treated as a secret.
const NOT_SECRET = new Set(['FB_PAGE_ID', 'IG_USER_ID', 'THREADS_USER_ID', 'YT_CLIENT_ID', 'SMTP_HOST', 'SMTP_PORT', 'SOCIAL_TEST_FOLDER']);
const secrets = new Set();
let envCache = null; let envLocked = false;

export function env(name) {
  if (!envCache) {
    envCache = {};
    let text = '';
    envLocked = false;
    try { text = fs.readFileSync(at('.env'), 'utf8'); } catch (e) {
      // Claude Code's sandbox hides .env from the agent's own commands. Scripts that need no key still work there.
      if (['EACCES', 'EPERM'].includes(e.code)) envLocked = true; else if (e.code !== 'ENOENT') throw new Error('.env cannot be read');
    }
    for (const line of text.replace(/^\uFEFF/, '').split(/\r?\n/)) {
      const m = /^\s*(?:export\s+)?([A-Z][A-Z0-9_]*)\s*=\s*(.*?)\s*$/.exec(line);
      if (!m) continue;
      let value = m[2];
      const quoted = /^(["'])(.*)\1$/.exec(value);
      if (quoted) value = quoted[2];
      envCache[m[1]] = value;
      if (value && !NOT_SECRET.has(m[1])) { addSecret(value); addAddressParts(value); }
    }
  }
  return envCache[name] ?? '';
}

export function needEnv(name) {
  const value = env(name);
  if (!value) throw new Error(envLocked ? '.env cannot be read from here. Only the scripts named under excludedCommands in .claude/settings.json may use the keys' : `${name} is empty in .env`);
  return value;
}

/** Changes one value in .env and keeps every other line as it is. */
export function saveEnv(name, value) {
  if (/[\r\n]/.test(value)) throw new Error('A value for .env may not have a line break');
  addSecret(value);
  let text = '';
  try { text = fs.readFileSync(at('.env'), 'utf8'); } catch (e) { if (e.code !== 'ENOENT') throw e; }
  const lines = text.split(/\r?\n/);
  const isLine = (l) => new RegExp(`^\\s*(?:export\\s+)?${name}\\s*=`).test(l);
  const first = lines.findIndex(isLine);
  if (first >= 0) lines[first] = `${name}=${value}`;
  else { if (lines.at(-1) === '') lines.pop(); lines.push(`${name}=${value}`, ''); }
  const kept = lines.filter((l, i) => !isLine(l) || i === (first >= 0 ? first : lines.length - 2));
  safeWrite(at('.env'), kept.join('\n'), 0o600);
  envCache = null;
}

export function addSecret(value) {
  if (typeof value === 'string' && value.length >= 6) secrets.add(value);
}

/** The key of a webhook is a part of its address. So the path and its long parts are secrets too. */
function addAddressParts(value) {
  if (!/^https?:\/\//i.test(value)) return;
  try { const u = new URL(value); if (u.pathname.length >= 8) addSecret(u.pathname); for (const part of [...u.pathname.split('/'), ...u.searchParams.values()]) if (part.length >= 8) addSecret(part); } catch { /* not an address */ }
}

/** Takes every known secret, and everything that looks like one, out of a text. */
export function redact(text) {
  env('X'); // makes sure that the secrets are loaded
  let out = String(text);
  for (const s of [...secrets].sort((a, b) => b.length - a.length)) {
    for (const form of [s, encodeURIComponent(s), JSON.stringify(s).slice(1, -1)]) out = out.split(form).join('[hidden]');
  }
  return out
    .replace(/((?:access_token|refresh_token|client_secret|input_token|code_verifier|key)["']?\s*[=:]\s*["']?)[^&\s"',}]{6,}/gi, '$1[hidden]')
    .replace(/\b(Bearer|OAuth)\s+[^\s"',}]{6,}/g, '$1 [hidden]');
}

/** The same for a whole object. Each value is cleaned by itself, so the names of the fields and the key of a post stay readable. */
export function redactValues(value) {
  if (typeof value === 'string') return redact(value);
  if (Array.isArray(value)) return value.map(redactValues);
  return value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).map(([k, v]) => [k, redactValues(v)])) : value;
}

/** True when a text holds one of the secrets. Used by the backup. */
export function holdsSecret(text) {
  env('X');
  return [...secrets].some((s) => s.length >= 12 && text.includes(s));
}

export const say = (text) => process.stdout.write(redact(text) + '\n');
export const complain = (text) => process.stderr.write(redact(text) + '\n');

// ---------- pretend servers (tests only) ----------
// They work only in a folder whose .env says SOCIAL_TEST_FOLDER=yes, and only on this computer (127.0.0.1).
// So a real key can never be sent to a pretend server, and a real folder never uses a pretend clock.

const testing = env('SOCIAL_TEST_FOLDER') === 'yes';
export const TEST_SERVER = (() => {
  const value = testing ? process.env.SOCIAL_TEST_SERVER : '';
  if (!value) return '';
  const url = new URL(value);
  if (url.protocol !== 'http:' || url.hostname !== '127.0.0.1') throw new Error('SOCIAL_TEST_SERVER must be on http://127.0.0.1');
  return url.origin;
})();
const shift = testing && process.env.SOCIAL_TEST_NOW ? Date.parse(process.env.SOCIAL_TEST_NOW) - Date.now() : 0;

/** The time now, in milliseconds. */
export const now = () => Date.now() + shift;
export const isoNow = () => new Date(now()).toISOString();
export const sleep = (ms) => new Promise((done) => setTimeout(done, TEST_SERVER ? Math.min(ms, 5) : ms));

// ---------- files ----------

const pause = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

/** Writes a whole file so that a power cut leaves either the old or the new version, never half of one. */
export function safeWrite(file, data, mode = 0o644) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const temp = path.join(path.dirname(file), `${path.basename(file)}.tmp-${process.pid}-${crypto.randomBytes(4).toString('hex')}`);
  try {
    const fd = fs.openSync(temp, 'wx', mode);
    try { fs.writeFileSync(fd, data); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
    for (let i = 0; ; i++) {
      try { fs.renameSync(temp, file); break; } catch (e) {
        // On Windows another program, such as a virus scanner, can hold the file for a moment.
        if (i >= 20 || !['EPERM', 'EACCES', 'EBUSY'].includes(e.code)) throw e;
        pause(100);
      }
    }
  } catch (e) {
    try { fs.unlinkSync(temp); } catch { /* it was never made */ }
    throw e;
  }
  try { const d = fs.openSync(path.dirname(file), 'r'); try { fs.fsyncSync(d); } finally { fs.closeSync(d); } } catch { /* not possible on Windows */ }
}

/** Adds one line to a file and waits until it is on the disk. Repairs a last line that was cut off. */
export function safeAppend(file, line) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const fd = fs.openSync(file, 'a+');
  try {
    const size = fs.fstatSync(fd).size;
    let start = '';
    if (size > 0) { const last = Buffer.alloc(1); fs.readSync(fd, last, 0, 1, size - 1); if (last[0] !== 10) start = '\n'; }
    fs.writeSync(fd, start + line.replace(/[\r\n]+/g, ' ') + '\n');
    fs.fsyncSync(fd);
  } finally { fs.closeSync(fd); }
}

/**
 * Reads a text that the agent may write, from one folder of the project. It must be a normal file that really lies there:
 * a link could point to .env or to the approval key, and this program can read those. A missing file gives null.
 */
export function readOwn(folder, name) {
  const full = at(folder, name); let real;
  try { fs.lstatSync(full); } catch (e) { if (['ENOENT', 'ENOTDIR'].includes(e.code)) return null; throw e; }
  try { real = fs.realpathSync(full); } catch { throw new Error(`${folder}/${name} is a link to nowhere. It was not read`); }
  if (!real.startsWith(at(folder) + path.sep)) throw new Error(`${folder}/${name} is a link to another place. It was not read`);
  const fd = fs.openSync(real, fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW ?? 0));
  try {
    const stat = fs.fstatSync(fd);
    if (!stat.isFile() || stat.nlink > 1) throw new Error(`${folder}/${name} is not a normal file, or it has a second name somewhere. It was not read`);
    return fs.readFileSync(fd, 'utf8');
  } finally { fs.closeSync(fd); }
}

export function readJson(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) {
    if (e.code === 'ENOENT' || e instanceof SyntaxError) return fallback;
    throw e;
  }
}

// "stop posting" is written down twice: as STOP.txt, where everyone sees it, and beside the approval key, where no command of the agent can take it away.
const stopMark = path.join(os.homedir(), '.social-approval', `stopped-${crypto.createHash('sha256').update(ROOT).digest('hex').slice(0, 16)}`);
export const stopped = () => fs.existsSync(at('STOP.txt')) || fs.existsSync(stopMark);
export function stopPosting(text) { safeWrite(at('STOP.txt'), text); safeWrite(stopMark, text, 0o600); }
export function allowPosting() { for (const f of [stopMark, at('STOP.txt')]) fs.rmSync(f, { force: true }); }
export function stoppedSince() { for (const f of [stopMark, at('STOP.txt')]) try { return new Date(fs.statSync(f).mtimeMs); } catch { /* look at the other one */ } return new Date(); }

// ---------- locks ----------

function lockIsOld(file, maxAge) {
  let text; let age;
  try { text = fs.readFileSync(file, 'utf8'); age = Date.now() - fs.statSync(file).mtimeMs; } catch { return null; }
  const pid = Number(text.split(' ')[0]);
  let alive = false;
  if (pid) { try { process.kill(pid, 0); alive = true; } catch (e) { alive = e.code === 'EPERM'; } }
  const old = pid ? !alive || age > maxAge : age > 60_000;
  return old ? text : null;
}

/** Takes a lock. Returns a function that gives it back, or null when another run has it. */
export function takeLock(name, maxAge = 10 * 60_000) {
  const file = at('reports', `.${name}.lock`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const mine = `${process.pid} ${crypto.randomBytes(8).toString('hex')}`;
  for (let i = 0; i < 2; i++) {
    try {
      fs.writeFileSync(file, mine, { flag: 'wx' });
      // A long run shows that it is still alive, so that nobody takes its lock away.
      const beat = setInterval(() => { try { fs.utimesSync(file, new Date(), new Date()); } catch { /* gone */ } }, 30_000);
      beat.unref();
      return () => {
        clearInterval(beat);
        try { if (fs.readFileSync(file, 'utf8') === mine) fs.unlinkSync(file); } catch { /* already gone */ }
      };
    } catch (e) { if (!['EEXIST', 'EPERM'].includes(e.code)) throw e; }
    const old = lockIsOld(file, maxAge);
    if (old === null) return null;
    // Left by a crash. Move it away first, and make sure that it is still the same old lock.
    const away = `${file}.${crypto.randomBytes(4).toString('hex')}`;
    try { fs.renameSync(file, away); } catch { return null; }
    if (fs.readFileSync(away, 'utf8') !== old) { try { fs.linkSync(away, file); } catch { /* someone else has it */ } fs.unlinkSync(away); return null; }
    fs.unlinkSync(away);
  }
  return null;
}

/** Runs a short piece of work while nobody else can touch the same files. */
export function withLock(name, work) {
  const until = Date.now() + 15_000;
  let release;
  while (!(release = takeLock(name, 60_000))) {
    if (Date.now() > until) throw new Error(`Another program is still using ${name}. Try again in a minute`);
    pause(40);
  }
  try { return work(); } finally { release(); }
}

/** Writes down that a job ran, so that the daily check can show the last time of each one. */
export function noteRun(job, ok, text = '') {
  try { safeWrite(at('reports', 'last-run', `${job}.json`), JSON.stringify({ at: isoNow(), ok, text: redact(text) }) + '\n'); } catch { /* the disk may be full; the daily check then says that the job did not run */ }
}
export const lastRun = (job) => readJson(at('reports', 'last-run', `${job}.json`), null);

/** True when an AI agent started this program from its own command tool, or in the weekly job. */
export function startedByAgent() {
  return ['SOCIAL_JOB', 'CLAUDECODE', 'OPENCODE', 'OPENCODE_TERMINAL'].some((name) => process.env[name]) || /_agent$/.test(process.env.AI_AGENT ?? '');
}

/** Runs a script's main part. An error is shown without secrets. */
export async function main(work) {
  try { process.exitCode = (await work()) ?? 0; } catch (e) {
    complain(`Stopped: ${e?.message ?? e}`);
    if (testing && process.env.SOCIAL_TEST_TRACE) complain(e?.stack ?? '');
    process.exitCode = 1;
  }
}
