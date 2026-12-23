// Time calculator logic. Pure functions, no page access, covered by tests/duration.test.mjs.
// Lengths are whole milliseconds, so nothing is lost when many are added up. Times of day are seconds after midnight.
import { MONTH_LONG, WEEKDAY_LONG, pad2, wallToEpoch, zonedParts, clockTime, parseDate } from "./time.js";
import { parseClock } from "./hours.js";

const SEC = 1000, MIN = 60 * SEC, HOUR = 60 * MIN, DAY = 24 * HOUR;
const MINUS = "\u2212";

/* ---------- Reading what people type ---------- */

/** A number in one box: 45, 1.5 or 1,5. An empty box is 0, anything else null. */
export function parseNumber(text) {
  const s = String(text ?? "").trim().replace(",", ".");
  if (!s) return 0;
  return /^(\d{1,7}(\.\d{0,4})?|\.\d{1,4})$/.test(s) ? Number(s) : null;
}

/** The length of one row of boxes, always positive. Null when a box holds something other than a number. */
export function rowLength({ h, m, s }) {
  const parts = [h, m, s].map(parseNumber);
  return parts.includes(null) ? null : Math.round(parts[0] * HOUR + parts[1] * MIN + parts[2] * SEC);
}

const UNIT = "(\\d+(?:[.,]\\d+)?)\\s*";
const WORDS = new RegExp(`^(?:${UNIT}(?:h|hr|hrs|hour|hours))?\\s*(?:${UNIT}(?:m|min|mins|minute|minutes))?\\s*(?:${UNIT}(?:s|sec|secs|second|seconds))?$`);
/** One length as text: 1:45, 1:45:30, 1h 45m, 1h45, 1 hour and 45 minutes, 90 min or 1.75 (hours). Gives the text for the three boxes, or null. */
function readLength(text, short) {
  const s = text.toLowerCase().replace(/\band\b/g, " ").trim();
  let m;
  if ((m = s.match(/^(\d{1,7}):([0-5]?\d):([0-5]?\d(?:[.,]\d{1,3})?)$/))) return { h: m[1], m: m[2], s: m[3] };
  if ((m = s.match(/^(\d{1,7}):([0-5]?\d(?:[.,]\d{1,3})?)$/))) return short ? { h: "", m: m[1], s: m[2] } : /[.,]/.test(m[2]) ? null : { h: m[1], m: m[2], s: "" };
  if (/^\d{1,7}([.,]\d{1,4})?$/.test(s)) return { h: s, m: "", s: "" };
  if ((m = s.match(/^(\d{1,7})\s*h\s*([0-5]?\d)$/))) return { h: m[1], m: m[2], s: "" };
  if (s && (m = s.match(WORDS))) return { h: m[1] || "", m: m[2] || "", s: m[3] || "" };
  return null;
}

/**
 * A pasted list, from a spreadsheet column or a line such as "1:45 + 2:30 - 0:15". Gives rows, or null when a part makes no sense.
 * Two numbers are hours and minutes. When others in the list have three, as in video lengths (1:02:33, 12:34), they are minutes and seconds.
 * Lines without a number, such as a column's title, are skipped.
 */
export function parseList(text) {
  const clean = String(text).replace(/[\u2212\u2013\u2014]/g, "-").replace(/\u00a0/g, " ").trim();
  const short = /\d:\d+:\d/.test(clean);
  const rows = [];
  for (const line of clean.split(/[\n\r\t;]+|,\s+|,(?=\d+:)/)) {
    if (!/\d/.test(line)) continue;
    for (const [, sign, part] of line.matchAll(/([+-]?)([^+-]+)/g)) {
      if (!part.trim()) continue;
      const row = readLength(part, short);
      if (!row) return null;
      rows.push({ sign: sign === "-" ? -1 : 1, ...row });
    }
  }
  return rows.length ? rows : null;
}

/** A time of day in seconds: everything parseClock reads, and 9:15:30 with seconds. */
export function parseTime(text, options = {}) {
  const m = String(text).trim().match(/^(\d{1,2}:[0-5]\d):([0-5]\d)(.*)$/);
  const after = options.after === null || options.after === undefined ? null : Math.floor(options.after / 60);
  const minutes = parseClock(m ? m[1] + m[3] : text, { ...options, after });
  return minutes === null ? null : minutes * 60 + (m ? Number(m[2]) : 0);
}

/* ---------- Adding up ---------- */

