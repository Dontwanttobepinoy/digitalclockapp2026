// Work hours calculator logic. Pure functions, no page access, covered by tests/hours.test.mjs.
// Card: { v, start, name, rate, currency, rule, daily, weekly, times, weeks }
// weeks > 7 days > shifts > { in, out, brk }, in minutes. Times count from midnight, null is an empty box.
import { csvCell, CURRENCIES } from "./tracker-core.js";
import { pad2, isRealDate, parseDate, shiftDate, longDate, MONTH_SHORT, WEEKDAY_LONG } from "./time.js";

export const RULES = ["none", "us", "daily", "both", "california", "own"];
const DAY = 1440;
const MAX_WEEKS = 5, MAX_SHIFTS = 4;

/* ---------- Reading what people type ---------- */

/**
 * Reads 9, 930, 9:30, 9.30, 5p, 5:30 pm, 17:30, 1730, noon.
 * Without am or pm it takes the next one after `after`. With nothing to go by, a start is 5 am to 4:59 pm and an end is pm.
 */
export function parseClock(text, { h24 = false, after = null, end = false } = {}) {
  const s = String(text).toLowerCase().replace(/\s+/g, "");
  if (s === "noon") return 720;
  if (s === "midnight") return 0;
  const m = s.match(/^(\d{1,2})(?:[:.h]?([0-5]\d))?(?:([ap])(?:\.?m\.?)?)?$/);
  if (!m) return null;
  const hour = Number(m[1]), min = Number(m[2] || 0), half = m[3];
  if (hour > 24 || (hour === 24 && min)) return null;
  if (half) {
    if (hour > 12) return half === "p" && hour < 24 ? hour * 60 + min : null;
    return ((hour % 12) + (half === "p" ? 12 : 0)) * 60 + min;
  }
  if (h24 || hour > 12 || hour === 0) return (hour % 24) * 60 + min;
  const am = (hour % 12) * 60 + min, pm = am + 720;
  if (after !== null) {
    const wait = (t) => (t - after + DAY) % DAY || DAY;
    return wait(am) < wait(pm) ? am : pm;
  }
  return !end && am >= 300 ? am : pm;
}

/** Break length in minutes from 30, 0:30, 1h, 1h15, 45m or 0.5. Empty is no break. */
export function parseBreak(text) {
  const s = String(text).toLowerCase().replace(/\s+/g, "");
  if (!s) return 0;
  let m;
  if ((m = s.match(/^(\d{1,3})(?:m|mins?|minutes?)?$/))) return Number(m[1]);
  if ((m = s.match(/^(\d{1,2}):([0-5]\d)$/))) return Number(m[1]) * 60 + Number(m[2]);
  if ((m = s.match(/^(\d{1,2})(?:h|hrs?|hours?)(?:([0-5]?\d)(?:m|mins?)?)?$/))) return Number(m[1]) * 60 + Number(m[2] || 0);
  if ((m = s.match(/^(\d{0,2}\.\d{1,2})(?:h|hrs?|hours?)?$/))) return Math.round(Number(m[1]) * 60);
  return null;
}

/** Hours typed as 5, 5.5, 5:30 or 5h30, in minutes. */
export function parseHours(text) {
  const s = String(text).toLowerCase().replace(/\s+/g, "").replace(",", ".");
  let m;
  if ((m = s.match(/^(\d{0,4}(?:\.\d{1,4})?)(?:h|hrs?|hours?)?$/)) && m[1] && m[1] !== ".") return Math.round(Number(m[1]) * 60);
  if ((m = s.match(/^(\d{1,4})(?::|h|hrs?|hours?)([0-5]?\d)(?:m|mins?)?$/))) return Number(m[1]) * 60 + Number(m[2]);
  if ((m = s.match(/^(\d{1,4})(?:m|mins?|minutes?)$/))) return Number(m[1]);
  return null;
}

/** An amount typed as 20, 20.50, 1,250 or 12,50. Null when it is not one. */
export function parseMoney(text) {
  const s = String(text).replace(/[\s$£€₱]/g, "").replace(/,(?=\d{1,2}$)/, ".").replace(/,/g, "");
  return /^\d*\.?\d+$|^\d+\.$/.test(s) ? Number(s) : null;
}

/* ---------- Showing it ---------- */
export const hoursText = (min) => `${Math.floor(min / 60)}h ${pad2(min % 60)}m`;
/** Hours in decimal: 7 h 45 min is 7.75. */
export const decimal = (min) => (Math.round((min * 100) / 60) / 100).toFixed(2);
/** Pay in whole cents, from exact minutes and not from the rounded decimal. */
export const payFor = (min, rate) => Math.round((min * rate * 100) / 60 + 1e-6) / 100;

