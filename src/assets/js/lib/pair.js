// Two places side by side: the live converter in articles and on the Philippine time page.
// Pure functions, covered by tests. The site build uses them too, so a page is right before any script runs.
// A place is { name, zone, short: ["EST", "EDT"] }: the letters for normal time, then for daylight time if there is one.
import { zonedParts, offsetMinutes, wallToEpoch, clockTime, shortDate, longDate, durationText, dateStr, MONTH_LONG } from "./time.js";

const DAY = 86400000;
const gapAt = (a, b, epoch) => offsetMinutes(epoch, b.zone) - offsetMinutes(epoch, a.zone);

/** The letters in use at a moment: EST in winter, EDT in summer. */
export function letters({ zone, short }, epoch) {
  if (!short[1]) return short[0];
  const { year } = zonedParts(epoch, zone);
  const normal = Math.min(offsetMinutes(Date.UTC(year, 0, 1), zone), offsetMinutes(Date.UTC(year, 6, 1), zone));
  return short[offsetMinutes(epoch, zone) === normal ? 0 : 1];
}

/** The next day the gap between two places changes, and which place moves its clocks. Null when nothing changes for a year. */
export function nextChange(a, b, epoch) {
  const now = gapAt(a, b, epoch);
  // The shortest exception, between the US and Europe, lasts just over a week. Weekly steps cannot miss it.
  for (let at = epoch + 7 * DAY; at <= epoch + 371 * DAY; at += 7 * DAY) {
    if (gapAt(a, b, at) === now) continue;
    let before = at - 7 * DAY, after = at;
    while (after - before > 60000) {
      const mid = Math.floor((before + after) / 2);
      if (gapAt(a, b, mid) === now) before = mid; else after = mid;
    }
    const mover = offsetMinutes(after, a.zone) !== offsetMinutes(before, a.zone) ? a : b;
    return { date: zonedParts(after, mover.zone).dateStr, gap: gapAt(a, b, after), mover: mover.name };
  }
  return null;
}

const relative = (day, home) => (day === home ? "" : day > home ? " the next day" : " the day before");
const inPlace = (time, rel, { zone, name }) => (zone === "UTC" ? `${time} UTC${rel}` : `${time}${rel} in ${name}`);

/** Everything the converter shows for one moment. */
export function pairView(a, b, epoch, format = 12) {
  const pa = zonedParts(epoch, a.zone), pb = zonedParts(epoch, b.zone);
  const gap = gapAt(a, b, epoch);
  const next = nextChange(a, b, epoch);
  const say = `${inPlace(clockTime(pa.hour, pa.minute, format), "", a)} is ${inPlace(clockTime(pb.hour, pb.minute, format), relative(pb.dateStr, pa.dateStr), b)}.`;
  const gapLine = gap ? `${b.name} is ${durationText(gap)} ${gap > 0 ? "ahead of" : "behind"} ${a.name}.` : `${a.name} and ${b.name} are on the same time.`;
  const then = next && (!next.gap ? "they are on the same time" : Math.sign(next.gap) === Math.sign(gap) ? `it is ${durationText(next.gap)}` : `${b.name} is ${durationText(next.gap)} ${next.gap > 0 ? "ahead" : "behind"}`);
  const change = next ? ` From ${longDate(next.date)}, when ${next.mover} changes its clocks, ${then}.` : " It stays the same all year.";
  return {
    a: { ...pa, letters: letters(a, epoch), day: shortDate(pa) },
    b: { ...pb, letters: letters(b, epoch), day: shortDate(pb) },
    gap, next, say, gapLine: gapLine + change
  };
}

/** 9 am to 5 pm in one place, seen from another: one row for the whole year, or one for each set of letters. */
export function officeRows(place, home, year) {
  const noon = (month, day) => Date.UTC(year, month, day, 12);
  const row = (epoch, when) => {
    const date = zonedParts(epoch, place.zone).dateStr;
    const [from, to] = [540, 1020].map((min) => { const p = zonedParts(wallToEpoch(date, min, place.zone), home.zone); return clockTime(p.hour, p.minute, 12); });
    const gap = gapAt(place, home, epoch);
    return { name: place.name, letters: letters(place, epoch), when, from, to, gap: gap ? `${durationText(gap)} ${gap > 0 ? "ahead" : "behind"}` : "Same time" };
  };
  if (!place.short[1]) return [row(noon(0, 15), "All year")];
  // The two months in which the clocks move, counted from midnight on the 1st: in 2026 the US change falls on November 1.
  const first = (month) => offsetMinutes(wallToEpoch(dateStr(year + Math.floor(month / 12), (month % 12) + 1, 1), 0, place.zone), place.zone);
  const moves = MONTH_LONG.filter((_, m) => first(m) !== first(m + 1));
  const rows = [row(noon(0, 15), `${moves[1]} to ${moves[0]}`), row(noon(6, 15), `${moves[0]} to ${moves[1]}`)];
  return rows[0].letters === place.short[0] ? rows : rows.reverse();
}
