#!/usr/bin/env node
// Saves this folder as one zip file in BACKUP_FOLDER and keeps the newest four. No AI.
// Never inside: .env, any key, node_modules/ and content/from-chrome/.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ROOT, at, holdsSecret, main, noteRun, now, say, stopped } from './lib/base.mjs';
import { alert } from './lib/alerts.mjs';
import { config } from './lib/config.mjs';
import { namesInZip, writeZip } from './lib/zip.mjs';

const KEEP = 4;
const never = (name) => /(^|\/)\.env($|\.)(?!example$)/i.test(name) || /(^|\/)(node_modules|\.git)(\/|$)/i.test(name) || /^content\/from-chrome(\/|$)/i.test(name)
  || /^(pending\.json|jobs\/run\.lock|reports\/\..*\.lock.*)$/i.test(name) || /\.tmp-\d+-/.test(name) || /\.(pem|p12|key)$/i.test(name);

await main(async () => {
  if (stopped()) { say('STOP.txt is there. No backup was made.'); return 0; }
  let half = '';
  try {
    const c = config(); const wanted = c.get('BACKUP_FOLDER').replace(/^~(?=$|[\\/])/, os.homedir());
    if (!wanted || !path.isAbsolute(wanted)) throw new Error('BACKUP_FOLDER in config.md must be a full path, such as /media/backup or D:\\backup');
    if (!fs.existsSync(wanted)) throw new Error('the backup folder is not there. Is the drive connected?');
    const folder = fs.realpathSync(wanted);
    if ((folder + path.sep).startsWith(ROOT + path.sep)) throw new Error('BACKUP_FOLDER must be outside this folder');

    const files = []; const left = [];
    const walk = (dir) => {
      for (const d of fs.readdirSync(at(dir), { withFileTypes: true })) {
        const name = dir ? `${dir}/${d.name}` : d.name;
        if (never(name) || d.isSymbolicLink()) continue;
        if (d.isDirectory()) { walk(name); continue; }
        if (!d.isFile()) continue;
        const stat = fs.statSync(at(name));
        // A key that somebody pasted into another file must not travel with the backup.
        if (stat.size < 20_000_000 && holdsSecret(fs.readFileSync(at(name), 'latin1'))) { left.push(name); continue; }
        files.push({ name, path: at(name), changed: stat.mtime });
      }
    };
    walk('');
    const start = `backup-${c.get('BRAND_CODE')}-${c.get('COUNTRY_CODE')}-`;
    const target = path.join(folder, `${start}${new Date(now()).toISOString().slice(0, 19).replace(/:/g, '')}.zip`);
    half = `${target}.part`;
    fs.rmSync(half, { force: true });
    writeZip(half, files);

    const names = namesInZip(half);
    const bad = names.filter(never);
    if (bad.length) throw new Error(`the finished zip had ${bad[0]} in it, so it was deleted`);
    if (names.length !== files.length) throw new Error('the finished zip is not complete');
    fs.renameSync(half, target);
    const old = fs.readdirSync(folder).filter((n) => n.startsWith(start) && /-\d{4}-\d{2}-\d{2}T\d{6}\.zip$/.test(n)).sort().slice(0, -KEEP);
    for (const n of old) fs.unlinkSync(path.join(folder, n));
    say(`Backup made: ${path.basename(target)}, ${files.length} files. ${old.length} old one${old.length === 1 ? '' : 's'} deleted.`);
    noteRun('backup', true, path.basename(target));
    if (left.length) await alert(`The backup left out ${left.join(', ')}, because a key from .env is written in it. Take the key out of that file, and make a new key if anyone else could read it`);
    return 0;
  } catch (e) {
    if (half) fs.rmSync(half, { force: true });
    noteRun('backup', false, e.message);
    await alert(`The backup did not work: ${e.message}`);
    return 1;
  }
});
