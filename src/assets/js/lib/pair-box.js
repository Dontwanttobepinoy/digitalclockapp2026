// Runs the converter box from _includes/pair.njk. Either side can be typed in, and the other follows.
import { $ } from "./dom.js";
import { getFormat } from "./store.js";
import { wallToEpoch, isRealDate, zonedParts, pad2 } from "./time.js";
import { pairView } from "./pair.js";

export function createPairBox(places = JSON.parse($("pair").dataset.places)) {
  let [a, b] = places;
  let epoch = Date.now();
  let live = true; // follows the clock until the visitor picks a time
  const inputs = { a: $("pair-a"), b: $("pair-b") };

  function paint(editing) {
    const view = pairView(a, b, epoch, getFormat());
    for (const [id, place] of [["a", a], ["b", b]]) {
      const side = view[id];
      const value = `${pad2(side.hour)}:${pad2(side.minute)}`;
      if (inputs[id] !== editing && inputs[id].value !== value) inputs[id].value = value; // rewriting the box being typed in would lose its place
      $(`pair-${id}-letters`).textContent = side.letters === place.name ? "" : side.letters;
      $(`pair-${id}-day`).textContent = side.day;
    }
    $("pair-say").setAttribute("aria-live", live ? "off" : "polite");
    $("pair-say").textContent = view.say;
    $("pair-gap").textContent = view.gapLine;
    if ($("pair-date") !== editing) $("pair-date").value = view.a.dateStr;
    $("pair-now").disabled = live;
  }
  const minutes = (el) => { const [h, m] = el.value.split(":").map(Number); return Number.isInteger(h) && Number.isInteger(m) ? h * 60 + m : -1; };
  function edited(el, date, place, at) {
    if (at < 0 || !isRealDate(date)) return; // half typed
    live = false;
    epoch = wallToEpoch(date, at, place.zone);
    paint(el);
  }
  for (const id of ["a", "b"]) {
    const place = () => (id === "a" ? a : b);
    inputs[id].addEventListener("input", () => edited(inputs[id], zonedParts(epoch, place().zone).dateStr, place(), minutes(inputs[id])));
    inputs[id].addEventListener("blur", () => paint());
  }
  $("pair-date").addEventListener("input", (e) => { const p = zonedParts(epoch, a.zone); edited(e.target, e.target.value, a, p.hour * 60 + p.minute); });
  $("pair-date").addEventListener("blur", () => paint());
  $("pair-now").addEventListener("click", () => { live = true; epoch = Date.now(); paint(); });
  window.addEventListener("dca:format", () => paint());
  setInterval(() => {
    if (!live || document.hidden || Object.values(inputs).includes(document.activeElement) || Math.floor(Date.now() / 60000) === Math.floor(epoch / 60000)) return;
    epoch = Date.now();
    paint();
  }, 1000);
  document.addEventListener("visibilitychange", () => { if (live && !document.hidden) { epoch = Date.now(); paint(); } });
  paint();

  return {
    /** Swaps in another place on the left. The moment stays the same. */
    setFirst(place) {
      a = place;
      document.querySelector('label[for="pair-a"]').firstChild.textContent = `${a.name} `;
      $("pair-date-place").textContent = a.name;
      $("pair-more").href = `/time-zone-converter/?z=${a.zone},${b.zone}`;
      paint();
    }
  };
}
