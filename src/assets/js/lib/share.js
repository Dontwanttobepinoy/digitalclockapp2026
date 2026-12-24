// Share links and calendar files. Pure functions, covered by tests.
import { pad2, shiftDate, zoneName } from "./time.js";

const dec = (s) => { try { return decodeURIComponent(s || "").trim(); } catch { return ""; } };

const safe = (s) => String(s || "").replace(/[%,~]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
/** The z= part of a link. A city named after its zone needs only the zone. */
export const cityParam = (cities) => cities.map((c) => (c.name === zoneName(c.zone) ? c.zone : [c.name, c.region, c.zone].map(safe).join("~"))).join(",");

/** A query that stays readable, because people see these links in emails and chats. */
export const readableQuery = (params) => Object.entries(params).map(([k, v]) => `${k}=${encodeURIComponent(v)
  .replace(/%2F/g, "/").replace(/%2C/g, ",").replace(/%20/g, "+").replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`)}`).join("&");

/** Reads the z= part of a link. Also accepts plain zones, e.g. z=Asia/Manila,Europe/London */
export function parseCityParam(raw, isValidZone) {
  if (!raw) return null;
  const out = [];
  for (const token of raw.split(",").slice(0, 30)) {
    const segs = token.trim().split("~");
    const zone = dec(segs.length > 1 ? segs[2] : segs[0]);
    if (!isValidZone(zone)) continue;
    const name = ((segs.length > 1 && dec(segs[0])) || zoneName(zone)).slice(0, 80);
    const region = (segs.length > 1 ? dec(segs[1]) : "").slice(0, 80);
    if (!out.some((c) => c.name === name && c.zone === zone)) out.push({ name, region, zone });
  }
  return out.length ? out : null;
}

export function utcStamp(ms) {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}${pad2(d.getUTCMonth() + 1)}${pad2(d.getUTCDate())}T${pad2(d.getUTCHours())}${pad2(d.getUTCMinutes())}${pad2(d.getUTCSeconds())}Z`;
}

const esc = (s) => String(s).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
/** Calendar files limit lines to 75 bytes; longer ones continue after a space. */
function fold(line) {
  const out = [];
  let cur = "", bytes = 0;
  for (const ch of line) {
    const size = new TextEncoder().encode(ch).length;
    if (bytes + size > 73) { out.push(cur); cur = " "; bytes = 1; }
    cur += ch;
    bytes += size;
  }
  return [...out, cur].join("\r\n");
}
const stamps = ({ from, to, day }) => (day ? [day, shiftDate(day, 1)].map((d) => d.replace(/-/g, "")) : [from, to].map(utcStamp));
/** Both take { title, details } and either { from, to } in milliseconds or { day } for a whole day. */
export function icsEvent({ title, details, now = Date.now(), ...when }) {
  const [start, end] = stamps(when).map((s) => (when.day ? `;VALUE=DATE:${s}` : `:${s}`));
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//DigitalClockApp//Calendar//EN", "CALSCALE:GREGORIAN", "BEGIN:VEVENT",
    `UID:dca-${now}-${Math.random().toString(36).slice(2, 8)}@digitalclockapp.com`,
    `DTSTAMP:${utcStamp(now)}`, `DTSTART${start}`, `DTEND${end}`,
    `SUMMARY:${esc(title)}`, `DESCRIPTION:${esc(details)}`, "END:VEVENT", "END:VCALENDAR"
  ].map(fold).join("\r\n") + "\r\n";
}
export const googleEvent = ({ title, details, ...when }) => `https://calendar.google.com/calendar/render?${new URLSearchParams({ action: "TEMPLATE", text: title, dates: stamps(when).join("/"), details })}`;
