// City search: our own list first, then every zone the browser knows, then Open-Meteo for the rest.
import { CITY_SEED } from "./cities-data.js";
import { isValidZone, sameZone } from "./time.js";

let index = null;
const fold = (s) => s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** The country of a city on our own list, for links that carry only the zone. */
export const regionOf = (name, zone) => CITY_SEED.find((c) => c[0] === name && sameZone(c[2], zone))?.[1] || "";

export function cityIndex() {
  if (index) return index;
  index = [];
  const zones = new Set();
  const names = new Set();
  for (const [name, region, zone, aliases = ""] of CITY_SEED) {
    if (!isValidZone(zone)) continue;
    zones.add(zone);
    names.add(`${zone}|${name.toLowerCase()}`);
    index.push({ name, region, zone, aliases, blob: fold(`${name} ${region} ${zone} ${aliases}`), tier: 1 });
  }
  let all = [];
  try { all = Intl.supportedValuesOf("timeZone"); } catch { /* older browsers */ }
  for (const zone of all) {
    const segs = zone.split("/");
    const name = segs[segs.length - 1].replace(/_/g, " ");
    if (!isValidZone(zone) || names.has(`${zone}|${name.toLowerCase()}`)) continue;
    const region = segs.length > 1 ? segs.slice(0, -1).join(" / ").replace(/_/g, " ") : "IANA";
    index.push({ name, region, zone, aliases: zone.replace(/_/g, " "), blob: fold(`${name} ${region} ${zone}`), tier: zones.has(zone) ? 2 : 1 });
  }
  return index;
}

export function searchCities(query) {
  const q = fold(query.trim());
  if (!q) return cityIndex().slice(0, 12);
  const terms = q.split(/\s+/);
  return cityIndex()
    .filter((c) => terms.every((t) => c.blob.includes(t)))
    .map((c) => {
      const name = fold(c.name);
      let score = c.tier === 1 ? 20 : 0;
      if (name === q) score += 120;
      else if (name.startsWith(q)) score += 80;
      else if (fold(c.aliases).split(/\s+/).includes(q)) score += 75;
      else if (c.zone.toLowerCase() === q) score += 70;
      else if (fold(c.region).startsWith(q)) score += 40;
      else score += 20;
      return { c, score };
    })
    .sort((a, b) => b.score - a.score || a.c.name.localeCompare(b.c.name))
    .slice(0, 18)
    .map((x) => x.c);
}

export async function searchOnline(query, known, signal) {
  const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=12&language=en&format=json`, { signal });
  if (!res.ok) throw new Error("search failed");
  const data = await res.json();
  const seen = new Set(known.map((c) => `${c.name.toLowerCase()}|${c.zone.toLowerCase()}`));
  const out = known.slice();
  for (const r of Array.isArray(data && data.results) ? data.results : []) {
    if (!r || typeof r.name !== "string" || !isValidZone(r.timezone)) continue;
    const key = `${r.name.toLowerCase()}|${r.timezone.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ name: r.name, region: [r.admin1, r.country].filter(Boolean).join(", "), zone: r.timezone });
  }
  return out;
}