const cents = (n) => Math.round(n * 100) / 100;
/** The overtime calculator: hours in minutes, and how many times the normal rate overtime pays. */
export function overtimePay({ rate, regular, overtime, times }) {
  const regularPay = payFor(regular, rate), pay = payFor(overtime, rate * times);
  return {
    rate: Math.round(rate * times * 10000) / 10000, regularPay, pay,
    extra: cents(pay - payFor(overtime, rate)), // what overtime adds on top of the normal rate
    total: cents(regularPay + pay)
  };
}

/* ---------- Adding up ---------- */

/** Worked minutes of one shift. A time out that is earlier than the time in is the next day. */
export function shiftMinutes(shift) {
  if (shift.in === null || shift.out === null) return { minutes: 0, missing: shift.in !== null ? "out" : shift.out !== null ? "in" : "" };
  const span = (shift.out - shift.in + DAY) % DAY;
  if (!span) return { minutes: 0, error: "Time in and time out are the same." };
  if (shift.brk > span) return { minutes: 0, error: "The break is longer than the shift." };
  return { minutes: span - shift.brk, nextDay: shift.out < shift.in };
}
export const dayMinutes = (shifts) => shifts.reduce((sum, s) => sum + shiftMinutes(s).minutes, 0);

const limits = (card) => ({
  none: [0, 0], us: [0, 40], daily: [8, 0], both: [8, 40], california: [8, 40], own: [card.daily, card.weekly]
})[card.rule].map((h) => h * 60);

/**
 * Splits the seven days of a week. Minutes past the daily limit are not counted again toward the weekly one.
 * California: past 8 hours is overtime, past 12 is double. When all seven days are worked, the seventh is overtime
 * for its first 8 hours and double after that. Source: dir.ca.gov/dlse/faq_overtime.htm
 */
export function splitWeek(days, card) {
  const [daily, weekly] = limits(card);
  const california = card.rule === "california";
  const everyDay = days.every((m) => m > 0);
  let regular = 0, overtime = 0, double = 0;
  days.forEach((m, i) => {
    if (california && i === 6 && everyDay) {
      overtime += Math.min(m, daily);
      double += Math.max(0, m - daily);
      return;
    }
    const twice = california ? Math.max(0, m - 720) : 0;
    const over = daily ? Math.max(0, m - twice - daily) : 0;
    double += twice;
    overtime += over;
    regular += m - twice - over;
  });
  const extra = weekly ? Math.max(0, regular - weekly) : 0;
  return { total: regular + overtime + double, regular: regular - extra, overtime: overtime + extra, double };
}

export function totals(card) {
  const weeks = card.weeks.map((week) => splitWeek(week.map(dayMinutes), card));
  const sum = (key) => weeks.reduce((n, w) => n + w[key], 0);
  const out = { weeks, total: sum("total"), regular: sum("regular"), overtime: sum("overtime"), double: sum("double") };
  out.regularPay = payFor(out.regular, card.rate);
  out.overtimePay = payFor(out.overtime, card.rate * card.times);
  out.doublePay = payFor(out.double, card.rate * 2);
  out.pay = Math.round((out.regularPay + out.overtimePay + out.doublePay) * 100) / 100;
  return out;
}

/**
 * "When can I leave?" With one shift that has a start but no end yet, gives the time out that completes the week
 * (40 hours, or the limit in the rule) or else the day (8 hours). Null when neither is less than 16 hours away.
 */
export function finishBy(card) {
  const open = card.weeks.flatMap((week, w) => week.flatMap((shifts, d) => shifts.filter((s) => s.in !== null && s.out === null).map((s) => ({ w, d, s, week, shifts }))));
  if (open.length !== 1) return null;
  const { w, d, s, week, shifts } = open[0];
  const [daily, weekly] = limits(card);
  const goals = [[weekly || 2400, week.reduce((n, x) => n + dayMinutes(x), 0), "week"], [daily || 480, dayMinutes(shifts), "day"]];
  for (const [goal, done, kind] of goals) {
    const left = goal - done;
    if (left > 0 && left <= 960) return { week: w, day: d, kind, goal, at: (s.in + s.brk + left) % DAY };
  }
  return null;
}

/* ---------- The card itself ---------- */
export const emptyShift = () => ({ in: null, out: null, brk: 0 });
export const emptyWeek = () => Array.from({ length: 7 }, () => [emptyShift()]);
export const isEmptyDay = (shifts) => shifts.every((s) => s.in === null && s.out === null);

const US = /^(America\/(New_York|Detroit|Chicago|Denver|Boise|Phoenix|Los_Angeles|Anchorage|Juneau|Sitka|Nome|Metlakatla|Yakutat|Menominee|Indiana|Kentucky|North_Dakota)|Pacific\/Honolulu)(\/|$)/;

