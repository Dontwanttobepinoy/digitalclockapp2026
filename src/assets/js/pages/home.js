import { $, h, track } from "../lib/dom.js";
import { getCities, getFormat, onOtherTab, KEYS } from "../lib/store.js";
import { zonedParts, clockTime, WEEKDAY_SHORT } from "../lib/time.js";
import { createPlayer } from "../lib/player.js";
import { zonesScene, hoursScene, trackerScene } from "../lib/scenes.js";

/* ---------- Where everyone is in their day ---------- */
const list = $("day-cities");
const slider = $("day-slider");
let cities = [];

function build() {
  cities = getCities().slice(0, 4);
  list.replaceChildren(...cities.map((c) => h("li", {}, h("i", { "aria-hidden": "true" }), h("p", {}, h("strong", {}, c.name), " ", h("span", { class: "num" })))));
  paint();
}
function paint() {
  const ahead = Number(slider.value);
  const now = Date.now() + ahead * 60000;
  const homeDate = zonedParts(now, cities[0].zone).dateStr;
  cities.forEach((c, i) => {
    const p = zonedParts(now, c.zone);
    const li = list.children[i];
    li.style.setProperty("--at", ((p.hour * 60 + p.minute) / 1440).toFixed(4));
    li.querySelector("span").textContent = `${clockTime(p.hour, p.minute, getFormat())}${p.dateStr === homeDate ? "" : ` ${WEEKDAY_SHORT[p.weekday]}`}`;
  });
  const hours = Math.floor(ahead / 60), mins = ahead % 60;
  const label = ahead ? `In ${[hours && `${hours} h`, mins && `${mins} min`].filter(Boolean).join(" ")}` : "Right now";
  $("day-when").textContent = label;
  slider.setAttribute("aria-valuetext", label);
  slider.style.setProperty("--done", `${(ahead / 1440) * 100}%`);
  $("day-reset").disabled = !ahead;
}
slider.addEventListener("input", paint);
$("day-reset").addEventListener("click", () => { slider.value = "0"; paint(); });
window.addEventListener("dca:format", paint);
onOtherTab(KEYS.cities, build);
build();
setInterval(paint, 10000);

/* ---------- Explainers ---------- */
for (const [id, scene] of [["explain-zones", zonesScene], ["explain-hours", hoursScene], ["explain-tracker", trackerScene]]) {
  createPlayer($(id), scene(), () => track("explainer_play", { video: id }));
}
