// Sends one message to the person, to a chat webhook or by email. No packages.
import net from 'node:net';
import tls from 'node:tls';
import crypto from 'node:crypto';
import { at, complain, env, isoNow, needEnv, now, readJson, redact, safeAppend, safeWrite } from './base.mjs';
import { config } from './config.mjs';
import { request } from './http.mjs';

async function webhook(text) {
  const address = needEnv('ALERT_WEBHOOK'); const host = new URL(address).hostname;
  // Discord wants "content". Slack and most others want "text".
  const json = /(^|\.)discord(app)?\.com$/.test(host) ? { content: text.slice(0, 1900), allowed_mentions: { parse: [] } } : { text };
  const a = await request(address, { method: 'POST', json, timeout: 20_000, secretPath: true });
  if (!a.ok) throw new Error(`the webhook answered ${a.status}`);
}

/** A small mail sender: a secure connection (port 465), sign-in, one plain text mail. */
async function email(text, subject) {
  const host = needEnv('SMTP_HOST'); const user = needEnv('SMTP_USER'); const to = needEnv('ALERT_TO'); const from = env('ALERT_FROM') || user;
  if (/[\r\n<>\s]/.test(to + from)) throw new Error('ALERT_TO and ALERT_FROM must be plain email addresses');
  const socket = tls.connect({ host, port: Number(env('SMTP_PORT') || 465), servername: net.isIP(host) ? undefined : host });
  socket.setTimeout(20_000, () => socket.destroy(new Error('the mail server did not answer')));
  try {
    await new Promise((ok, bad) => { socket.once('secureConnect', ok); socket.once('error', bad); });
    socket.setEncoding('utf8');
    const lines = (async function* read() { let rest = ''; for await (const part of socket) { rest += part; let i; while ((i = rest.indexOf('\r\n')) >= 0) { yield rest.slice(0, i); rest = rest.slice(i + 2); } } }());
    const answer = async (...good) => {
      for (;;) {
        const { value, done } = await lines.next();
        if (done) throw new Error('the mail server closed the connection');
        if (value[3] === '-') continue;
        if (!good.includes(Number(value.slice(0, 3)))) throw new Error(`the mail server refused (${value.slice(0, 3)})`);
        return;
      }
    };
    const say = (line) => socket.write(line + '\r\n');
    await answer(220); say('EHLO localhost'); await answer(250);
    say(`AUTH PLAIN ${Buffer.from(`\0${user}\0${needEnv('SMTP_PASSWORD')}`).toString('base64')}`); await answer(235);
    say(`MAIL FROM:<${from}>`); await answer(250); say(`RCPT TO:<${to}>`); await answer(250, 251); say('DATA'); await answer(354);
    say([`From: <${from}>`, `To: <${to}>`, `Subject: =?UTF-8?B?${Buffer.from(subject).toString('base64')}?=`, `Date: ${new Date(now()).toUTCString().replace('GMT', '+0000')}`, `Message-ID: <${crypto.randomUUID()}@${from.split('@')[1]}>`,
      'MIME-Version: 1.0', 'Content-Type: text/plain; charset=UTF-8', 'Content-Transfer-Encoding: base64', '', Buffer.from(text).toString('base64').replace(/.{76}/g, '$&\r\n'), '.'].join('\r\n'));
    await answer(250); say('QUIT');
  } finally { socket.destroy(); }
}

/** Sends an alert. If that fails, writes it to reports/NEEDS-PERSON.md. Never throws. */
export async function alert(text) {
  let brand = ''; let way = '';
  try { const c = config(); brand = [c.get('BRAND'), c.get('COUNTRY')].filter(Boolean).join(', '); way = c.get('ALERTS').toLowerCase(); } catch { /* the alert must go out without config.md too */ }
  const full = redact(`${brand ? `[${brand}] ` : ''}${text}`);
  try {
    if (way === 'email') await email(full, `Social media: ${brand || 'alert'}`); else await webhook(full);
    return true;
  } catch (e) {
    complain(`The alert could not be sent: ${e.message}`);
    try { safeAppend(at('reports', 'NEEDS-PERSON.md'), `- ${isoNow()}: an alert could not be sent (${redact(e.message)}). It said: ${full}`); } catch { /* the disk may be full */ }
    return false;
  }
}

/** Sends problems as one message, and each problem only once in 20 hours. */
export async function alertOnce(problems) {
  const file = at('reports', 'alerts-sent.json'); const sent = readJson(file, {}); const time = now();
  for (const k of Object.keys(sent)) if (time - sent[k] > 20 * 3_600_000) delete sent[k];
  const name = (p) => crypto.createHash('sha256').update(redact(p)).digest('hex').slice(0, 16);
  const fresh = [...new Set(problems)].filter((p) => !sent[name(p)]);
  if (!fresh.length) return;
  if (await alert(fresh.length === 1 ? fresh[0] : `${fresh.length} things need you:\n${fresh.map((p) => `- ${p}`).join('\n')}`)) {
    for (const p of fresh) sent[name(p)] = time;
    try { safeWrite(file, JSON.stringify(sent)); } catch { /* it is only a memory aid */ }
  }
}
