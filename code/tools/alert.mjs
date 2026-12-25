#!/usr/bin/env node
// Sends one alert:  node tools/alert.mjs "The text"
import { main, say } from './lib/base.mjs';
import { alert } from './lib/alerts.mjs';

await main(async () => {
  const text = process.argv.slice(2).join(' ').trim();
  if (!text) throw new Error('Write the text behind the command: node tools/alert.mjs "Test"');
  if (await alert(text.slice(0, 3000))) { say('The alert was sent.'); return 0; }
  return 1;
});
