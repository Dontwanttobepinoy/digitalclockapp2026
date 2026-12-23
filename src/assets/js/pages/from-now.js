// Hours from now: the time before or after a length of time, counted from now or from another moment. Nothing is saved or sent.
import { $, h, selectOnFocus, track } from "../lib/dom.js";
import { getCities, getFormat, deviceZone, onOtherTab, KEYS } from "../lib/store.js";
import { rowLength, momentView, lengthWords } from "../lib/duration.js";
import { wallToEpoch, zonedParts, isRealDate, sameZone, clockTime, shortDate, pad2, WEEKDAY_SHORT } from "../lib/time.js";

const zone = deviceZone();
const boxes = [$("n-h"), $("n-m")];
const other = $("n-other");
let direction = 1;
let sayTimer = 0;
const set = (el, text) => { if (el.textContent !== text) el.textContent = text; };

/** The moment to count from. Null while a date or time is half filled in. */
function base(now) {
  if (!other.checked) return now;
  const [hour, minute] = $("n-time").value.split(":").map(Number);
  return isRealDate($("n-date").value) && Number.isInteger(hour) && Number.isInteger(minute) ? wallToEpoch($("n-date").value, hour * 60 + minute, zone) : null;
}

function paint(say) {
  const now = Date.now(), format = getFormat();
  const length = rowLength({ h: boxes[0].value, m: boxes[1].value });
  boxes.forEach((el) => el.toggleAttribute("aria-invalid", rowLength({ h: el.value }) === null));
  const from = base(now);
  $("calc-error").textContent = length === null ? "Type numbers only, like 8 or 1.5." : from === null ? "Pick a time and a date." : "";
  document.querySelectorAll("#n-picks button").forEach((btn) => btn.setAttribute("aria-pressed", String(Number(btn.dataset.minutes) * 60000 === length)));
  if (length === null || from === null) return; // the last good answer stays

  const at = from + direction * length;
  const view = momentView(at, now, zone, format);
  const words = lengthWords(length);
  let title = !length ? "Right now it is" : direction > 0 ? `In ${words} it will be` : `${words} ago it was`;
  if (other.checked) {
    const p = zonedParts(from, zone);
    title = `${length ? `${words} ${direction > 0 ? "after" : "before"} ` : ""}${clockTime(p.hour, p.minute, format)} on ${shortDate(p)}`;
  }
  set($("n-title"), title);
  set($("n-clock"), view.clock);
  set($("n-day"), `${view.day}, ${view.date}`);
  document.querySelectorAll("#n-cities dl > div").forEach((row) => {
    const p = zonedParts(at, row.dataset.zone);
    set(row.lastElementChild, `${clockTime(p.hour, p.minute, format)}${p.dateStr === view.dateStr ? "" : ` ${WEEKDAY_SHORT[p.weekday]}`}`);
  });
  clearTimeout(sayTimer);
  if (say) sayTimer = setTimeout(() => set($("n-say"), `${title} ${view.clock}. ${view.day}, ${view.date}.`), 900);
}
function paintTable() {
  const now = Date.now(), today = zonedParts(now, zone).dateStr;
  document.querySelectorAll("#n-glance [data-minutes]").forEach((cell) => {
    const p = zonedParts(now + cell.dataset.minutes * 60000, zone);
    set(cell, `${p.dateStr === today ? "" : `${WEEKDAY_SHORT[p.weekday]} `}${clockTime(p.hour, p.minute, getFormat())}`);
  });
}
function buildCities() {
  const cities = getCities().filter((c) => !sameZone(c.zone, zone)).slice(0, 4);
  $("n-cities").hidden = !cities.length;
  $("n-cities").querySelector("dl").replaceChildren(...cities.map((c) => h("div", { data: { zone: c.zone } }, h("dt", {}, c.name), h("dd", {}))));
}

let counted = false;
function changed() {
  paint(true);
  if (counted) return;
  counted = true;
  track("time_calculated", { mode: "from_now" }); // tells us that the calculator was used, never what was typed
}

/* ---------- Typing and buttons ---------- */
boxes.forEach((el) => el.addEventListener("input", changed));
$("n-dir").addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;
  direction = Number(btn.dataset.dir);
  $("n-dir").querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
  changed();
});
$("n-picks").addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;
  const minutes = Number(btn.dataset.minutes);
  boxes[0].value = minutes >= 60 ? String(minutes / 60) : "";
  boxes[1].value = minutes % 60 ? String(minutes % 60) : "";
  changed();
});
other.addEventListener("change", () => {
  $("n-start").hidden = !other.checked;
  $("n-dir").querySelectorAll("button").forEach((b) => { b.textContent = b.dataset.dir === "1" ? (other.checked ? "After" : "From now") : other.checked ? "Before" : "Ago"; });
  if (other.checked && !$("n-date").value) {
    const p = zonedParts(Date.now(), zone);
    $("n-date").value = p.dateStr;
    $("n-time").value = `${pad2(p.hour)}:${pad2(p.minute)}`;
  }
  changed();
});
["n-time", "n-date"].forEach((id) => $(id).addEventListener("input", changed));
selectOnFocus(document.querySelector(".calc"));

/* ---------- Go ---------- */
function everything() { paint(); paintTable(); }
buildCities();
if (other.checked) other.dispatchEvent(new Event("change")); // some browsers keep a tick after a refresh
everything();
onOtherTab(KEYS.cities, () => { buildCities(); paint(); });
window.addEventListener("dca:format", everything);
let minute = Math.floor(Date.now() / 60000);
const tick = () => {
  const now = Math.floor(Date.now() / 60000);
  if (now === minute || document.hidden) return;
  minute = now;
  everything();
};
setInterval(tick, 1000);
document.addEventListener("visibilitychange", tick);