/** A fresh card. Overtime starts with the general rule where the visitor lives: the US and the Philippines have one by law. */
export function emptyCard(zone = "") {
  const ph = zone === "Asia/Manila";
  const currency = ph ? "PHP" : zone === "Europe/London" ? "GBP" : zone.startsWith("Australia/") ? "AUD" : "USD";
  return { v: 1, start: "", name: "", rate: 0, currency, rule: ph ? "daily" : US.test(zone) ? "us" : "none", daily: 8, weekly: 40, times: ph ? 1.25 : 1.5, weeks: [emptyWeek()] };
}

/** Reads a saved card safely. Returns null when it is not one. */
export function cleanCard(raw) {
  if (!raw || typeof raw !== "object" || !Array.isArray(raw.weeks) || !raw.weeks.length) return null;
  const clock = (v) => (Number.isInteger(v) && v >= 0 && v < DAY ? v : null);
  const amount = (v, max, fallback) => (Number.isFinite(v) && v >= 0 && v <= max ? v : fallback);
  const day = (d) => {
    const shifts = (Array.isArray(d) ? d : []).slice(0, MAX_SHIFTS).map((s) => ({ in: clock(s && s.in), out: clock(s && s.out), brk: Math.round(amount(s && s.brk, DAY, 0)) }));
    return shifts.length ? shifts : [emptyShift()];
  };
  return {
    v: 1,
    start: isRealDate(raw.start) ? raw.start : "",
    name: typeof raw.name === "string" ? raw.name.slice(0, 100) : "",
    rate: amount(raw.rate, 1e7, 0),
    currency: CURRENCIES.includes(raw.currency) ? raw.currency : "USD",
    rule: RULES.includes(raw.rule) ? raw.rule : "none",
    daily: amount(raw.daily, 24, 8), weekly: amount(raw.weekly, 168, 40), times: amount(raw.times, 10, 1.5),
    weeks: raw.weeks.slice(0, MAX_WEEKS).map((w) => Array.from({ length: 7 }, (_, i) => day(Array.isArray(w) ? w[i] : null)))
  };
}
export const canAddWeek = (card) => card.weeks.length < MAX_WEEKS;
export const canAddShift = (shifts) => shifts.length < MAX_SHIFTS;

/** Name of a day, with its date once a first day is picked. Weeks start on Monday unless that date says otherwise. */
export function dayName(card, week, day) {
  if (!card.start) return { name: WEEKDAY_LONG[(day + 1) % 7], date: "" };
  const p = parseDate(shiftDate(card.start, week * 7 + day));
  return { name: WEEKDAY_LONG[new Date(Date.UTC(p.year, p.month - 1, p.day)).getUTCDay()], date: `${MONTH_SHORT[p.month - 1]} ${p.day}` };
}
export const periodText = (card) => (card.start ? `${longDate(card.start)} to ${longDate(shiftDate(card.start, card.weeks.length * 7 - 1))}` : "");

/** Every filled shift in order, for the printout, the copied text and the spreadsheet. */
export function lines(card) {
  return card.weeks.flatMap((week, w) => week.flatMap((shifts, d) => shifts
    .filter((s) => shiftMinutes(s).minutes > 0)
    .map((s) => ({ week: w + 1, ...dayName(card, w, d), day: d, in: s.in, out: s.out, brk: s.brk, ...shiftMinutes(s) }))));
}

export function toCsv(card, clock) {
  const t = totals(card);
  const many = card.weeks.length > 1, paid = card.rate > 0;
  const sums = [["Regular", t.regular, card.rate, t.regularPay], ["Overtime", t.overtime, card.rate * card.times, t.overtimePay], ["Double time", t.double, card.rate * 2, t.doublePay]].filter((r) => r[1] > 0);
  const rows = [
    [...(many ? ["Week"] : []), "Day", "Date", "Time in", "Time out", "Break (min)", "Hours", "Decimal hours"],
    ...lines(card).map((l) => [...(many ? [l.week] : []), l.name, l.date, clock(l.in), clock(l.out), l.brk, `${Math.floor(l.minutes / 60)}:${pad2(l.minutes % 60)}`, decimal(l.minutes)]),
    [],
    ["", "Decimal hours", ...(paid ? ["Rate", `Pay (${card.currency})`] : [])],
    ...sums.map(([label, min, rate, pay]) => [label, decimal(min), ...(paid ? [rate.toFixed(2), pay.toFixed(2)] : [])]),
    ["Total", decimal(t.total), ...(paid ? ["", t.pay.toFixed(2)] : [])]
  ];
  return rows.map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";
}
