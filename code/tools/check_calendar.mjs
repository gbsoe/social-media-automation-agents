#!/usr/bin/env node
// Checks calendar.tsv and every post in it. No AI. Run it after every change:  node tools/check_calendar.mjs
import { main, say } from './lib/base.mjs';
import { checkCalendar } from './lib/check.mjs';

await main(() => {
  const { rows, wrong, notes } = checkCalendar();
  for (const n of notes) say(`Note, line ${n.line} (${n.key}): ${n.text}`);
  if (!wrong.length) { say(`The calendar is fine. ${rows.length} posts checked.`); return 0; }
  say(`The calendar has ${wrong.length} mistake${wrong.length === 1 ? '' : 's'}:`);
  for (const w of wrong) say(w.line ? `- line ${w.line} (${w.key}): ${w.text}` : `- ${w.text}`);
  return 1;
});
