// Runs on every page: header and menus, the sky, alarms, countdown finish and "running" chips.
import { $, toast } from "./lib/dom.js";
import { KEYS, load, save, getFormat, setFormat, getHome, onOtherTab } from "./lib/store.js";
import { zonedParts, clockTime, countdownLabel, hourKind } from "./lib/time.js";
import { startRinging, stopRinging, unlockAudioOnFirstClick } from "./lib/chime.js";
import { findDueAlarm } from "./lib/alarms.js";
import { workedMs, hms } from "./lib/tracker-core.js";

const page = document.body.dataset.page;
unlockAudioOnFirstClick();

/* ---------- 12h / 24h and theme ---------- */
const formatBtns = document.querySelectorAll("[data-format]");
function paintFormat() {
  formatBtns.forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.format) === getFormat())));
}
formatBtns.forEach((b) => b.addEventListener("click", () => setFormat(Number(b.dataset.format))));
window.addEventListener("dca:format", paintFormat);
onOtherTab(KEYS.format, () => window.dispatchEvent(new CustomEvent("dca:format")));
paintFormat();

$("theme-btn").addEventListener("click", () => {
  const root = document.documentElement;
  const isDark = root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
  root.dataset.theme = isDark ? "light" : "dark";
  try { localStorage.setItem(KEYS.theme, root.dataset.theme); } catch { /* not saved */ }
});

/* ---------- Ring banner (alarms and countdown), shared between tabs ---------- */
const RING_LIMIT = 5 * 60 * 1000;
const banner = $("ring-banner");
const getState = () => ({ fired: [], snoozes: {}, ringing: null, lastCheck: 0, ...load(KEYS.alarmState, {}) });

function paintBanner() {
  const { ringing } = getState();
  const active = ringing && Date.now() - ringing.at < RING_LIMIT;
  banner.hidden = !active;
  if (!active) return stopRinging();
  $("ring-text").textContent = ringing.text;
  $("ring-snooze").hidden = !ringing.alarmId;
}
function ring(entry, mutate) {
  const s = getState();
  mutate(s);
  s.ringing = { ...entry, at: Date.now() };
  save(KEYS.alarmState, s);
  paintBanner();
  startRinging(entry.alarmId ? RING_LIMIT : 30000);
  if ("Notification" in window && Notification.permission === "granted" && document.hidden) {
    try { new Notification("DigitalClockApp", { body: entry.text, tag: "dca-ring" }); } catch { /* not allowed on some phones */ }
  }
}
function endRing(snooze) {
  const s = getState();
  if (snooze && s.ringing && s.ringing.alarmId) {
    s.snoozes[s.ringing.alarmId] = Date.now() + 5 * 60 * 1000;
    toast("Snoozed for 5 minutes.");
  }
  s.ringing = null;
  save(KEYS.alarmState, s);
  paintBanner();
}
$("ring-snooze").addEventListener("click", () => endRing(true));
$("ring-dismiss").addEventListener("click", () => endRing(false));
onOtherTab(KEYS.alarmState, paintBanner);

function checkAlarms(now) {
  const alarms = load(KEYS.alarms, []);
  if (!Array.isArray(alarms) || !alarms.length) return;
  const state = getState();
  const home = getHome();
  const due = findDueAlarm(alarms, state, home.zone, now);
  if (!due) {
    // Saving once a minute is enough to catch up after a pause.
    if (now - state.lastCheck > 30000) save(KEYS.alarmState, { ...state, lastCheck: now });
    return;
  }
  const { alarm } = due;
  if (!due.snoozed && !(alarm.repeatDays || []).length) {
    alarm.enabled = false;
    save(KEYS.alarms, alarms);
    window.dispatchEvent(new CustomEvent("dca:alarms"));
  }
  const p = zonedParts(now, home.zone);
  const time = due.snoozed ? clockTime(p.hour, p.minute, getFormat()) : clockTime(alarm.hour, alarm.minute, getFormat());
  ring({ alarmId: alarm.id, text: `${alarm.label || "Alarm"}, ${time} in ${home.name}` }, (s) => {
    delete s.snoozes[alarm.id];
    s.fired = [...s.fired, due.key].slice(-20);
    s.lastCheck = now;
  });
}

