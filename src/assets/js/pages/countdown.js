import { $, toast, track } from "../lib/dom.js";
import { KEYS, load, save, onOtherTab, getFormat, getHome } from "../lib/store.js";
import { countdownLabel, zonedParts, clockTime } from "../lib/time.js";

// core.js watches the saved end time on every page and plays the chime.
const DEFAULT = { totalMs: 1500000, remainingMs: 1500000, endAt: 0, title: "25 min focus" };
const read = () => {
  const c = { ...DEFAULT, ...(load(KEYS.countdown, null) || {}) };
  for (const k of ["totalMs", "remainingMs", "endAt"]) if (!Number.isFinite(c[k]) || c[k] < 0) c[k] = DEFAULT[k];
  return { ...c, title: String(c.title).slice(0, 50) };
};
let cd = read();
const inputs = { h: $("cd-h"), m: $("cd-m"), s: $("cd-s"), title: $("cd-title") };
const clamp = (el, max) => Math.max(0, Math.min(max, Math.floor(Number(el.value) || 0)));
const inputMs = () => (clamp(inputs.h, 99) * 3600 + clamp(inputs.m, 59) * 60 + clamp(inputs.s, 59)) * 1000;

function fillInputs() {
  const sec = Math.round(cd.totalMs / 1000);
  inputs.h.value = Math.floor(sec / 3600);
  inputs.m.value = Math.floor(sec / 60) % 60;
  inputs.s.value = sec % 60;
  inputs.title.value = cd.title;
}
function update(next, keepInputs) {
  cd = { ...cd, ...next };
  save(KEYS.countdown, cd);
  if (!keepInputs) fillInputs();
  paint();
}
function paint() {
  const now = Date.now();
  const running = cd.endAt > 0;
  const left = running ? Math.max(0, cd.endAt - now) : cd.remainingMs;
  $("cd-display").textContent = countdownLabel(left);
  $("cd-progress").style.width = `${cd.totalMs ? Math.min(100, ((cd.totalMs - left) / cd.totalMs) * 100) : 0}%`;
  $("cd-fields").disabled = running;
  const paused = !running && left > 0 && left < cd.totalMs;
  const done = !running && left === 0 && cd.totalMs > 0;
  $("cd-start").textContent = running ? "Pause" : paused ? "Resume" : "Start";
  let note = "";
  if (running) {
    const home = getHome();
    const p = zonedParts(cd.endAt, home.zone);
    note = `${cd.title || "Timer"} finishes at ${clockTime(p.hour, p.minute, getFormat(), p.second)} (${home.name})`;
  } else if (paused) note = "Paused";
  else if (done) note = "Time is up";
  if ($("cd-eta").textContent !== note) $("cd-eta").textContent = note;
  document.title = running || paused ? `${countdownLabel(left)} ${cd.title || "Countdown"}` : "Countdown Timer with Sound | DigitalClockApp";
}

document.querySelectorAll("[data-seconds]").forEach((btn) => btn.addEventListener("click", () => {
  const ms = Number(btn.dataset.seconds) * 1000;
  update({ totalMs: ms, remainingMs: ms, endAt: 0, title: btn.dataset.title });
}));
Object.values(inputs).forEach((el) => el.addEventListener("input", () => {
  if (cd.endAt) return;
  if (el === inputs.title) return update({ title: el.value.trim() }, true);
  update({ totalMs: inputMs(), remainingMs: inputMs() }, true);
}));
Object.values(inputs).forEach((el) => el.addEventListener("change", () => { if (!cd.endAt) fillInputs(); }));

$("cd-start").addEventListener("click", () => {
  if (cd.endAt) return update({ remainingMs: Math.max(0, cd.endAt - Date.now()), endAt: 0 });
  const ms = cd.remainingMs > 0 ? cd.remainingMs : inputMs();
  if (ms <= 0) return toast("Set a time longer than 0 seconds.");
  update({ totalMs: cd.remainingMs > 0 ? cd.totalMs : ms, remainingMs: ms, endAt: Date.now() + ms });
  track("countdown_start");
});
$("cd-reset").addEventListener("click", () => update({ remainingMs: cd.totalMs, endAt: 0 }));

window.addEventListener("dca:countdown", () => { cd = read(); paint(); });
window.addEventListener("dca:format", paint);
onOtherTab(KEYS.countdown, () => { cd = read(); fillInputs(); paint(); });
fillInputs();
paint();
setInterval(() => { if (cd.endAt) paint(); }, 200);
