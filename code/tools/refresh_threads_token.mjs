#!/usr/bin/env node
// Renews the Threads key once a week. It lasts 60 days and is lost when nobody renews it.
//   node tools/refresh_threads_token.mjs            the weekly run
//   node tools/refresh_threads_token.mjs --first    once, at the start: turns the owner's first key (1 hour) into one of 60 days
import { at, isoNow, main, noteRun, now, readJson, safeWrite, saveEnv, say } from './lib/base.mjs';
import { alert } from './lib/alerts.mjs';
import { config } from './lib/config.mjs';
import { meaning } from './lib/errors.mjs';
import { newThreadsKey } from './lib/threads.mjs';

await main(async () => {
  const first = process.argv[2] === '--first';
  if (process.argv[2] && !first) throw new Error('Use: node tools/refresh_threads_token.mjs [--first]');
  if (!first && !config().yes('THREADS')) { say('Threads is off in config.md. Nothing to do.'); return 0; }
  const note = at('reports', 'threads-key.json');
  // This runs even while posting is stopped: a key that is not renewed is lost.
  if (!first && now() - Date.parse(readJson(note, {}).renewed_at ?? 0) < 25 * 3_600_000) { say('The key was renewed less than a day ago. Nothing to do.'); return 0; }
  try {
    const { key, seconds } = await newThreadsKey(first);
    saveEnv('THREADS_TOKEN', key);
    const ends = new Date(now() + seconds * 1000).toISOString();
    safeWrite(note, JSON.stringify({ renewed_at: isoNow(), ends }) + '\n');
    noteRun('threads-key', true, `lasts until ${ends.slice(0, 10)}`);
    say(`The Threads key was renewed. It lasts until ${ends.slice(0, 10)}.`);
    return 0;
  } catch (e) {
    noteRun('threads-key', false, meaning(e).text);
    await alert(`The Threads key could not be renewed. ${meaning(e).text}`);
    return 1;
  }
});
