// New Year countdown maths. Pure functions, covered by tests/new-year.test.mjs.
import { zonedParts, wallToEpoch, durationText } from "./time.js";

/** The year a place is counting down to and the instant it starts. On January 1 itself, the year that has just begun. */
export function newYearIn(zone, now) {
  const p = zonedParts(now, zone);
  const isDay = p.month === 1 && p.day === 1;
  const year = isDay ? p.year : p.year + 1;
  return { year, isDay, at: wallToEpoch(`${year}-01-01`, 0, zone) };
}

/** Time left as [number, word], without the leading zeros: 3 hours to go starts with hours, the last minute is one number. */
export function timeLeft(ms) {
  const total = Math.ceil(Math.max(0, ms) / 1000);
  const parts = [[Math.floor(total / 86400), "day"], [Math.floor(total / 3600) % 24, "hour"], [Math.floor(total / 60) % 60, "minute"], [total % 60, "second"]];
  const from = parts.findIndex(([n]) => n > 0);
  return parts.slice(from < 0 ? 3 : from).map(([n, word]) => [n, n === 1 ? word : `${word}s`]);
}

/** Places grouped by the moment their year begins, earliest first. */
export function midnights(places, year) {
  const groups = new Map();
  for (const [name, zone] of places) {
    const at = wallToEpoch(`${year}-01-01`, 0, zone);
    groups.set(at, [...(groups.get(at) || []), name]);
  }
  return [...groups].sort((a, b) => a[0] - b[0]).map(([at, names]) => ({ at, names }));
}

/** "3 days", "5 hours 20 minutes": how long until something, to the minute. */
export function roughly(ms) {
  const minutes = Math.max(1, Math.ceil(ms / 60000));
  const days = Math.floor(minutes / 1440);
  return days >= 2 ? `${days} days` : durationText(minutes);
}
