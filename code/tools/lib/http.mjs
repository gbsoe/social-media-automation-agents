// Every connection to the internet goes through here: time limits, size limits, https only.
import dns from 'node:dns/promises';
import net from 'node:net';
import { TEST_SERVER, now } from './base.mjs';

/** The call did not get an answer. For a sending call this means: nobody knows whether it arrived. */
export class NoAnswer extends Error {}

/** Only normal public https addresses. No local network, no plain IP addresses, no user names inside. */
export function publicAddress(address) {
  let url;
  try { url = new URL(address); } catch { return null; }
  const host = url.hostname;
  if (url.protocol !== 'https:' || url.username || url.password || url.port) return null;
  if (!host.includes('.') || host.startsWith('[') || /^[\d.]+$/.test(host) || /\.(local|localhost|internal|lan|home|arpa)$/i.test(host)) return null;
  return url;
}

const PRIVATE = new net.BlockList();
for (const [a, bits] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['224.0.0.0', 3]]) PRIVATE.addSubnet(a, bits, 'ipv4');
for (const [a, bits] of [['::', 128], ['::1', 128], ['64:ff9b:1::', 48], ['fc00::', 7], ['fe80::', 10], ['ff00::', 8]]) PRIVATE.addSubnet(a, bits, 'ipv6');
/** True for an address inside a home or office network, or on this computer. */
export function privateIp(ip) {
  const four = /^::ffff:([\d.]+)$/i.exec(ip)?.[1] ?? ip;
  return PRIVATE.check(four, net.isIP(four) === 6 ? 'ipv6' : 'ipv4');
}
/** A public name can point to a private address. Then nothing is fetched. */
export async function pointsInside(host, look = (h) => dns.lookup(h, { all: true })) {
  let found; try { found = await look(host); } catch { return false; } // no answer from the name service: the call itself then fails too, or a proxy looks the name up
  return found.some((x) => privateIp(x.address));
}

// The newest difference between this computer's clock and a platform's clock.
export const clock = { offBy: 0 };

export async function request(address, { method = 'GET', headers = {}, form, json, body, timeout = 60_000, maxBytes = 25_000_000, redirects = 0, secretPath = false } = {}) {
  const url = publicAddress(address);
  if (!url) throw new Error('This is not a normal public https address');
  const where = secretPath ? url.hostname : url.hostname + url.pathname;
  if (!TEST_SERVER && await pointsInside(url.hostname)) throw new Error(`${url.hostname} points to an address inside a private network`);
  const target = TEST_SERVER ? `${TEST_SERVER}/${url.hostname}${url.pathname}${url.search}` : url.href;
  const send = { ...headers };
  let payload = body;
  if (form && !(form instanceof FormData)) { payload = new URLSearchParams(form).toString(); send['content-type'] = 'application/x-www-form-urlencoded'; } else if (form) payload = form;
  if (json !== undefined) { payload = JSON.stringify(json); send['content-type'] = 'application/json; charset=UTF-8'; }
  const stop = AbortSignal.timeout(timeout);
  let answer; let data;
  try {
    answer = await fetch(target, { method, headers: send, body: payload, redirect: 'manual', signal: stop });
    if (Number(answer.headers.get('content-length')) > maxBytes) { await answer.body?.cancel(); throw new TypeError('TOO BIG'); }
    const parts = []; let size = 0;
    if (answer.body) for await (const part of answer.body) { size += part.length; if (size > maxBytes) throw new TypeError('TOO BIG'); parts.push(part); }
    data = Buffer.concat(parts);
  } catch (e) {
    if (e?.message === 'TOO BIG') throw new Error(`The answer from ${where} is too big`);
    throw new NoAnswer(`No answer from ${where} (${stop.aborted ? 'it took too long' : e?.cause?.code ?? e?.code ?? 'the connection broke'})`);
  }
  const date = Date.parse(answer.headers.get('date') ?? '');
  if (date) clock.offBy = now() - date;
  if ([301, 302, 303, 307, 308].includes(answer.status) && answer.headers.get('location') && redirects > 0 && method === 'GET') {
    return request(new URL(answer.headers.get('location'), url).href, { headers: {}, timeout, maxBytes, redirects: redirects - 1 });
  }
  return {
    status: answer.status, ok: answer.status >= 200 && answer.status < 300, headers: answer.headers, data, where,
    get text() { return data.toString('utf8'); },
    get json() { try { return JSON.parse(data.toString('utf8')); } catch { return null; } },
  };
}
