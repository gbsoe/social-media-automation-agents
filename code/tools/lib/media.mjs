// Looks inside pictures and videos, so that a file that a platform would refuse is found before approval.
import { spawnSync } from 'node:child_process';

/** Type and size of a picture, read from the file itself and not from its name. */
export function pictureInfo(b) {
  if (b.length > 24 && b.readUInt32BE(0) === 0x89504e47) return { type: 'png', width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
  if (b.length > 10 && b.toString('latin1', 0, 4) === 'GIF8') return { type: 'gif', width: b.readUInt16LE(6), height: b.readUInt16LE(8) };
  if (b.length > 16 && b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') return { type: 'webp', width: 0, height: 0 };
  if (b.length > 4 && b.readUInt16BE(0) === 0xffd8) {
    let i = 2;
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) { i++; continue; }
      const kind = b[i + 1];
      if (kind === 0xff) { i++; continue; }
      if (kind >= 0xc0 && kind <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(kind)) return { type: 'jpeg', height: b.readUInt16BE(i + 5), width: b.readUInt16BE(i + 7) };
      if (kind === 0x01 || (kind >= 0xd0 && kind <= 0xd9)) { i += 2; continue; }
      i += 2 + b.readUInt16BE(i + 2);
    }
  }
  return null;
}

function* boxes(b, start = 0, end = b.length) {
  while (start + 8 <= end) {
    let size = b.readUInt32BE(start); let head = 8;
    if (size === 1 && start + 16 <= end) { size = Number(b.readBigUInt64BE(start + 8)); head = 16; } else if (size === 0) size = end - start;
    if (size < head) return;
    yield { type: b.toString('latin1', start + 4, start + 8), from: start + head, to: Math.min(start + size, end) };
    start += size;
  }
}

/** Is the index of an MP4 at the start, and does it have an edit list? Instagram and Threads refuse some of those. */
export function mp4Layout(b) {
  const top = [...boxes(b)];
  const moov = top.findIndex((x) => x.type === 'moov'); const mdat = top.findIndex((x) => x.type === 'mdat');
  let editList = false;
  if (moov >= 0) for (const trak of boxes(b, top[moov].from, top[moov].to)) if (trak.type === 'trak') for (const x of boxes(b, trak.from, trak.to)) if (x.type === 'edts') editList = true;
  return { isMp4: b.length > 12 && b.toString('latin1', 4, 8) === 'ftyp', indexFirst: moov >= 0 && (mdat < 0 || moov < mdat), editList };
}

/** Length, size, frames per second and codecs of a video. Needs ffprobe, which comes with FFmpeg. */
export function videoInfo(file) {
  const run = spawnSync('ffprobe', ['-v', 'error', '-protocol_whitelist', 'file', '-print_format', 'json', '-show_streams', '-show_format', file], { encoding: 'utf8', timeout: 30_000, maxBuffer: 5_000_000, windowsHide: true });
  if (run.error?.code === 'ENOENT') throw new Error('ffprobe was not found. Install FFmpeg first (guide-install.md)');
  let info;
  try { info = JSON.parse(run.stdout); } catch { return null; }
  const v = info.streams?.find((s) => s.codec_type === 'video' && !s.disposition?.attached_pic);
  if (run.status !== 0 || !v) return null;
  const a = info.streams.find((s) => s.codec_type === 'audio');
  const [up, down] = String(v.avg_frame_rate ?? '0/1').split('/').map(Number);
  const turned = Math.abs(Number(v.side_data_list?.find((s) => s.rotation !== undefined)?.rotation ?? 0)) % 180 === 90;
  return {
    seconds: Number(info.format?.duration ?? v.duration ?? 0), fps: down ? up / down : 0,
    width: turned ? v.height : v.width, height: turned ? v.width : v.height, codec: v.codec_name, audio: a?.codec_name ?? '',
  };
}
