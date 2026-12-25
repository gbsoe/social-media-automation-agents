#!/usr/bin/env node
// The weekly job: lets the AI agent prepare drafts for next week, and then checks the result with plain code.
// It cannot approve and cannot publish. jobs/run.sh (Mac, Linux) and jobs/run.ps1 (Windows) start it.
// WEEKLY_MODEL in config.md chooses the model: haiku (standard) or sonnet for Claude Code, or a name like deepseek/deepseek-flash for OpenCode.
import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, at, main, noteRun, say, sleep, stopped, takeLock } from '../tools/lib/base.mjs';
import { alert } from '../tools/lib/alerts.mjs';
import { readApprovals } from '../tools/lib/approvals.mjs';
import { rowKey } from '../tools/lib/calendar.mjs';
import { checkCalendar, today } from '../tools/lib/check.mjs';
import { config, configMistakes } from '../tools/lib/config.mjs';
import { prepareFolder } from '../tools/lib/prepare.mjs';
import { OLDEST_CLAUDE, atLeast, plain, sandbox, versionOf } from '../tools/lib/setup.mjs';
import { addDays, mondayOf } from '../tools/lib/time.mjs';

const HOURS = 3;
// Without "Read" in this list, Claude Code reads only inside this folder. Everything that is not named here is refused.
const ALLOWED = ['Edit(content/**)', 'Edit(calendar.tsv)', 'Edit(reports/**)', 'Bash(node tools/fetch_products.mjs *)', 'Bash(node tools/check_calendar.mjs)',
  'Bash(node tools/report.mjs --quiet *)', 'Bash(node tools/finish_media.mjs *)', 'Bash(node tools/ai_clip.mjs *)', 'Bash(node tools/ai_sound.mjs *)'];

/** A fingerprint of every file that the weekly job must not touch. */
function lockedFiles() {
  const out = {};
  const walk = (name) => { const full = at(name); let s; try { s = fs.lstatSync(full); } catch { return; } if (s.isDirectory()) { for (const n of fs.readdirSync(full)) if (n !== 'node_modules') walk(path.join(name, n)); } else if (s.isFile()) out[name] = crypto.createHash('sha256').update(fs.readFileSync(full)).digest('hex'); };
  ['tools', 'jobs', '.claude', '.opencode', 'CLAUDE.md', 'AGENTS.md', 'config.md', 'opencode.json', 'package.json', '.env'].forEach(walk);
  return out;
}

/** The program and its words. `safe` says whether the agent's commands run in a sandbox. */
function agent(c, safe) {
  const model = c.get('WEEKLY_MODEL'); let task = fs.readFileSync(at('jobs', 'weekly-drafts.md'), 'utf8').trim();
  if (process.platform === 'win32') task = 'Read jobs/weekly-drafts.md and do that task from the first line to the last.'; // a long text cannot be given to every program there
  if (c.get('AGENT') === 'opencode') return ['opencode', ['run', '--standalone', '--agent', 'weekly', ...(model && model !== 'haiku' ? ['--model', model] : []), task]];
  // A video page is a small program that the agent wrote. Without a sandbox it is not started while nobody is there.
  const allowed = [...ALLOWED, ...(safe ? ['Bash(npx hyperframes render *)'] : [])];
  return ['claude', ['-p', task, '--model', model || 'haiku', '--append-system-prompt-file', at('CLAUDE.md'), '--strict-mcp-config', '--permission-mode', 'dontAsk', '--allowedTools', allowed.join(',')]];
}

function start(program, args, log) {
  return new Promise((done) => {
    const out = fs.openSync(log, 'a', 0o600);
    // SOCIAL_JOB tells the chat program to refuse, and the publisher to refuse --live.
    const [file, words, exact] = plain(program, args);
    const child = spawn(file, words, { cwd: ROOT, windowsVerbatimArguments: exact === true, env: { ...process.env, SOCIAL_JOB: '1', CLAUDE_BASH_MAINTAIN_PROJECT_WORKING_DIR: '1' }, stdio: ['ignore', out, out], windowsHide: true });
    const timer = setTimeout(() => { child.kill(); setTimeout(() => child.kill('SIGKILL'), 10_000).unref(); }, HOURS * 3_600_000);
    const end = (r) => { clearTimeout(timer); fs.closeSync(out); done(r); };
    child.on('error', (e) => end({ missing: e.code === 'ENOENT', code: 1 }));
    child.on('exit', (code, signal) => end({ code: code ?? 1, signal }));
  });
}

