// Time zone maths. Pure functions, no page access, covered by tests/time.test.mjs.
export const MONTH_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const MONTH_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const WEEKDAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const WEEKDAY_LONG = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const formatters = new Map();
function partsFormatter(timeZone) {
  let f = formatters.get(timeZone);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", {
      timeZone, hourCycle: "h23", weekday: "short", year: "numeric", month: "2-digit",
      day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit"
    });
    formatters.set(timeZone, f);
  }
  return f;
}

export const pad2 = (n) => String(n).padStart(2, "0");
export const dateStr = (y, m, d) => `${y}-${pad2(m)}-${pad2(d)}`;

/** Part of the day, used for colors everywhere. The small script in eleventy.config.js uses the same hours. */
export const hourKind = (hr) => (hr < 6 || hr >= 22 ? "night" : hr < 9 ? "dawn" : hr < 18 ? "day" : "evening");

export function isValidZone(zone) {
  if (!zone || typeof zone !== "string") return false;
  try { partsFormatter(zone); return true; } catch { return false; }
}

/** True when two names mean the same zone. Some browsers still say Asia/Calcutta for Asia/Kolkata. */
export const sameZone = (a, b) => a === b || partsFormatter(a).resolvedOptions().timeZone === partsFormatter(b).resolvedOptions().timeZone;

const NEW_SPELLING = { Calcutta: "Kolkata", Katmandu: "Kathmandu", Saigon: "Ho Chi Minh City", "Ho Chi Minh": "Ho Chi Minh City", Rangoon: "Yangon", Kiev: "Kyiv", Dacca: "Dhaka", Macao: "Macau", Godthab: "Nuuk" };
/** The city in a zone's name: America/New_York becomes New York. */
export function zoneName(zone) {
  const name = zone.split("/").pop().replace(/_/g, " ");
  return NEW_SPELLING[name] || name;
}

export function parseDate(str) {
  const [year, month, day] = String(str).split("-").map(Number);
  return { year, month, day };
}

export function isRealDate(str) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(str || "")) return false;
  const { year, month, day } = parseDate(str);
  const d = new Date(Date.UTC(year, month - 1, day));
  return dateStr(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()) === str;
}

export function shiftDate(str, days) {
  const { year, month, day } = parseDate(str);
  const d = new Date(Date.UTC(year, month - 1, day + days));
  return dateStr(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
}

/** The wall-clock date and time of an instant in a time zone. */
export function zonedParts(epochMs, timeZone) {
  const p = {};
  for (const { type, value } of partsFormatter(timeZone).formatToParts(new Date(epochMs))) p[type] = value;
  const year = Number(p.year), month = Number(p.month), day = Number(p.day);
  return {
    year, month, day,
    hour: Number(p.hour) % 24, minute: Number(p.minute), second: Number(p.second),
    weekday: Math.max(0, WEEKDAY_SHORT.indexOf(p.weekday)),
    dateStr: dateStr(year, month, day)
  };
}

/** The instant when a clock in a zone shows this date and these minutes after midnight. */
export function wallToEpoch(date, minutes, timeZone) {
  const { year, month, day } = parseDate(date);
  const target = Date.UTC(year, month - 1, day, 0, minutes);
  let guess = target;
  for (let i = 0; i < 4; i += 1) {
    const z = zonedParts(guess, timeZone);
    const diff = target - Date.UTC(z.year, z.month - 1, z.day, z.hour, z.minute);
    if (diff === 0) break;
    guess += diff;
  }
  return guess;
}

/** The instant when a half-hour slot (0 to 48, or past midnight) starts on a date in the home zone. */
export const slotToEpoch = (date, slot, homeZone) => wallToEpoch(date, slot * 30, homeZone);

export function offsetMinutes(epochMs, timeZone) {
  const z = zonedParts(epochMs, timeZone);
  const wall = Date.UTC(z.year, z.month - 1, z.day, z.hour, z.minute);
  return Math.round((wall - Math.floor(epochMs / 60000) * 60000) / 60000);
}

export function utcLabel(min) {
  const abs = Math.abs(min);
  const m = abs % 60;
  return `UTC${min < 0 ? "-" : "+"}${Math.floor(abs / 60)}${m ? `:${pad2(m)}` : ""}`;
}

export function relativeLabel(min) {
  if (min === 0) return "0h";
  const abs = Math.abs(min);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  const sign = min > 0 ? "+" : "-";
  if (m === 0) return `${sign}${h}h`;
  return m === 30 ? `${sign}${h}.5h` : `${sign}${h}:${pad2(m)}h`;
}

export function clockTime(hour, minute, format, second) {
  const sec = second === undefined ? "" : `:${pad2(second)}`;
  if (format === 24) return `${pad2(hour)}:${pad2(minute)}${sec}`;
  return `${hour % 12 || 12}:${pad2(minute)}${sec} ${hour >= 12 ? "pm" : "am"}`;
}

export const shortDate = (p) => `${WEEKDAY_SHORT[p.weekday]}, ${MONTH_SHORT[p.month - 1]} ${p.day}`;

export function longDate(str) {
  const { year, month, day } = parseDate(str);
  return `${MONTH_SHORT[month - 1]} ${day}, ${year}`;
}

/** 90 becomes "1 hour 30 minutes". */
export function durationText(minutes) {
  const abs = Math.abs(minutes), h = Math.floor(abs / 60), m = abs % 60;
  const part = (n, word) => n && `${n} ${word}${n === 1 ? "" : "s"}`;
  return [part(h, "hour"), part(m, "minute")].filter(Boolean).join(" ") || "0 hours";
}

export function slotDuration(slots) {
  const h = Math.floor(slots / 2);
  const half = slots % 2;
  return h === 0 ? "30m" : half ? `${h}h 30m` : `${h}h`;
}

/** 00:00.00, growing an hours part when needed. */
export function centiseconds(ms) {
  const cs = Math.floor(Math.max(0, ms) / 10);
  const sec = Math.floor(cs / 100);
  const min = Math.floor(sec / 60);
  const hr = Math.floor(min / 60);
  return `${hr ? `${pad2(hr)}:` : ""}${pad2(min % 60)}:${pad2(sec % 60)}.${pad2(cs % 100)}`;
}

export function countdownLabel(ms) {
  const sec = Math.ceil(Math.max(0, ms) / 1000);
  return `${pad2(Math.floor(sec / 3600))}:${pad2(Math.floor(sec / 60) % 60)}:${pad2(sec % 60)}`;
}
