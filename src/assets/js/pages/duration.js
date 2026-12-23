// Time duration calculator: from one time to another. Nothing is saved or sent.
import { $, toast, copyText, selectOnFocus, track } from "../lib/dom.js";
import { getFormat, deviceZone } from "../lib/store.js";
import { parseBreak } from "../lib/hours.js";
import { parseTime, between, daysText, lengthText, inUnits } from "../lib/duration.js";
import { showLength } from "../lib/calc-panel.js";
import { clockTime, zonedParts, shiftDate, isRealDate, shortDate, parseDate } from "../lib/time.js";

const HALF = 43200, DAY = 86400;
const zone = deviceZone();
const side = (id, value) => ({ input: $(`d-${id}`), date: $(`d-${id}-date`), half: document.querySelector(`[data-half="${id}"]`), value });
const ends = { start: side("start", 9 * 3600), end: side("end", 17 * 3600) }; // seconds after midnight, null when it cannot be read
const brk = $("d-break"), dates = $("d-dates");

const clock = (sec) => clockTime(Math.floor(sec / 3600), Math.floor(sec / 60) % 60, getFormat(), sec % 60 || undefined);
const today = () => zonedParts(Date.now(), zone).dateStr;
const dayText = (str) => { const p = parseDate(str); return shortDate({ ...p, weekday: new Date(Date.UTC(p.year, p.month - 1, p.day)).getUTCDay() }); };

/* ---------- The answer ---------- */
let line = ""; // the sentence under the total, also used for copying
function update(quiet) {
  const { start, end } = ends;
  const pause = parseBreak(brk.value);
  brk.toggleAttribute("aria-invalid", pause === null);
  const dated = dates.checked;
  const missing = dated && ![start, end].every((x) => isRealDate(x.date.value));
  for (const x of [start, end]) {
    x.half.hidden = x.value === null || getFormat() === 24;
    if (x.value !== null) x.half.textContent = x.value >= HALF ? "pm" : "am";
  }
  for (const [name, x] of [["Start", start], ["End", end]]) x.half.setAttribute("aria-label", `${name} is ${x.half.textContent}. Switch to ${x.half.textContent === "am" ? "pm" : "am"}`);

  let error = start.value === null || end.value === null ? "Type a time like 9, 930 or 5:30 pm." : pause === null ? "Type the break in minutes, like 30." : missing ? "Pick both dates." : "";
  const span = error ? null : between({ start: start.value, end: end.value, brk: pause, zone, ...(dated ? { startDate: start.date.value, endDate: end.date.value } : {}) });
  error ||= span.error;
  $("calc-error").textContent = error;
  $("calc-copy").disabled = Boolean(error);
  if (error) return; // the last good answer stays
  const day = (x) => (dated ? `${dayText(x.date.value)}, ` : "");
  line = `${day(start)}${clock(start.value)} to ${day(end)}${clock(end.value)}${span.nextDay ? " the next day" : ""}${pause ? `, less a ${pause}-minute break` : ""}`;
  const moved = Math.abs(span.jump);
  showLength(span.length, [
    line,
    span.length >= DAY * 1000 ? `. That is ${daysText(span.length)}` : "",
    moved ? `. The clocks go ${span.jump > 0 ? "forward" : "back"} ${moved === 60 ? "1 hour" : `${moved} minutes`} in between, and that is counted` : "",
    !dated && !span.length && !pause ? ". For a full day, add dates" : ""
  ].join(""), quiet ? undefined : "");
}
let counted = false;
function count() { // tells us that the calculator was used, never what was typed
  if (counted) return;
  counted = true;
  track("time_calculated", { mode: "between" });
}

/* ---------- Typing ---------- */
function show(x) {
  if (x.value === null) return;
  x.input.value = x.input.dataset.text = clock(x.value).split(" ")[0];
  x.input.removeAttribute("aria-invalid");
}
function read(x) {
  const text = x.input.value.trim(), h24 = getFormat() === 24;
  const value = parseTime(text, { h24, end: x === ends.end, after: x === ends.end ? ends.start.value : null });
  if (value === null || h24 || x.value === null || !/^[\d:. ]+$/.test(text)) return value;
  // Changing only the minutes keeps the am or pm that was there.
  return Math.floor((value % HALF) / 3600) === Math.floor((x.value % HALF) / 3600) ? (value % HALF) + (x.value >= HALF ? HALF : 0) : value;
}
for (const x of Object.values(ends)) {
  x.input.addEventListener("input", () => {
    x.input.removeAttribute("aria-invalid");
    const value = read(x);
    if (value === null) return; // half typed
    x.value = value;
    update();
  });
  x.input.addEventListener("blur", () => {
    if (x.input.value === x.input.dataset.text) return;
    x.value = read(x);
    if (x.value === null) x.input.setAttribute("aria-invalid", "true");
    show(x);
    update();
    count();
  });
  x.input.addEventListener("keydown", (e) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    if (x === ends.start) ends.end.input.focus();
    else x.input.blur();
  });
  x.half.addEventListener("click", () => { x.value = (x.value + HALF) % DAY; show(x); update(); count(); });
  x.date.addEventListener("input", () => { update(); count(); });
}
brk.addEventListener("input", () => { update(); count(); });
document.querySelectorAll("[data-now]").forEach((btn) => btn.addEventListener("click", () => {
  const x = ends[btn.dataset.now], p = zonedParts(Date.now(), zone);
  x.value = p.hour * 3600 + p.minute * 60;
  if (dates.checked) x.date.value = p.dateStr;
  show(x);
  update();
  count();
}));
dates.addEventListener("change", () => {
  const { start, end } = ends;
  for (const x of [start, end]) x.date.hidden = !dates.checked;
  if (dates.checked && !start.date.value) {
    start.date.value = today();
    end.date.value = start.value !== null && end.value !== null && end.value < start.value ? shiftDate(today(), 1) : today();
  }
  update();
});
$("calc-copy").addEventListener("click", async () => {
  const { length } = between({ start: ends.start.value, end: ends.end.value, brk: parseBreak(brk.value), zone, ...(dates.checked ? { startDate: ends.start.date.value, endDate: ends.end.date.value } : {}) });
  toast((await copyText(`${line}: ${lengthText(length)} (${inUnits(length).hours} hours)`)) ? "Copied." : "Could not copy. Your browser blocked it.");
  track("time_copied", { mode: "between" });
});
selectOnFocus(document.querySelector(".calc"));

/* ---------- Go ---------- */
for (const x of Object.values(ends)) { // typed before this script was ready
  x.input.dataset.text = x.input.defaultValue;
  if (x.input.value !== x.input.defaultValue) x.value = read(x);
  if (document.activeElement !== x.input) show(x);
}
if (dates.checked) dates.dispatchEvent(new Event("change")); // some browsers keep a tick after a refresh
update(true);
window.addEventListener("dca:format", () => { Object.values(ends).forEach(show); update(true); });
