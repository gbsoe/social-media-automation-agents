#!/usr/bin/env node
// Makes one short AI scene from a text, for AI_VIDEO_VIA: api or seedance. Never for products.
//   node tools/ai_clip.mjs --text-file content/2027-03-01/clip.md --out content/2027-03-01/clip.mp4 [--shape 9:16 | 16:9] [--seconds 5]
import fs from 'node:fs';
import { main, needEnv, say, sleep, stopped } from './lib/base.mjs';
import { gemini, geminiKey, readOptions, save } from './lib/ai.mjs';
import { config } from './lib/config.mjs';
import { request } from './lib/http.mjs';
import { mp4Layout, videoInfo } from './lib/media.mjs';
import { correct, reserve } from './lib/spend.mjs';

// Prices for 720p, read on 25 December 2026. Look at the price pages again before you rely on them.
const GEMINI = { model: 'gemini-omni-1.2-flash', usd: 0.07 };                    // https://ai.google.dev/gemini-api/docs/pricing
const SEEDANCE = { model: 'dreamina-seedance-2-0-260128', usd: 0.16 };           // https://docs.byteplus.com/docs/en/modelark/model-pricing.md

await main(async () => {
  if (stopped()) { say('STOP.txt is there. No clip was made.'); return 0; }
  const via = config().get('AI_VIDEO_VIA');
  if (via === 'flow') { say('AI_VIDEO_VIA is flow, so the clips are made in Chrome. Type in the chat: make the clips'); return 1; }
  if (!['api', 'seedance'].includes(via)) throw new Error('AI_VIDEO_VIA in config.md is not api or seedance, so no clip is made');
  const o = readOptions({ shape: { type: 'string', default: '9:16' }, seconds: { type: 'string', default: '5' } });
  if (!/\.mp4$/i.test(o.out)) throw new Error('--out must end with .mp4');
  if (!['9:16', '16:9'].includes(o.shape)) throw new Error('--shape must be 9:16 or 16:9');
  const seconds = Number(o.seconds);
  if (!Number.isInteger(seconds) || seconds < 4 || seconds > 10) throw new Error('--seconds must be 4 to 10');

  const price = via === 'api' ? GEMINI.usd : SEEDANCE.usd;
  const set = price * seconds; const what = `AI clip ${o.out} (${via})`;
  if (via === 'api') needEnv('GEMINI_API_KEY'); else needEnv('SEEDANCE_API_KEY');
  reserve(what, set);

  let data;
  if (via === 'api') {
    const part = await gemini({ model: GEMINI.model, input: `${o.text}\n\nOne scene. No products, no brands, no readable text, no real people.`, response_format: { type: 'video', aspect_ratio: o.shape, resolution: '720p', duration: `${seconds}s`, delivery: 'uri' } }, 'video');
    if (part.data) data = Buffer.from(part.data, 'base64'); else {
      const id = /\/files\/([\w-]+)/.exec(part.uri ?? '')?.[1];
      if (!id) throw new Error('Google gave no address for the clip');
      const file = `https://generativelanguage.googleapis.com/v1beta/files/${id}`;
      for (let i = 0; ; i++) {
        const state = (await request(file, { headers: geminiKey() })).json?.state;
        if (state === 'ACTIVE') break;
        if (state === 'FAILED' || i > 120) throw new Error('Google could not finish the clip');
        await sleep(5000);
      }
      const a = await request(`${file}:download?alt=media`, { headers: geminiKey(), redirects: 3, maxBytes: 300_000_000, timeout: 600_000 });
      if (!a.ok) throw new Error(`The clip could not be downloaded (${a.status})`);
      data = a.data;
    }
  } else {
    const api = 'https://ark.ap-southeast.bytepluses.com/api/v3/contents/generations/tasks'; const headers = { authorization: `Bearer ${needEnv('SEEDANCE_API_KEY')}` };
    const begun = await request(api, { method: 'POST', headers, json: { model: SEEDANCE.model, content: [{ type: 'text', text: o.text }], ratio: o.shape, duration: seconds, resolution: '720p', watermark: false, generate_audio: true } });
    if (!begun.ok || !/^[\w-]+$/.test(begun.json?.id ?? '')) throw new Error(`Seedance refused it (${begun.status}): ${String(begun.json?.error?.message ?? '').slice(0, 300)}`);
    let task;
    for (let i = 0; ; i++) {
      task = (await request(`${api}/${begun.json.id}`, { headers })).json;
      if (task?.status === 'succeeded') break;
      if (['failed', 'cancelled', 'expired'].includes(task?.status) || i > 120) throw new Error(`Seedance could not make the clip: ${String(task?.error?.message ?? task?.status).slice(0, 300)}`);
      await sleep(10_000);
    }
    const a = await request(task.content?.video_url ?? '', { redirects: 3, maxBytes: 300_000_000, timeout: 600_000 });
    if (!a.ok) throw new Error(`The clip could not be downloaded (${a.status})`);
    data = a.data;
  }
  if (!mp4Layout(data).isMp4) throw new Error('The answer was not an MP4 video');
  const name = save(o.target, data); const v = videoInfo(o.target);
  if (!v) { fs.unlinkSync(o.target); throw new Error('The clip cannot be played'); }
  correct(what, set, price * Math.ceil(v.seconds));
  say(`Saved ${name}: ${v.seconds.toFixed(1)} seconds, ${v.width} x ${v.height}. Look at it before you use it: no products, no brands, no real people. Set is_ai_generated to true.`);
  return 0;
});