/** The total of all rows. `count` is how many hold a time, `taken` how many of those are taken away, `wrong` which ones cannot be read. Those are left out. */
export function addUp(rows) {
  let total = 0, count = 0, taken = 0;
  const wrong = [];
  rows.forEach((row, i) => {
    const length = rowLength(row);
    if (length === null) wrong.push(i);
    else if (length || [row.h, row.m, row.s].some((v) => String(v ?? "").trim())) {
      total += row.sign * length;
      count += 1;
      if (row.sign < 0) taken += 1;
    }
  });
  const step = total % SEC ? 10 : SEC; // an average is given to the second, or to a hundredth when the times have fractions
  return { total, count, taken, wrong, average: count > 1 && !taken ? Math.round(total / count / step) * step : null };
}

/**
 * From one time of day to another, both in seconds. An end before the start is the next day.
 * With dates it is the time that really passes in `zone`. `jump` is how far the clocks move in between, in minutes: 60 when they go forward.
 */
export function between({ start, end, brk = 0, startDate = "", endDate = "", zone = "UTC" }) {
  let length, jump = 0;
  const dated = Boolean(startDate && endDate);
  if (dated) {
    const at = (date, sec) => wallToEpoch(date, Math.floor(sec / 60), zone) + (sec % 60) * SEC;
    const flat = (date, sec) => { const p = parseDate(date); return Date.UTC(p.year, p.month - 1, p.day, 0, 0, sec); };
    length = at(endDate, end) - at(startDate, start);
    jump = Math.round((flat(endDate, end) - flat(startDate, start) - length) / MIN);
    if (length < 0) return { length: 0, jump: 0, error: "The end is before the start. Check the dates." };
  } else length = (end * SEC - start * SEC + DAY) % DAY;
  if (brk * MIN > length) return { length: 0, jump: 0, error: "The break is longer than the time in between." };
  return { length: length - brk * MIN, jump, nextDay: !dated && end < start, error: "" };
}

/** Today, Tomorrow, Yesterday, In 3 days or 3 days ago, from one date to another. */
export function dayWord(from, to) {
  const at = (s) => { const p = parseDate(s); return Date.UTC(p.year, p.month - 1, p.day); };
  const days = Math.round((at(to) - at(from)) / DAY);
  if (!days) return "Today";
  if (Math.abs(days) === 1) return days > 0 ? "Tomorrow" : "Yesterday";
  return days > 0 ? `In ${days} days` : `${-days} days ago`;
}

/** What the clock and the calendar show at a moment. The day word counts from `now`. */
export function momentView(at, now, zone, format) {
  const p = zonedParts(at, zone);
  return {
    clock: clockTime(p.hour, p.minute, format),
    date: `${WEEKDAY_LONG[p.weekday]}, ${MONTH_LONG[p.month - 1]} ${p.day}, ${p.year}`,
    day: dayWord(zonedParts(now, zone).dateStr, p.dateStr),
    weekday: WEEKDAY_LONG[p.weekday], dateStr: p.dateStr
  };
}

/* ---------- Showing it ---------- */
const split = (ms) => { const a = Math.abs(ms); return { h: Math.floor(a / HOUR), m: Math.floor(a / MIN) % 60, s: (a % MIN) / SEC }; };
const grouped = (n, digits) => (Math.round(n * 10 ** digits) / 10 ** digits).toLocaleString("en-US", { maximumFractionDigits: digits });
const signed = (ms, text) => (ms < 0 && /[1-9]/.test(text) ? MINUS + text : text); // never "minus 0.00"
const secondsText = (s) => { const [whole, rest] = String(s).split("."); return pad2(whole) + (rest ? `.${rest}` : ""); };

/** 5h 05m, or 5h 05m 30s when there are seconds. */
export function lengthText(ms) {
  const { h, m, s } = split(ms);
  return signed(ms, `${grouped(h, 0)}h ${pad2(m)}m${s ? ` ${secondsText(s)}s` : ""}`);
}
/** 1 day 2h 15m, for a day or more. */
export function daysText(ms) {
  const days = Math.floor(Math.abs(ms) / DAY), rest = Math.abs(ms) % DAY;
  return signed(ms, `${grouped(days, 0)} day${days === 1 ? "" : "s"}${rest ? ` ${lengthText(rest)}` : ""}`);
}
/** 5 hours 5 minutes 30 seconds, for sentences and screen readers. */
export function lengthWords(ms) {
  const { h, m, s } = split(ms);
  const part = (n, word) => n && `${grouped(n, 3)} ${word}${n === 1 ? "" : "s"}`;
  return (ms < 0 ? "minus " : "") + ([part(h, "hour"), part(m, "minute"), part(s, "second")].filter(Boolean).join(" ") || "0 minutes");
}
/** The same length in one unit, ready to show: { hours: "5.08", minutes: "305", seconds: "18,300" } */
export function inUnits(ms) {
  const a = Math.abs(ms);
  const hours = (Math.round((a / HOUR) * 100 + 1e-9) / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return { hours: signed(ms, hours), minutes: signed(ms, grouped(a / MIN, 2)), seconds: signed(ms, grouped(a / SEC, 3)) };
}