function checkCountdown(now) {
  const cd = load(KEYS.countdown, null);
  if (!cd || !cd.endAt || now < cd.endAt) return;
  const late = now - cd.endAt;
  save(KEYS.countdown, { ...cd, endAt: 0, remainingMs: 0, finishedAt: cd.endAt });
  window.dispatchEvent(new CustomEvent("dca:countdown"));
  if (late < 60 * 60 * 1000) ring({ text: `${cd.title || "Countdown"} is done` }, () => {});
}

/* ---------- Chips and sky ---------- */
function paintChips(now) {
  const tracker = load(KEYS.tracker, null);
  const active = tracker && tracker.active;
  $("tracker-chip").hidden = !active || page === "tracker";
  if (active) {
    $("tracker-chip-time").textContent = hms(workedMs(active, now));
    $("tracker-chip").classList.toggle("is-paused", Boolean(active.breakStart));
  }
  const cd = load(KEYS.countdown, null);
  const running = cd && cd.endAt > now;
  $("countdown-chip").hidden = !running || page === "countdown";
  if (running) $("countdown-chip-time").textContent = countdownLabel(cd.endAt - now);
}
/** Moves the sky with the clock. The script in <head> does the same before the first paint. */
function paintSky(now) {
  const d = new Date(now);
  const hour = d.getHours() + d.getMinutes() / 60;
  const orb = ((hour + 18) % 12) / 12; // 0 rises at 6, 1 sets twelve hours later: the sun by day, the moon by night
  const root = document.documentElement;
  root.dataset.sky = hourKind(hour);
  root.style.setProperty("--orb", orb.toFixed(3));
  root.style.setProperty("--orb-up", Math.sin(orb * Math.PI).toFixed(3));
}

let lastSky = 0;
function tick() {
  const now = Date.now();
  checkCountdown(now);
  checkAlarms(now);
  paintChips(now);
  if (now - lastSky > 60000) { paintSky(now); lastSky = now; }
}
paintBanner();
if (!banner.hidden) startRinging(30000);
tick();
setInterval(tick, 1000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) tick(); });

/* ---------- Manual ad units, only when slot IDs are set ---------- */
document.querySelectorAll("ins.adsbygoogle").forEach(() => {
  try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch { /* ad blocker */ }
});

/* ---------- Menus ---------- */
const header = $("site-header");
const menus = [$("menu-btn"), $("clocks-btn")];
const openMenu = (btn, open) => {
  if (open) header.classList.add("menus-used");
  btn.setAttribute("aria-expanded", String(open));
  if (btn.id === "menu-btn") header.classList.toggle("is-open", open);
};
menus.forEach((btn) => btn.addEventListener("click", () => openMenu(btn, btn.getAttribute("aria-expanded") !== "true")));
document.addEventListener("pointerdown", (e) => {
  if (!header.contains(e.target)) openMenu(menus[0], false);
  if (!e.target.closest(".has-drop")) openMenu(menus[1], false);
});
header.addEventListener("focusout", (e) => {
  if (e.relatedTarget && !e.relatedTarget.closest(".has-drop")) openMenu(menus[1], false);
  if (e.relatedTarget && !header.contains(e.relatedTarget)) openMenu(menus[0], false);
});
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  const btn = [...menus].reverse().find((b) => b.getAttribute("aria-expanded") === "true");
  if (!btn) return;
  openMenu(btn, false);
  if (btn.offsetParent) btn.focus();
});

/* The header is see-through over the sky and turns solid once you scroll. */
const stick = () => header.classList.toggle("is-stuck", scrollY > 24);
addEventListener("scroll", stick, { passive: true });
stick();
