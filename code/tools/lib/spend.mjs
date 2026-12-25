// Keeps the cost of AI pictures, voices and music under AI_MONTHLY_LIMIT_USD. The cost is written down before each call.
import fs from 'node:fs';
import { at, isoNow, safeAppend, withLock } from './base.mjs';
import { config } from './config.mjs';

const file = () => at('reports', 'ai-spend.tsv');

export function spentThisMonth() {
  let text = ''; try { text = fs.readFileSync(file(), 'utf8'); } catch (e) { if (e.code !== 'ENOENT') throw e; }
  let sum = 0;
  for (const line of text.split('\n').slice(1)) {
    if (!line.trim()) continue;
    const [when, , usd] = line.split('\t'); const n = Number(usd);
    if (!Number.isFinite(n)) throw new Error('reports/ai-spend.tsv has a line without a cost. Repair it first, so that the monthly limit can be kept');
    if (when.slice(0, 7) === isoNow().slice(0, 7)) sum += n;
  }
  return sum;
}

function write(what, usd) {
  if (!fs.existsSync(file())) safeAppend(file(), 'when\twhat\tusd');
  safeAppend(file(), `${isoNow()}\t${what.replace(/[\t\r\n]+/g, ' ')}\t${usd.toFixed(4)}`);
}

/** Sets money aside before a call. Refuses when the month's limit would be passed. */
export function reserve(what, usd) {
  const limit = Number(config().get('AI_MONTHLY_LIMIT_USD'));
  if (!(limit > 0)) throw new Error('AI_MONTHLY_LIMIT_USD in config.md is not set, so nothing may be spent');
  return withLock('spend', () => {
    const spent = spentThisMonth();
    if (spent + usd > limit) throw new Error(`This would pass the monthly limit: USD ${spent.toFixed(2)} spent, this costs up to USD ${usd.toFixed(2)}, the limit is USD ${limit.toFixed(2)}`);
    write(what, usd);
  });
}
/** Corrects the amount after the call, when the real cost is known and lower. */
export const correct = (what, reserved, real) => { if (real < reserved) withLock('spend', () => write(`${what}, correction to the real cost`, real - reserved)); };
