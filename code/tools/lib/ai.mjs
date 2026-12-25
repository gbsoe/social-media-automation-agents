// Shared parts of ai_clip.mjs and ai_sound.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { at, needEnv, safeWrite } from './base.mjs';
import { request } from './http.mjs';

/** Reads the options and the text, and makes sure that the result is saved inside content/. */
export function readOptions(extra) {
  const { values } = parseArgs({ options: { text: { type: 'string' }, 'text-file': { type: 'string' }, out: { type: 'string' }, ...extra } });
  const inside = (name) => { const full = path.resolve(at(), name); if (!full.startsWith(at('content') + path.sep)) throw new Error(`${name} must be inside content/`); return full; };
  if (!values.out) throw new Error('Say where to save it: --out content/2027-03-01/name');
  const target = inside(values.out);
  // A folder that is really a link to somewhere else is refused.
  fs.mkdirSync(path.dirname(target), { recursive: true });
  if (!(fs.realpathSync(path.dirname(target)) + path.sep).startsWith(fs.realpathSync(at('content')) + path.sep)) throw new Error('The target must be inside content/');
  let text = values.text;
  if (values['text-file']) { const real = fs.realpathSync(inside(values['text-file'])); if (!real.startsWith(fs.realpathSync(at('content')) + path.sep)) throw new Error('The text file must be inside content/'); text = fs.readFileSync(real, 'utf8'); }
  text = (text ?? '').trim();
  if (!text) throw new Error('Give the text with --text "..." or --text-file content/...');
  if (text.length > 5000) throw new Error('The text is longer than 5,000 characters');
  return { ...values, text, target };
}

export function save(target, data) { safeWrite(target, data); return path.relative(at(), target).split(path.sep).join('/'); }

const GEMINI = 'https://generativelanguage.googleapis.com/v1beta';
export const geminiKey = () => ({ 'x-goog-api-key': needEnv('GEMINI_API_KEY') });

/** One call to Google's Gemini API. Gives the last picture, sound or video part of the answer. */
export async function gemini(body, kind) {
  const a = await request(`${GEMINI}/interactions`, { method: 'POST', headers: geminiKey(), json: body, timeout: 15 * 60_000, maxBytes: 300_000_000 });
  if (!a.ok) throw new Error(`Google refused it (${a.status}): ${String(a.json?.error?.message ?? '').slice(0, 300)}`);
  const part = (a.json?.steps ?? []).filter((s) => s.type === 'model_output').flatMap((s) => s.content ?? []).filter((p) => p.type === kind).at(-1);
  if (!part) throw new Error('Google gave no file. It may have refused the text. Change it and try once more');
  return part;
}
