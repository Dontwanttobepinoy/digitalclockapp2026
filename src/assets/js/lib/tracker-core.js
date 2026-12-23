// Time tracker logic. Pure functions, no page access, covered by tests/tracker.test.mjs.
// Entry: { id, projectId, note, start, end, breakMs, breakStart, billable, rate, currency, updatedAt }
import { pad2, dateStr } from "./time.js";

export const CURRENCIES = ["USD", "PHP", "EUR", "GBP", "AUD", "CAD", "SGD", "NZD", "AED", "INR", "JPY", "CHF", "HKD", "ZAR", "MYR", "IDR", "THB", "VND", "KRW", "BRL", "MXN", "SEK", "NOK", "DKK", "PLN"];
export const VERSION = 1;

export function emptyState(currency = "USD") {
  return { v: VERSION, projects: [], entries: [], active: null, settings: { name: "", round: "none", weekStart: 1, currency } };
}

export const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

/** Worked milliseconds, breaks taken out. `now` is used while the entry is still running. */
export function workedMs(e, now = Date.now()) {
  const end = e.end || now;
  const openBreak = !e.end && e.breakStart ? Math.max(0, now - e.breakStart) : 0;
  return Math.max(0, end - e.start - (e.breakMs || 0) - openBreak);
}

/** Whole minutes at the least, so hours, rate and amount on a timesheet always agree. */
export function roundMs(ms, mode) {
  const step = (mode && mode !== "none" && Number(mode.slice(1))) * 60000 || 60000;
  const whole = Math.round(ms / 60000) * 60000; // a few stray seconds must not push it to the next step
  return (mode && mode[0] === "u" ? Math.ceil(whole / step) : Math.round(whole / step)) * step;
}

/** Hours to two decimals, for display. Amounts use the exact minutes, so three 20-minute jobs pay for a full hour. */
export const toHours = (ms) => Math.round(ms / 36000) / 100;

export function hoursOf(e, settings, now) {
  return toHours(roundMs(workedMs(e, now), settings.round));
}
export function amountOf(e, settings, now) {
  if (!e.billable || !e.rate) return 0;
  return Math.round((roundMs(workedMs(e, now), settings.round) / 3600000) * e.rate * 100) / 100;
}

export function hms(ms) {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 3600)}:${pad2(Math.floor(s / 60) % 60)}:${pad2(s % 60)}`;
}
export function hoursMinutes(ms) {
  const m = Math.round(ms / 60000);
  return `${Math.floor(m / 60)}h ${pad2(m % 60)}m`;
}
export function money(amount, currency, maxDecimals) {
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency, currencyDisplay: "narrowSymbol", ...(maxDecimals && { maximumFractionDigits: maxDecimals }) }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

/* ---------- Dates, in the device's own time zone ---------- */
export const localDate = (ms) => { const d = new Date(ms); return dateStr(d.getFullYear(), d.getMonth() + 1, d.getDate()); };
export const localTime = (ms) => { const d = new Date(ms); return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`; };
export function fromLocal(date, time) {
  const [y, m, d] = date.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  return new Date(y, m - 1, d, hh, mm).getTime();
}

/** Returns [from, to) in epoch ms. */
export function rangeFor(kind, now, weekStart = 1, custom = {}) {
  const d = new Date(now);
  const day = (offset) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + offset).getTime();
  const month = (offset) => new Date(d.getFullYear(), d.getMonth() + offset, 1).getTime();
  const back = (d.getDay() - weekStart + 7) % 7;
  switch (kind) {
    case "today": return [day(0), day(1)];
    case "week": return [day(-back), day(7 - back)];
    case "lastweek": return [day(-back - 7), day(-back)];
    case "month": return [month(0), month(1)];
    case "lastmonth": return [month(-1), month(0)];
    case "custom": {
      const from = custom.from ? fromLocal(custom.from, "00:00") : -Infinity;
      let to = Infinity;
      if (custom.to) {
        const [y, m, dd] = custom.to.split("-").map(Number);
        to = new Date(y, m - 1, dd + 1).getTime();
      }
      return [from, to];
    }
    default: return [-Infinity, Infinity];
  }
}

/** Newest first. An entry belongs to the day it started, so night shifts stay whole. */
export function filterEntries(entries, [from, to], projectId = "") {
  return entries
    .filter((e) => e.start >= from && e.start < to && (!projectId || (projectId === "none" ? !e.projectId : e.projectId === projectId)))
    .sort((a, b) => b.start - a.start);
}

