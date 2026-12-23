// Philippine time: a live Manila clock, and the converter box with a choice of places on the left.
import { $ } from "../lib/dom.js";
import { createPairBox } from "../lib/pair-box.js";
import { getFormat, deviceZone } from "../lib/store.js";
import { zonedParts, clockTime, offsetMinutes, WEEKDAY_LONG, MONTH_LONG } from "../lib/time.js";

/* ---------- The clock ---------- */
function tick() {
  const p = zonedParts(Date.now(), "Asia/Manila");
  $("ph-time").textContent = clockTime(p.hour, p.minute, getFormat(), p.second);
  $("ph-date").textContent = `${WEEKDAY_LONG[p.weekday]}, ${MONTH_LONG[p.month - 1]} ${p.day} in the Philippines`;
}
tick();
setInterval(() => { if (!document.hidden) tick(); }, 1000);
document.addEventListener("visibilitychange", tick);
window.addEventListener("dca:format", tick);

/* ---------- The converter ---------- */
const box = createPairBox();
const select = $("ph-from");
const options = [...select.options];
const year = new Date().getFullYear();
const seasons = [Date.UTC(year, 0, 15), Date.UTC(year, 6, 15)];
const clocks = (zone) => seasons.map((at) => offsetMinutes(at, zone)).join();
const show = () => {
  const { value, dataset } = select.selectedOptions[0];
  box.setFirst({ name: value, zone: dataset.zone, short: dataset.short.split(",") });
};
// Start with the place that keeps the visitor's own time. In the Philippines, New York stays: it is what most people there ask about.
const mine = clocks(deviceZone());
const own = deviceZone() !== "Asia/Manila" && options.find((o) => clocks(o.dataset.zone) === mine);
if (own) { select.value = own.value; show(); } else select.value = "New York";
select.addEventListener("change", show);
