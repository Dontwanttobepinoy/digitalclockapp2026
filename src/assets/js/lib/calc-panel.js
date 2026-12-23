// Fills the dark panel from _includes/calc-panel.njk.
import { $ } from "./dom.js";
import { lengthText, lengthWords, inUnits } from "./duration.js";

const set = (id, text) => { if ($(id).textContent !== text) $(id).textContent = text; };
let timer = 0;

/** `say` is what a screen reader hears before the total, once typing has settled. Leave it out when nothing should be read. */
export function showLength(ms, note, say) {
  const { hours, minutes, seconds } = inUnits(ms);
  set("calc-total", lengthText(ms));
  set("calc-hours", hours);
  set("calc-minutes", minutes);
  set("calc-seconds", seconds);
  set("calc-note", note);
  clearTimeout(timer);
  if (say !== undefined) timer = setTimeout(() => set("calc-say", `${say} ${lengthWords(ms)}, ${hours} hours. ${note}`), 900);
}
