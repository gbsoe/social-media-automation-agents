#!/usr/bin/env node
// Makes a picture or video ready for all platforms, with FFmpeg. It writes only inside content/.
//   node tools/finish_media.mjs content/2027-03-01/raw.mp4 --out content/2027-03-01/video.mp4 [--voice voice.mp3] [--music music.mp3]
//   node tools/finish_media.mjs content/2027-03-01/raw.png --out content/2027-03-01/photo.jpg [--shape 4:5 | 1:1]
// Video: even loudness, and the index at the start, as Instagram and Threads want it. Picture: 1080 wide, JPEG.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { at, main, say, stopped } from './lib/base.mjs';
import { mp4Layout, videoInfo } from './lib/media.mjs';
import { readContent } from './lib/post.mjs';

await main(() => {
  if (stopped()) { say('STOP.txt is there. Nothing was made.'); return 0; }
  const { values: o, positionals: [source, ...more] } = parseArgs({ allowPositionals: true, options: { out: { type: 'string' }, voice: { type: 'string' }, music: { type: 'string' }, shape: { type: 'string', default: '4:5' } } });
  if (!source || more.length) throw new Error('Use: node tools/finish_media.mjs content/.../raw.mp4 --out content/.../video.mp4');
  const input = readContent(source); const out = o.out ?? source; const target = path.resolve(at(), out);
  if (!target.startsWith(at('content') + path.sep)) throw new Error('--out must be inside content/');
  if (/^content[\\/]products[\\/]/.test(path.relative(at(), target))) throw new Error('The brand\'s own photos stay as they are. Choose another place for --out');
  fs.mkdirSync(path.dirname(target), { recursive: true });
  if (!(fs.realpathSync(path.dirname(target)) + path.sep).startsWith(fs.realpathSync(at('content')) + path.sep)) throw new Error('--out must be inside content/');
  const video = /\.(mp4|mov)$/i.test(source); const temp = path.join(path.dirname(target), `.making-${process.pid}${video ? '.mp4' : '.jpg'}`);
  if (video ? !/\.mp4$/i.test(out) : !/\.jpe?g$/i.test(out)) throw new Error(video ? '--out must end with .mp4' : '--out must end with .jpg');
  let args;
  if (video) {
    const v = videoInfo(input.path);
    if (!v) throw new Error('This video cannot be played');
    const files = ['-i', input.path]; const parts = []; const mix = []; let n = 1;
    if (v.audio) { parts.push('[0:a]volume=-6dB[clip]'); mix.push('[clip]'); }
    for (const [name, change] of [['voice', 'anull'], ['music', 'volume=-18dB']]) if (o[name]) { files.push('-i', readContent(o[name]).path); parts.push(`[${n}:a]${change}[${name}]`); mix.push(`[${name}]`); n++; }
    // The clip's own sound gets lower only when there is something to mix it with.
    if (mix.length === 1 && v.audio) parts[0] = '[0:a]anull[clip]';
    const sound = mix.length ? ['-filter_complex', `${parts.join(';')};${mix.join('')}amix=inputs=${mix.length}:duration=longest:normalize=0,apad,loudnorm=I=-14:TP=-1.5:LRA=11[a]`, '-map', '0:v:0', '-map', '[a]', '-c:a', 'aac', '-ar', '48000', '-b:a', '128k', '-t', String(v.seconds)] : ['-map', '0:v:0'];
    args = [...files, ...sound, '-c:v', 'copy', '-movflags', '+faststart', '-use_editlist', '0', '-map_metadata', '-1'];
  } else {
    const height = { '4:5': 1350, '1:1': 1080 }[o.shape];
    if (!height) throw new Error('--shape must be 4:5 or 1:1');
    args = ['-i', input.path, '-vf', `scale=1080:${height}:force_original_aspect_ratio=increase,crop=1080:${height}`, '-frames:v', '1', '-q:v', '2', '-map_metadata', '-1'];
  }
  try {
    const run = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-nostdin', '-protocol_whitelist', 'file', '-y', ...args, temp], { encoding: 'utf8', timeout: 20 * 60_000, windowsHide: true });
    if (run.error?.code === 'ENOENT') throw new Error('ffmpeg was not found. Install FFmpeg first (guide-install.md)');
    if (run.status !== 0) throw new Error(`FFmpeg could not do it: ${run.stderr.trim().split('\n').at(-1)}`);
    if (video) { const l = mp4Layout(fs.readFileSync(temp)); if (!l.indexFirst || l.editList) throw new Error('The finished video still has an edit list. Render it again as H.264 with AAC sound'); }
    fs.renameSync(temp, target);
  } finally { fs.rmSync(temp, { force: true }); }
  say(`Saved ${path.relative(at(), target).split(path.sep).join('/')}`);
  return 0;
});
