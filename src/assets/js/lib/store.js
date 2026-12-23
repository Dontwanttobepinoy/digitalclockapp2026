// Everything the site remembers lives behind these functions.
// A future sign-in can sync the same keys without changing the tools.
import { isValidZone } from "./time.js";

export const KEYS = {
  cities: "dca_saved_cities_v1",
  format: "dca_time_format_v1",
  theme: "dca_theme_v1",
  alarms: "dca_alarms_v1",
  alarmState: "dca_alarm_state_v1",
  stopwatch: "dca_stopwatch_v1",
  countdown: "dca_countdown_v1",
  tracker: "dca_tracker_v1",
  hours: "dca_hours_v1"
};

export function load(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

/** Returns false when the browser refuses to save (private mode or storage full). */
export function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/** Runs when another tab changes the key. */
export function onOtherTab(key, fn) {
  window.addEventListener("storage", (e) => { if (e.key === key || e.key === null) fn(); });
}

export const getFormat = () => (load(KEYS.format, 12) === 24 ? 24 : 12);
export function setFormat(value) {
  save(KEYS.format, value);
  window.dispatchEvent(new CustomEvent("dca:format"));
}

const deviceZone = () => {
  const z = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return isValidZone(z) ? z : "UTC";
};

/** First visit: the visitor's own zone as home, then a few common cities. */
export function defaultCities() {
  const zone = deviceZone();
  const starters = [
    { name: "Manila", region: "Philippines", zone: "Asia/Manila" },
    { name: "New York", region: "United States", zone: "America/New_York" },
    { name: "London", region: "United Kingdom", zone: "Europe/London" },
    { name: "Sydney", region: "Australia", zone: "Australia/Sydney" }
  ];
  const known = starters.find((c) => c.zone === zone);
  const home = known || { name: zone.split("/").pop().replace(/_/g, " "), region: "Your time zone", zone };
  return [home, ...starters.filter((c) => c !== known)].slice(0, 4);
}

export function getCities() {
  const saved = load(KEYS.cities, null);
  const ok = Array.isArray(saved) ? saved.filter((c) => c && typeof c.name === "string" && isValidZone(c.zone)) : [];
  return ok.length ? ok : defaultCities();
}
export const saveCities = (cities) => save(KEYS.cities, cities);
export const getHome = () => getCities()[0];
