// Opens a page, file or folder with the person's own programs, and copies text. Never through a command line text.
import { spawn, spawnSync } from 'node:child_process';
import { TEST_SERVER, at, safeAppend } from './base.mjs';

const note = (text) => { safeAppend(at('reports', 'opened-in-test.txt'), JSON.stringify(text)); return true; };

export function open(target) {
  if (TEST_SERVER) return Promise.resolve(note(target));
  const [program, args] = process.platform === 'darwin' ? ['open', [target]]
    : process.platform === 'win32' ? ['rundll32', ['url.dll,FileProtocolHandler', target]] : ['xdg-open', [target]];
  return new Promise((done) => {
    try {
      const child = spawn(program, args, { detached: true, stdio: 'ignore', windowsHide: true });
      child.on('error', () => done(false));
      child.on('spawn', () => { child.unref(); done(true); });
    } catch { done(false); }
  });
}

/** Copies text to the clipboard. Returns false when this computer has no program for it. */
export function copy(text) {
  if (TEST_SERVER) return note(text);
  const ways = process.platform === 'darwin' ? [['pbcopy', []]] : process.platform === 'win32' ? [['clip', []]]
    : [...(process.env.WAYLAND_DISPLAY ? [['wl-copy', []]] : []), ['xclip', ['-selection', 'clipboard']], ['xsel', ['--clipboard', '--input']]];
  // Windows' own program needs UTF-16 to keep letters such as é or 你 as they are.
  const input = process.platform === 'win32' ? Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(text, 'utf16le')]) : text;
  return ways.some(([program, args]) => spawnSync(program, args, { input, timeout: 5000, stdio: ['pipe', 'ignore', 'ignore'], windowsHide: true }).status === 0);
}
