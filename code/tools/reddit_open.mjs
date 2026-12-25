#!/usr/bin/env node
// Prepares the next approved Reddit post: copies the text, opens the folder with the picture, and opens Reddit's page
// in the person's own browser with the title filled in. It cannot click or post. The person does that.
//   node tools/reddit_open.mjs [2027-03-03]
import path from 'node:path';
import { main, say, stopped } from './lib/base.mjs';
import { readApprovals } from './lib/approvals.mjs';
import { readCalendar, rowKey } from './lib/calendar.mjs';
import { checkPost } from './lib/check.mjs';
import { config } from './lib/config.mjs';
import { copy, open } from './lib/open.mjs';
import { loadPost } from './lib/post.mjs';
import { dateIsReal } from './lib/time.mjs';

await main(async () => {
  if (stopped()) { say('STOP.txt is there. Nothing was opened.'); return 1; }
  const c = config(); const date = process.argv[2];
  if (date && !dateIsReal(date)) throw new Error('Write the date like 2027-03-03');
  if (!c.yes('REDDIT')) { say('REDDIT is off in config.md. Nothing was opened.'); return 1; }
  const rows = readCalendar().rows.filter((r) => r.platform === 'reddit' && !['live', 'removed', 'failed', 'held'].includes(r.status) && (!date || r.date === date)).sort((a, b) => (rowKey(a) < rowKey(b) ? -1 : 1));
  const row = rows.find((r) => r.status === 'approved') ?? rows[0];
  if (!row) { say('There is no Reddit post waiting.'); return 1; }
  const post = loadPost(row); const entry = readApprovals()[rowKey(row)];
  if (row.status !== 'approved' || entry?.state !== 'approved' || entry.fingerprint !== post.fingerprint) { say(`The Reddit post of ${row.date} is not approved, or it changed after the approval. Nothing was opened. Type: show next week`); return 1; }
  const { wrong } = checkPost(post, c);
  if (wrong.length) { say(`Nothing was opened. ${wrong[0]}`); return 1; }
  const address = `https://www.reddit.com/r/${encodeURIComponent(post.meta.community)}/submit?${new URLSearchParams({ title: post.meta.title.trim(), ...(row.format === 'link' ? { url: row.link } : {}) })}`;
  const copied = copy(post.caption);
  if (post.media.length) await open(path.dirname(post.media[0].path));
  const opened = await open(address);
  say(`${opened ? 'Reddit is open in your browser.' : `Open this address: ${address}`}\nCommunity: r/${post.meta.community}\nTitle: ${post.meta.title.trim()}${post.meta.flair ? `\nFlair: ${post.meta.flair}` : ''}${post.media.length ? `\nPicture: ${post.media[0].name}` : ''}\n${copied ? 'The text is copied. Click into the text field and paste it.' : 'The text could not be copied on this computer. Copy it from here:'}${copied ? '' : `\n\n${post.caption}`}\nRead it once more, and click Post yourself.`);
  return 0;
});
