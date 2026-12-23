// Minutes to decimal hours and back, at the top of the minutes-to-decimal article.
import { $ } from "../lib/dom.js";
import { decimal } from "../lib/hours.js";

const boxes = { hours: $("dec-hours"), minutes: $("dec-minutes"), number: $("dec-number") };
const read = (el) => { const v = el.value.trim().replace(",", "."); return v === "" ? 0 : /^\d*\.?\d*$/.test(v) ? Number(v) : NaN; };
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

function show(total, from) {
  const ok = Number.isFinite(total) && total < 6000000;
  from.setAttribute("aria-invalid", String(!ok));
  if (!ok) { $("dec-say").textContent = "Type numbers only, like 45 or 7.75."; return; }
  const h = Math.floor(total / 60), m = total % 60;
  if (from === boxes.number) { boxes.hours.value = String(h); boxes.minutes.value = String(m); } else boxes.number.value = decimal(total);
  $("dec-say").textContent = `${h ? `${plural(h, "hour")} ` : ""}${m || !h ? plural(m, "minute") : ""}`.trim() + ` is ${decimal(total)} hours.`;
  $("dec-how").textContent = `${m} \u00f7 60 = ${decimal(m)}. It works both ways, so type in any box.`;
}
for (const el of Object.values(boxes)) {
  el.addEventListener("focus", () => el.select());
  el.addEventListener("input", () => show(Math.round(el === boxes.number ? read(el) * 60 : read(boxes.hours) * 60 + read(boxes.minutes)), el));
}
