// Reads and changes calendar.tsv. Each post is one row with twelve columns, separated by tabs.
import fs from 'node:fs';
import { at, safeWrite, withLock } from './base.mjs';

export const COLUMNS = ['date', 'time', 'platform', 'format', 'product', 'caption_file', 'media_file', 'link', 'status', 'approved_by', 'live_url', 'notes'];
export const PLATFORMS = ['instagram', 'facebook', 'threads', 'tiktok', 'youtube', 'reddit'];
/** The platforms that tools/publish.mjs posts to by itself. */
export const AUTOMATIC = ['instagram', 'facebook', 'threads', 'youtube'];
export const STATUSES = ['draft', 'approved', 'uploaded', 'scheduled', 'live', 'changes', 'held', 'failed', 'removed'];
/** Rows that still need a person's approval, or have it and wait for their time. */
export const OPEN = ['draft', 'changes', 'approved'];

const file = () => at('calendar.tsv');
export const rowKey = (row) => `${row.date} ${row.time} ${row.platform}`;
/** Splits a cell with several files or products. They are separated by a semicolon. */
export const several = (cell) => cell.split(';').map((s) => s.trim()).filter(Boolean);
const cell = (value) => String(value).replace(/[\t\r\n]+/g, ' ').trim();

export function readCalendar() {
  let text;
  try { text = fs.readFileSync(file(), 'utf8'); } catch { return { rows: [], mistakes: ['calendar.tsv is missing. Copy examples/calendar.tsv to start'] }; }
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/);
  const mistakes = []; const rows = [];
  if (lines[0].split('\t').map((s) => s.trim()).join('\t') !== COLUMNS.join('\t')) {
    return { rows, mistakes: [`calendar.tsv: the first line must be these words with a tab between them: ${COLUMNS.join(' ')}`] };
  }
  lines.forEach((line, i) => {
    if (i === 0 || line.trim() === '') return;
    const cells = line.split('\t');
    if (cells.length !== COLUMNS.length) { mistakes.push(`calendar.tsv line ${i + 1}: it has ${cells.length} columns, not ${COLUMNS.length}`); return; }
    rows.push({ line: i + 1, ...Object.fromEntries(COLUMNS.map((name, n) => [name, cells[n].trim()])) });
  });
  return { rows, mistakes };
}

/** Changes some cells of rows, found by date, time and platform. Everything else in the file stays as it is. */
export function changeRows(changes) {
  if (!changes.length) return [];
  return withLock('calendar', () => {
    const text = fs.readFileSync(file(), 'utf8');
    const end = text.includes('\r\n') ? '\r\n' : '\n';
    const lines = text.split(/\r?\n/);
    const done = [];
    for (const { key, ...cells } of changes) {
      for (let i = 1; i < lines.length; i++) {
        const parts = lines[i].split('\t');
        if (parts.length !== COLUMNS.length || rowKey({ date: parts[0].trim(), time: parts[1].trim(), platform: parts[2].trim() }) !== key) continue;
        if (cells.notes) { // a new note must not wipe out the numbers of permissions (P-012) and licences (M-004)
          const numbers = (parts[11].match(/(?<![\p{L}\p{N}])[PM]-\d+/gu) ?? []).filter((x) => !cells.notes.includes(x));
          cells.notes = [...numbers, cells.notes].join(', ');
        }
        for (const [name, value] of Object.entries(cells)) parts[COLUMNS.indexOf(name)] = cell(value);
        lines[i] = parts.join('\t');
        done.push(key);
      }
    }
    const next = lines.join(end);
    if (next !== text) safeWrite(file(), next);
    return done;
  });
}
