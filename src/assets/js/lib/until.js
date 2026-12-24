// Days until an event, for the box above event articles. Pure functions, covered by tests/until.test.mjs.
import { MONTH_LONG, MONTH_SHORT, WEEKDAY_LONG, clockTime, isRealDate, isValidZone, wallToEpoch, zoneName, zonedParts } from "./time.js";

const DAY = 864e5;
const count = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

/**
 * Reads "countdown" from an article's settings. Every line is one event, written in one of two ways:
 *   "2027-02-06": "Chinese New Year"                        a whole day, wherever the reader is
 *   "2027-02-14 18:30 America/New_York": "the Super Bowl"   one moment, shown in the reader's own time
 * Gives the events in order. Throws a message in plain words when a line cannot be read.
 */
export function readEvents(lines) {
  if (!lines || !Object.keys(lines).length) throw new Error('"countdown" needs at least one line, like "2027-02-06": "Chinese New Year".');
  return Object.entries(lines).map(([when, name]) => {
    const [, day, hour, minute, zone] = when.match(/^(\d{4}-\d{2}-\d{2})(?: ([01]\d|2[0-3]):([0-5]\d) (\S+))?$/) || [];
    if (!isRealDate(day) || (zone && !isValidZone(zone)) || typeof name !== "string" || !name.trim()) {
      throw new Error(`"countdown" has a line that cannot be read: ${when}. Write "2027-02-06": "Chinese New Year" or "2027-02-14 18:30 America/New_York": "the Super Bowl", with the quotes.`);
    }
    return zone ? { name, at: wallToEpoch(day, hour * 60 + Number(minute), zone), zone } : { name, day };
  }).sort((a, b) => (a.at ?? Date.parse(a.day)) - (b.at ?? Date.parse(b.day)));
}

/** One event on the calendar of a reader: how many days are left, and its date in words. */
function onCalendar(event, now, zone, format) {
  const p = event.day ? zonedParts(Date.parse(event.day), "UTC") : zonedParts(event.at, zone);
  const left = Math.round((Date.parse(p.dateStr) - Date.parse(zonedParts(now, zone).dateStr)) / DAY);
  const date = `${WEEKDAY_LONG[p.weekday]}, ${MONTH_LONG[p.month - 1]} ${p.day}, ${p.year}`;
  return { event, left, date: event.day ? date : `${date}, ${clockTime(p.hour, p.minute, format)}`, month: MONTH_SHORT[p.month - 1], day: String(p.day), weekday: WEEKDAY_LONG[p.weekday] };
}

/** What the box says: the first event that is not over yet where the reader is, or the last one when all of them are. */
export function untilView(events, now, zone, { format = 12, here = "where you are" } = {}) {
  const all = events.map((e) => onCalendar(e, now, zone, format));
  const next = all.find((e) => e.left >= 0) || all[all.length - 1];
  const after = all[all.indexOf(next) + 1];
  const { left, event } = next;
  const weeks = left >= 14 ? `${count(Math.floor(left / 7), "week")}${left % 7 ? ` and ${count(left % 7, "day")}` : ""} away.` : "";
  const then = !after ? "" : after.event.name === event.name ? `The next one is on ${after.date}.` : `After that comes ${after.event.name}, on ${after.date}.`;
  return {
    event, left,
    month: next.month, day: next.day, weekday: next.weekday,
    big: left > 1 ? `${left} days` : left === 1 ? "Tomorrow" : left === 0 ? "Today" : left === -1 ? "Yesterday" : `${-left} days ago`,
    rest: `${left > 1 ? "until" : left >= 0 ? "is" : "was"} ${event.name}`,
    when: event.day ? next.date : `${next.date} ${here}`,
    more: [weeks, then].filter(Boolean).join(" ")
  };
}

/** The same before any script has run: counted from the day the site was built, a moment in the time of its own place. */
export function builtView(events, now, homeZone) {
  const first = events.find((e) => (e.at ?? Date.parse(e.day) + DAY) > now) || events[events.length - 1];
  const zone = first.zone || homeZone;
  return untilView(events, now, zone, { here: `in ${zoneName(zone)}` });
}

/** The event for a calendar. A moment gets one hour. */
export const calendarEntry = ({ name, day, at }, url) => ({
  title: name[0].toUpperCase() + name.slice(1),
  details: `Countdown and details: ${url}`,
  ...(day ? { day } : { from: at, to: at + 36e5 })
});
