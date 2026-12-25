#!/usr/bin/env node
// Connects the YouTube channel, once. It opens Google's page; the owner signs in there and says yes.
// The key goes straight into .env and is never shown.
import crypto from 'node:crypto';
import http from 'node:http';
import { addSecret, main, needEnv, saveEnv, say } from './lib/base.mjs';
import { config } from './lib/config.mjs';
import { googleError } from './lib/errors.mjs';
import { request } from './lib/http.mjs';
import { open } from './lib/open.mjs';
import { useKey, youtubeIdentity } from './lib/youtube.mjs';

const BASE = 'https://www.googleapis.com/auth/';

await main(async () => {
  const c = config();
  if (!c.get('YOUTUBE_CHANNEL')) throw new Error('Write YOUTUBE_CHANNEL in config.md first');
  const scopes = [`${BASE}youtube`, ...(c.get('RESULTS') === 'api' ? [`${BASE}yt-analytics.readonly`] : [])];
  const secret = crypto.randomBytes(48).toString('base64url'); const state = crypto.randomBytes(24).toString('base64url');
  addSecret(secret);

  // A small page on this computer only, where Google sends the answer.
  const page = (text) => `<!doctype html><meta charset="utf-8"><title>YouTube</title><p style="font:18px system-ui;margin:3rem">${text}</p>`;
  let finish; let fail; const answer = new Promise((a, b) => { finish = a; fail = b; });
  const server = http.createServer((q, r) => {
    const url = new URL(q.url, 'http://127.0.0.1');
    const say_ = (code, text) => { r.writeHead(code, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', connection: 'close' }); r.end(page(text)); };
    if (q.method !== 'GET' || url.pathname !== '/') return say_(404, 'Nothing here.');
    const got = url.searchParams.get('state') ?? '';
    if (got.length !== state.length || !crypto.timingSafeEqual(Buffer.from(got), Buffer.from(state))) return say_(400, 'This answer does not belong to this sign-in. Close this page.');
    if (url.searchParams.get('code')) { say_(200, 'Thank you. You can close this page and go back to the chat.'); return finish(url.searchParams.get('code')); }
    say_(200, 'YouTube was not connected. You can close this page.');
    return fail(new Error('The sign-in was not finished'));
  });
  await new Promise((ok, bad) => { server.once('error', bad); server.listen(0, '127.0.0.1', ok); });
  const back = `http://127.0.0.1:${server.address().port}`;
  const timer = setTimeout(() => fail(new Error('Nobody signed in within ten minutes. Start again')), 600_000);
  try {
    const address = `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({
      client_id: needEnv('YT_CLIENT_ID'), redirect_uri: back, response_type: 'code', scope: scopes.join(' '), state, access_type: 'offline', prompt: 'consent',
      code_challenge: crypto.createHash('sha256').update(secret).digest('base64url'), code_challenge_method: 'S256',
    })}`;
    const opened = await open(address);
    say(`${opened ? 'Google\'s page is open in the browser.' : 'Open this address in the browser:'} Sign in with the account that owns the channel "${c.get('YOUTUBE_CHANNEL')}", choose the channel, and say yes.\n${address}`);
    const code = await answer; addSecret(code);
    const a = await request('https://oauth2.googleapis.com/token', { method: 'POST', form: { code, client_id: needEnv('YT_CLIENT_ID'), client_secret: needEnv('YT_CLIENT_SECRET'), code_verifier: secret, redirect_uri: back, grant_type: 'authorization_code' } });
    if (!a.ok || !a.json?.access_token) throw googleError(a);
    addSecret(a.json.refresh_token); useKey(a.json.access_token);
    if (!a.json.refresh_token) throw new Error('Google gave no lasting key. Start again, and say yes to everything on Google\'s page');
    if (!String(a.json.scope).split(' ').includes(scopes[0])) throw new Error('The box for YouTube was not ticked on Google\'s page. Start again');
    const { found, wanted } = await youtubeIdentity();
    if (String(found).trim().toLowerCase() !== wanted.trim().toLowerCase()) throw new Error(`This is the channel "${found}", but YOUTUBE_CHANNEL in config.md says "${wanted}". Nothing was saved`);
    saveEnv('YT_REFRESH_TOKEN', a.json.refresh_token);
    say(`YouTube is connected to "${found}".`);
    return 0;
  } finally { clearTimeout(timer); server.close(); server.closeAllConnections(); }
});
