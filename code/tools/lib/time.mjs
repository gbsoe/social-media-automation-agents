// Dates and times in the brand's country, whatever this computer's own clock zone is.

const formats = new Map();
function format(zone) {
  if (!formats.has(zone)) {
    formats.set(zone, new Intl.DateTimeFormat('en-US', {
      timeZone: zone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
    }));
  }
  return formats.get(zone);
}

export function zoneIsReal(zone) { try { format(zone); return Boolean(zone); } catch { return false; } }

/** Milliseconds to { date: '2027-03-01', time: '12:00' } in a time zone. */
export function local(ms, zone) {
  const p = Object.fromEntries(format(zone).formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}`, seconds: Number(p.second) };
}

/** A local date and time to milliseconds. NaN when that time does not exist, for example when clocks go forward. */
export function toMs(date, time, zone) {
  if (!dateIsReal(date) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return NaN;
  const wanted = Date.parse(`${date}T${time}:00Z`);
  // An hour that happens twice, when clocks go back, means its first time. So the earlier answer wins.
  const answers = [];
  for (const near of [wanted - 86_400_000, wanted + 86_400_000]) {
    const l = local(near, zone);
    const offset = Date.parse(`${l.date}T${l.time}:00Z`) - Math.floor(near / 60_000) * 60_000;
    const ms = wanted - offset;
    const back = local(ms, zone);
    if (back.date === date && back.time === time) answers.push(ms);
  }
  return answers.length ? Math.min(...answers) : NaN;
}

export function dateIsReal(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const d = new Date(`${date}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === date;
}

export const addDays = (date, n) => new Date(Date.parse(`${date}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
/** 0 is Monday, 6 is Sunday. */
export const weekday = (date) => (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7;
export const mondayOf = (date) => addDays(date, -weekday(date));
export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** Months are written like 2027-03. */
export const monthAfter = (month) => addDays(`${month}-28`, 4).slice(0, 7);
export const monthBefore = (month) => addDays(`${month}-01`, -1).slice(0, 7);
export const monthEnd = (month) => addDays(`${monthAfter(month)}-01`, -1);
/** The week of a Monday, as calendars show it (ISO 8601): 2027-W09 */
export function isoWeek(monday) { const thursday = addDays(monday, 3); return `${thursday.slice(0, 4)}-W${String(Math.floor((Date.parse(thursday) - Date.parse(`${thursday.slice(0, 4)}-01-01`)) / 604_800_000) + 1).padStart(2, '0')}`; }
