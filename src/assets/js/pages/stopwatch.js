import { $, h } from "../lib/dom.js";
import { KEYS, load, save, onOtherTab } from "../lib/store.js";
import { centiseconds } from "../lib/time.js";

// Saved as "started at" plus time already counted, so it survives refreshes and closed tabs.
const read = () => {
  const s = load(KEYS.stopwatch, null) || {};
  return { startedAt: Number(s.startedAt) || 0, before: Number(s.before) || 0, laps: Array.isArray(s.laps) ? s.laps.filter(Number.isFinite) : [] };
};
let sw = read();
let raf = 0;
const elapsed = () => sw.before + (sw.startedAt ? Math.max(0, Date.now() - sw.startedAt) : 0);

function paintTime() {
  $("sw-display").textContent = centiseconds(elapsed());
  cancelAnimationFrame(raf);
  if (sw.startedAt) raf = requestAnimationFrame(paintTime);
}
function paint() {
  const running = Boolean(sw.startedAt);
  const ms = elapsed();
  $("sw-start").textContent = running ? "Pause" : ms > 0 ? "Resume" : "Start";
  $("sw-lap").disabled = !running;
  $("sw-reset").disabled = !running && ms === 0;
  paintTime();
  paintLaps();
}
function paintLaps() {
  $("sw-laps").hidden = !sw.laps.length;
  const splits = sw.laps.map((total, i) => total - (sw.laps[i - 1] || 0));
  const min = Math.min(...splits), max = Math.max(...splits);
  $("sw-laps-body").replaceChildren(...splits.map((split, i) => {
    const mark = splits.length < 2 || min === max ? "" : split === min ? "Fastest" : split === max ? "Slowest" : "";
    return h("tr", {}, h("th", { scope: "row" }, String(i + 1)), h("td", {}, centiseconds(split)), h("td", {}, centiseconds(sw.laps[i])), h("td", {}, mark ? h("span", { class: `lap-${mark.toLowerCase()}` }, mark) : ""));
  }).reverse());
}
function update(next) {
  sw = next;
  save(KEYS.stopwatch, sw);
  paint();
}
const toggle = () => update(sw.startedAt ? { ...sw, before: elapsed(), startedAt: 0 } : { ...sw, startedAt: Date.now() });
const lap = () => { if (sw.startedAt) update({ ...sw, laps: [...sw.laps, elapsed()] }); };
const reset = () => update({ startedAt: 0, before: 0, laps: [] });

$("sw-start").addEventListener("click", toggle);
$("sw-lap").addEventListener("click", lap);
$("sw-reset").addEventListener("click", reset);
document.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
  if (e.code === "Space") {
    if (e.target.closest("button, a") && !e.target.closest("#sw-start")) return; // let Space press the focused control
    e.preventDefault();
    toggle();
  } else if (e.key.toLowerCase() === "l") lap();
  else if (e.key.toLowerCase() === "r") reset();
});
// Space on the focused Start button would otherwise also fire a click on key up.
$("sw-start").addEventListener("keyup", (e) => { if (e.code === "Space") e.preventDefault(); });
onOtherTab(KEYS.stopwatch, () => { sw = read(); paint(); });
paint();