await main(async () => {
  if (stopped()) { say('STOP.txt is there. No drafts were made.'); return 0; }
  const release = takeLock('weekly', HOURS * 3_600_000);
  if (!release) { await alert('The weekly drafts did not start: another run is still busy'); return 1; }
  const finish = async (ok, text) => { noteRun('weekly-drafts', ok, text); await alert(text); return ok ? 0 : 1; };
  try {
    const c = config(); const bad = configMistakes(c);
    if (bad.length) return await finish(false, `The weekly drafts did not start. ${bad[0]}`);
    prepareFolder();
    const before = lockedFiles(); const began = Date.now(); const name = `reports/weekly-${today()}.log`;
    fs.mkdirSync(at('reports'), { recursive: true });
    let safe = false;
    if (c.get('AGENT') !== 'opencode') {
      const v = versionOf('claude'); if (v && !atLeast(v, OLDEST_CLAUDE)) return await finish(false, `The weekly drafts did not start. Claude Code ${v} is too old. Type in a terminal: claude update`);
      const s = sandbox(); safe = s.works;
      if (v && !safe && process.platform === 'linux') return await finish(false, `The weekly drafts did not start, because the sandbox does not work on this computer. ${s.why}`);
    }
    const [program, args] = agent(c, safe);
    const r = await start(program, args, at(name));
    await sleep(1100); // some disks save times in whole seconds only

    // "Finished" is not the same as "done". The agent may be a small model, so nothing here depends on its own words.
    const after = lockedFiles(); const touched = [...new Set([...Object.keys(before), ...Object.keys(after)])].filter((f) => before[f] !== after[f]);
    if (touched.length) return await finish(false, `The weekly job changed files that it must not touch: ${touched.slice(0, 5).join(', ')}. Type "stop posting", and put the files back from the last backup`);
    if (r.missing) return await finish(false, `The weekly drafts did not start: the program "${program}" was not found. Add its folder to the PATH line in jobs/run.sh or jobs/run.ps1`);
    if (r.code !== 0) return await finish(false, `The weekly drafts failed${r.signal ? ' or took too long' : ''}. The reason is in ${name}. If it is a sign-in: Claude Code needs /login, OpenCode needs /connect`);
    let text = '';
    try { if (fs.statSync(at('reports', 'NEXT-WEEK.md')).mtimeMs >= began - 1000) text = fs.readFileSync(at('reports', 'NEXT-WEEK.md'), 'utf8'); } catch { /* it was not written */ }
    if (!text.trim()) return await finish(false, 'The weekly drafts ended, but there is no new reports/NEXT-WEEK.md');
    const check = checkCalendar(); const monday = addDays(mondayOf(today()), 7);
    const rows = check.rows.filter((x) => x.date >= monday && x.date <= addDays(monday, 6));
    let approvals = {}; try { approvals = readApprovals(); } catch { /* the publisher reports it */ }
    const pretend = check.rows.filter((x) => x.status === 'approved' && !approvals[rowKey(x)]);
    if (!rows.length) return await finish(false, `The weekly drafts ended, but the calendar has no posts for the week of ${monday}`);
    if (pretend.length) return await finish(false, `The weekly job wrote "approved" in ${pretend.length} row(s) that no person approved. They will not go out. Ask the agent to set them back to draft`);
    if (/^\W*VIDEOS TO RENDER/m.test(text)) return await finish(true, `Next week is prepared (${rows.length} posts). Videos are still to be made. Type: render the videos`);
    if (/^\W*CLIPS TO MAKE/m.test(text)) return await finish(true, `Next week is prepared (${rows.length} posts). AI scenes are still to be made. Type: make the clips`);
    if (check.wrong.length) return await finish(false, `The drafts for next week are ready, but the calendar has ${check.wrong.length} mistake(s). The first: ${check.wrong[0].key ? `${check.wrong[0].key}: ` : ''}${check.wrong[0].text}. Type: Fix the mistakes in the calendar`);
    return await finish(true, `Next week is ready (${rows.length} posts). Type: show next week`);
  } catch (e) { return await finish(false, `The weekly drafts stopped with an error: ${e.message}`); } finally { release(); }
});
