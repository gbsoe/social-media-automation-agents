#!/usr/bin/env node
// Checks this computer once, after the installation and after an update:  node tools/check_setup.mjs
// It calls no platform. It only makes the empty files that the programs need.
import fs from 'node:fs';
import { at, main, say } from './lib/base.mjs';
import { config, configMistakes } from './lib/config.mjs';
import { prepareFolder } from './lib/prepare.mjs';
import { OLDEST_CLAUDE, atLeast, sandbox, versionOf } from './lib/setup.mjs';

await main(() => {
  const bad = []; const good = (ok, text, what) => { say(`${ok ? 'ok     ' : 'MISSING'}  ${text}`); if (!ok) bad.push(what ?? text); };
  let c; let mistakes; try { c = config(); mistakes = configMistakes(c); } catch (e) { mistakes = [e.message]; }
  if (!mistakes.length) prepareFolder();
  good(!mistakes.length, 'config.md', mistakes.join('\n  '));
  good(atLeast(process.versions.node, '22.19'), `Node.js ${process.versions.node}`, 'Node.js must be 22.19 or newer');
  for (const p of ['ffmpeg', 'ffprobe']) { const v = versionOf(p, ['-version']); good(v, `${p} ${v}`, `${p} is not installed. It comes with FFmpeg`); }
  if (c?.get('AGENT') === 'opencode') {
    const v = versionOf('opencode'); good(atLeast(v || '0', '2.0'), `OpenCode ${v}`, 'OpenCode must be version 2 or newer');
    say('note     OpenCode has no sandbox. Read "How the approval is protected" in the README.');
  } else {
    const v = versionOf('claude'); good(atLeast(v || '0', OLDEST_CLAUDE), `Claude Code ${v}`, `Claude Code must be ${OLDEST_CLAUDE} or newer. Type in a terminal: claude update`);
    const s = sandbox(); good(s.works, 'the sandbox that keeps the approval key away from the agent', `The sandbox does not work here. ${s.why}`);
  }
  if (process.platform !== 'win32') {
    if (fs.existsSync(at('.env'))) good(!(fs.statSync(at('.env')).mode & 0o077), 'only you can read .env', 'Type in a terminal in this folder: chmod 600 .env');
    good(fs.statSync(at('jobs', 'run.sh')).mode & 0o100, 'jobs/run.sh can start', 'Type in a terminal in this folder: chmod +x jobs/run.sh');
  }
  say(bad.length ? `\nTo do:\n${bad.map((b) => `- ${b}`).join('\n')}` : '\nThis computer is ready.');
  return bad.length ? 1 : 0;
});
