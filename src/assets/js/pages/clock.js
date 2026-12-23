import { $, h } from "../lib/dom.js";
import { getCities, getFormat, onOtherTab, KEYS } from "../lib/store.js";
import { cityIndex } from "../lib/cities.js";
import { zonedParts, offsetMinutes, utcLabel, isValidZone, pad2, hourKind, WEEKDAY_LONG, MONTH_LONG } from "../lib/time.js";

let cities = getCities();
let current = { name: cities[0].name, zone: cities[0].zone };
let seconds = true;
let wakeLock = null;
const stage = $("clock-stage");
const select = $("clock-select");
const valueOf = (c) => `${c.name}|${c.zone}`;

select.append(...cityIndex().slice().sort((a, b) => a.name.localeCompare(b.name)).map((c) => h("option", { value: valueOf(c) }, `${c.name} (${c.zone})`)));

function choose(city) {
  current = { name: city.name, zone: city.zone };
  $("clock-pills").replaceChildren(...cities.map((c) => h("button", { type: "button", "aria-pressed": String(valueOf(c) === valueOf(current)), onclick: () => choose(c) }, c.name)));
  if (![...select.options].some((o) => o.value === valueOf(current))) select.prepend(h("option", { value: valueOf(current) }, `${current.name} (${current.zone})`));
  select.value = valueOf(current);
  paint();
}
function paint() {
  const now = Date.now();
  const p = zonedParts(now, current.zone);
  const f = getFormat();
  stage.dataset.sky = hourKind(p.hour);
  $("clock-city").textContent = current.name;
  $("clock-hm").textContent = `${f === 24 ? pad2(p.hour) : p.hour % 12 || 12}:${pad2(p.minute)}`;
  $("clock-sec").textContent = seconds ? `:${pad2(p.second)}` : "";
  $("clock-mer").textContent = f === 24 ? "" : p.hour >= 12 ? "pm" : "am";
  $("clock-date").textContent = `${WEEKDAY_LONG[p.weekday]}, ${MONTH_LONG[p.month - 1]} ${p.day}, ${p.year}`;
  $("clock-zone").textContent = current.zone.replace(/_/g, " ");
  $("clock-offset").textContent = utcLabel(offsetMinutes(now, current.zone));
}
/** Repaints right as each second changes. */
function loop() {
  paint();
  setTimeout(loop, 1000 - (Date.now() % 1000) + 5);
}

select.addEventListener("change", () => {
  const [name, zone] = select.value.split("|");
  if (isValidZone(zone)) choose({ name, zone });
});
$("clock-seconds").addEventListener("click", (e) => {
  seconds = !seconds;
  e.target.textContent = seconds ? "Hide seconds" : "Show seconds";
  stage.classList.toggle("no-seconds", !seconds);
  paint();
});

async function keepAwake(on) {
  try {
    if (on && "wakeLock" in navigator) wakeLock = await navigator.wakeLock.request("screen");
    else if (wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch { /* the device may refuse, for example on low battery */ }
}
function enter() {
  const fallback = () => stage.classList.add("is-full"); // iPhones cannot full-screen a page element
  if (stage.requestFullscreen) stage.requestFullscreen().catch(fallback);
  else fallback();
  keepAwake(true);
}
function exit() {
  stage.classList.remove("is-full");
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  keepAwake(false);
}
$("clock-full").addEventListener("click", enter);
$("clock-exit").addEventListener("click", exit);
document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement) keepAwake(false); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && stage.classList.contains("is-full")) exit(); });
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && (document.fullscreenElement || stage.classList.contains("is-full"))) keepAwake(true);
});

window.addEventListener("dca:format", paint);
onOtherTab(KEYS.cities, () => { cities = getCities(); choose(current); });
choose(current);
loop();
