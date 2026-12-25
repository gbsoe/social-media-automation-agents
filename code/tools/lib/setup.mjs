// What this computer needs: the right versions, and a working sandbox for the agent's commands.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

/** The first Claude Code that holds a message back when the chat program itself breaks (onFailure: "block"). */
export const OLDEST_CLAUDE = '2.1.295';

/** Is version a at least version b? */
export function atLeast(a, b) {
  const x = String(a).split('.').map(Number); const y = b.split('.').map(Number);
  for (let i = 0; i < y.length; i++) if ((x[i] || 0) !== y[i]) return (x[i] || 0) > y[i];
  return true;
}

const ask = (program, args) => { try { const [file, words, exact] = plain(program, args); const r = spawnSync(file, words, { encoding: 'utf8', timeout: 20_000, windowsHide: true, windowsVerbatimArguments: exact === true }); return r.error || r.status !== 0 ? '' : `${r.stdout}${r.stderr}`; } catch { return ''; } };
export const versionOf = (program, args = ['--version']) => /\d+\.\d+(\.\d+)?/.exec(ask(program, args))?.[0] ?? '';

/** Windows: a program that npm installed is a .cmd file, and Node.js starts those only through a command window. */
export function plain(program, args, { platform = process.platform, folders = (process.env.PATH ?? process.env.Path ?? '').split(path.delimiter), there = fs.existsSync } = {}) {
  if (platform !== 'win32') return [program, args];
  for (const folder of folders) {
    if (there(path.join(folder, `${program}.exe`))) return [path.join(folder, `${program}.exe`), args];
    const cmd = path.join(folder, `${program}.cmd`);
    if (!there(cmd)) continue;
    // Inside double quotes, only these letters still mean something to the command window.
    if ([cmd, ...args].some((a) => /["%!\r\n]/.test(a))) throw new Error(`"${program}" is a .cmd file here, and this text cannot be given to it safely`);
    return ['cmd.exe', ['/d', '/s', '/c', `"${[cmd, ...args].map((a) => `"${a}"`).join(' ')}"`], true];
  }
  return [program, args];
}

/** Can Claude Code lock the agent's commands into a sandbox here? { works, why } */
export function sandbox(platform = process.platform) {
  if (platform === 'darwin') return { works: true, why: '' };
  if (platform !== 'linux') return { works: false, why: 'Windows itself has no sandbox for Claude Code. It works in WSL2' };
  const missing = [['bwrap', 'bubblewrap'], ['socat', 'socat']].filter(([p]) => !versionOf(p, [p === 'socat' ? '-V' : '--version'])).map(([, name]) => name);
  if (missing.length) return { works: false, why: `Type in a terminal: sudo apt-get install ${missing.join(' ')}` };
  const trial = spawnSync('bwrap', ['--ro-bind', '/', '/', '--unshare-net', '--dev', '/dev', 'true'], { timeout: 10_000 });
  return trial.status === 0 ? { works: true, why: '' } : { works: false, why: 'bubblewrap is there, but the system stops it. On Ubuntu this is AppArmor: https://code.claude.com/docs/en/sandbox-troubleshooting' };
}
