// Makes the files that the programs keep their memory in, if they are not there yet.
// This matters for the sandbox on Linux: while a command of the agent runs, a locked file that does not exist shows up
// as an empty file for everyone. A real file does not have that problem.
import fs from 'node:fs';
import { at, safeWrite } from './base.mjs';
import { BY_HAND_HEAD, RESULTS_HEAD } from './results.mjs';
import { restartApprovals, writeSealed } from './approvals.mjs';

export function prepareFolder() {
  fs.mkdirSync(at('reports', 'last-run'), { recursive: true });
  const make = (name, text) => { if (!fs.existsSync(at('reports', name))) safeWrite(at('reports', name), text); };
  make('publish-log.jsonl', ''); make('ai-spend.tsv', 'when\twhat\tusd\n');
  make('results.tsv', `${RESULTS_HEAD}\n`); make('numbers-by-hand.tsv', `${BY_HAND_HEAD}\n`);
  for (const name of ['alerts-sent.json', 'platform-pause.json', 'threads-key.json']) make(name, '{}\n');
  // Both need config.md and the key in the home folder. What the log knows as sent stays sent.
  if (!fs.existsSync(at('approvals.json'))) restartApprovals();
  if (!fs.existsSync(at('pending.json'))) writeSealed('pending.json', {}, { make: true });
}
