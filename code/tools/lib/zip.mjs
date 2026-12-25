// Writes and reads zip files with nothing but Node.js. Big archives (over 4 GB) work too.
import fs from 'node:fs';
import zlib from 'node:zlib';

const MAX = 0xffffffff;
const stamp = (d) => { const y = Math.max(1980, d.getFullYear()); return [(d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), ((y - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()]; };

/** files: [{ name, path, changed }]. Names use forward slashes. */
export function writeZip(target, files) {
  const fd = fs.openSync(target, 'wx', 0o600); let at = 0; const list = [];
  const put = (b) => { let n = 0; while (n < b.length) n += fs.writeSync(fd, b, n); at += b.length; };
  try {
    for (const f of files) {
      const data = f.data ?? fs.readFileSync(f.path); const name = Buffer.from(f.name, 'utf8');
      const small = /\.(jpe?g|png|gif|webp|mp4|mov|mp3|m4a|zip)$/i.test(f.name) ? data : zlib.deflateRawSync(data);
      const packed = small.length < data.length; const body = packed ? small : data;
      if (data.length > MAX) throw new Error(`${f.name} is over 4 GB`);
      const [time, date] = stamp(f.changed ?? new Date());
      const e = { name, method: packed ? 8 : 0, time, date, crc: zlib.crc32(data), size: body.length, full: data.length, at };
      const h = Buffer.alloc(30); h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x0800, 6); h.writeUInt16LE(e.method, 8); h.writeUInt16LE(time, 10); h.writeUInt16LE(date, 12);
      h.writeUInt32LE(e.crc, 14); h.writeUInt32LE(e.size, 18); h.writeUInt32LE(e.full, 22); h.writeUInt16LE(name.length, 26);
      put(h); put(name); put(body); list.push(e);
    }
    const from = at;
    for (const e of list) {
      const far = e.at >= MAX; const extra = Buffer.alloc(far ? 12 : 0);
      if (far) { extra.writeUInt16LE(1, 0); extra.writeUInt16LE(8, 2); extra.writeBigUInt64LE(BigInt(e.at), 4); }
      const h = Buffer.alloc(46); h.writeUInt32LE(0x02014b50, 0); h.writeUInt16LE(45, 4); h.writeUInt16LE(far ? 45 : 20, 6); h.writeUInt16LE(0x0800, 8); h.writeUInt16LE(e.method, 10); h.writeUInt16LE(e.time, 12); h.writeUInt16LE(e.date, 14);
      h.writeUInt32LE(e.crc, 16); h.writeUInt32LE(e.size, 20); h.writeUInt32LE(e.full, 24); h.writeUInt16LE(e.name.length, 28); h.writeUInt16LE(extra.length, 30); h.writeUInt32LE(far ? MAX : e.at, 42);
      put(h); put(e.name); put(extra);
    }
    const length = at - from;
    if (from >= MAX || list.length >= 0xffff) {
      const b = Buffer.alloc(76); const start = at;
      b.writeUInt32LE(0x06064b50, 0); b.writeBigUInt64LE(44n, 4); b.writeUInt16LE(45, 12); b.writeUInt16LE(45, 14); b.writeBigUInt64LE(BigInt(list.length), 24); b.writeBigUInt64LE(BigInt(list.length), 32); b.writeBigUInt64LE(BigInt(length), 40); b.writeBigUInt64LE(BigInt(from), 48);
      b.writeUInt32LE(0x07064b50, 56); b.writeBigUInt64LE(BigInt(start), 64); b.writeUInt32LE(1, 72); put(b);
    }
    const end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(Math.min(list.length, 0xffff), 8); end.writeUInt16LE(Math.min(list.length, 0xffff), 10); end.writeUInt32LE(length, 12); end.writeUInt32LE(Math.min(from, MAX), 16); put(end);
    fs.fsyncSync(fd);
  } finally { fs.closeSync(fd); }
}

/** The names inside a finished zip, read from the file itself. */
export function namesInZip(file) {
  const fd = fs.openSync(file, 'r');
  try {
    const size = fs.fstatSync(fd).size; const read = (pos, n) => { const b = Buffer.alloc(n); if (fs.readSync(fd, b, 0, n, pos) !== n) throw new Error('The zip file is cut off'); return b; };
    const end = read(size - 22, 22);
    if (end.readUInt32LE(0) !== 0x06054b50) throw new Error('The zip file is damaged');
    let count = end.readUInt16LE(10); let length = end.readUInt32LE(12); let from = end.readUInt32LE(16);
    if (count === 0xffff || from === MAX) { const b = read(size - 98, 56); count = Number(b.readBigUInt64LE(32)); length = Number(b.readBigUInt64LE(40)); from = Number(b.readBigUInt64LE(48)); }
    const b = read(from, length); const names = [];
    for (let i = 0; i < length;) { if (b.readUInt32LE(i) !== 0x02014b50) throw new Error('The zip file is damaged'); const n = b.readUInt16LE(i + 28); names.push(b.toString('utf8', i + 46, i + 46 + n)); i += 46 + n + b.readUInt16LE(i + 30) + b.readUInt16LE(i + 32); }
    if (names.length !== count) throw new Error('The zip file is damaged');
    return names;
  } finally { fs.closeSync(fd); }
}
