// Share links and calendar files. Pure functions, covered by tests.
import { pad2 } from "./time.js";

const enc = encodeURIComponent;
const dec = (s) => { try { return decodeURIComponent(s || "").trim(); } catch { return ""; } };

export const cityParam = (cities) => cities.map((c) => `${enc(c.name)}~${enc(c.region || "")}~${enc(c.zone)}`).join(",");

/** Reads the z= part of a link. Also accepts plain zones, e.g. z=Asia/Manila,Europe/London */
export function parseCityParam(raw, isValidZone) {
  if (!raw) return null;
  const out = [];
  for (const token of raw.split(",").slice(0, 30)) {
    const segs = token.trim().split("~");
    const zone = dec(segs.length > 1 ? segs[2] : segs[0]);
    if (!isValidZone(zone)) continue;
    const name = ((segs.length > 1 && dec(segs[0])) || zone.split("/").pop().replace(/_/g, " ")).slice(0, 80);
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
export function icsEvent({ from, to, title, details, now = Date.now() }) {
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//DigitalClockApp//Time Zone Converter//EN", "CALSCALE:GREGORIAN", "BEGIN:VEVENT",
    `UID:dca-${now}-${Math.random().toString(36).slice(2, 8)}@digitalclockapp.com`,
    `DTSTAMP:${utcStamp(now)}`, `DTSTART:${utcStamp(from)}`, `DTEND:${utcStamp(to)}`,
    `SUMMARY:${esc(title)}`, `DESCRIPTION:${esc(details)}`, "END:VEVENT", "END:VCALENDAR"
  ].map(fold).join("\r\n") + "\r\n";
}