export function summarize(entries, settings, now) {
  let ms = 0, billableMs = 0;
  const money = {};
  for (const e of entries) {
    const worked = roundMs(workedMs(e, now), settings.round);
    ms += worked;
    if (e.billable) billableMs += worked;
    const amount = amountOf(e, settings, now);
    if (amount) money[e.currency] = Math.round(((money[e.currency] || 0) + amount) * 100) / 100;
  }
  return { ms, hours: toHours(ms), billableHours: toHours(billableMs), money };
}

export function groupBy(entries, keyOf) {
  const map = new Map();
  for (const e of entries) {
    const key = keyOf(e);
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(e);
  }
  return map;
}

/* ---------- CSV ---------- */
/** Quotes a cell. Text that a spreadsheet would run as a formula is made harmless. */
export function csvCell(value) {
  let s = String(value ?? "");
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(entries, projects, settings) {
  const byId = new Map(projects.map((p) => [p.id, p]));
  const head = ["Date", "Time in", "Time out", "End date", "Break (min)", "Hours", "Client", "Project", "Description", "Billable", "Rate", "Amount", "Currency"];
  const rows = entries.slice().sort((a, b) => a.start - b.start).map((e) => {
    const p = byId.get(e.projectId);
    return [
      localDate(e.start), localTime(e.start), localTime(e.end), localDate(e.end), Math.round((e.breakMs || 0) / 60000),
      hoursOf(e, settings).toFixed(2), p ? p.client || "" : "", p ? p.name : "", e.note || "",
      e.billable ? "Yes" : "No", e.billable && e.rate ? e.rate.toFixed(2) : "", e.billable && e.rate ? amountOf(e, settings).toFixed(2) : "", e.billable && e.rate ? e.currency : ""
    ];
  });
  return [head, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";
}

/* ---------- Reading saved data and backups safely ---------- */
const str = (v, max) => (typeof v === "string" ? v.slice(0, max) : "");
const num = (v) => (Number.isFinite(v) && v >= 0 ? v : 0);
const cur = (v) => (CURRENCIES.includes(v) ? v : "USD");

function cleanEntry(e, running) {
  if (!e || !Number.isFinite(e.start) || e.start <= 0) return null;
  if (!running && !(Number.isFinite(e.end) && e.end >= e.start)) return null;
  return {
    id: str(e.id, 40) || newId(), projectId: str(e.projectId, 40), note: str(e.note, 200),
    start: e.start, end: running ? null : e.end, breakMs: num(e.breakMs), breakStart: running && Number.isFinite(e.breakStart) ? e.breakStart : null,
    billable: e.billable !== false, rate: num(e.rate), currency: cur(e.currency), updatedAt: num(e.updatedAt)
  };
}

export function cleanState(raw) {
  const base = emptyState();
  if (!raw || typeof raw !== "object" || !Array.isArray(raw.entries) || !Array.isArray(raw.projects)) return null;
  const s = raw.settings || {};
  return {
    v: VERSION,
    projects: raw.projects.filter((p) => p && str(p.id, 40) && str(p.name, 80)).map((p) => ({
      id: str(p.id, 40), name: str(p.name, 80), client: str(p.client, 80), rate: num(p.rate), currency: cur(p.currency), archived: Boolean(p.archived), updatedAt: num(p.updatedAt)
    })),
    entries: raw.entries.map((e) => cleanEntry(e, false)).filter(Boolean),
    active: raw.active ? cleanEntry(raw.active, true) : null,
    settings: {
      name: str(s.name, 100),
      round: /^(none|n5|n6|n15|u15|n30)$/.test(s.round) ? s.round : base.settings.round,
      weekStart: [0, 1, 6].includes(s.weekStart) ? s.weekStart : 1,
      currency: cur(s.currency)
    }
  };
}

/** Adds a backup to what is already here. The newest copy of the same item wins. */
export function mergeStates(current, incoming) {
  const merge = (a, b) => {
    const map = new Map(a.map((x) => [x.id, x]));
    for (const x of b) if (!map.has(x.id) || (map.get(x.id).updatedAt || 0) < (x.updatedAt || 0)) map.set(x.id, x);
    return [...map.values()];
  };
  return {
    ...current,
    projects: merge(current.projects, incoming.projects),
    entries: merge(current.entries, incoming.entries),
    active: current.active || (incoming.active && !current.entries.some((e) => e.id === incoming.active.id) ? incoming.active : null),
    settings: current.settings.name || current.entries.length ? current.settings : incoming.settings
  };
}
