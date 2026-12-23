// Overtime calculator: a rate, the hours and how much overtime pays. Nothing is saved or sent.
import { $ } from "../lib/dom.js";
import { parseHours, parseMoney, overtimePay, emptyCard } from "../lib/hours.js";
import { durationText } from "../lib/time.js";
import { deviceZone } from "../lib/store.js";
import { CURRENCIES, money } from "../lib/tracker-core.js";

const HOURS = "Type hours like 5, 5.5 or 5:30.";
const MONEY = "Type a number, like 20 or 20.50.";
const times = $("ot-times");
const fields = [["rate", $("ot-rate"), parseMoney, MONEY], ["regular", $("ot-regular"), parseHours, HOURS], ["overtime", $("ot-over"), parseHours, HOURS], ["own", $("ot-own"), parseMoney, "Type a number, like 1.75."]];
let sayTimer = 0;

function render() {
  const own = times.value === "own";
  $("ot-own-wrap").hidden = !own;
  const values = {};
  let error = "";
  for (const [key, el, parse, hint] of fields) {
    values[key] = el.value.trim() ? parse(el.value) : 0;
    const wrong = values[key] === null && (key !== "own" || own);
    el.toggleAttribute("aria-invalid", wrong);
    if (wrong) error ||= hint;
  }
  $("ot-error").textContent = error;
  if (error) return; // the last good answer stays
  const pay = overtimePay({ ...values, times: own ? values.own : Number(times.value) });
  const show = (n) => money(n, $("ot-currency").value);
  const rate = money(pay.rate, $("ot-currency").value, 4);
  $("ot-r-rate").textContent = rate;
  $("ot-t-regular").textContent = `Regular pay, ${durationText(values.regular)}`;
  $("ot-r-regular").textContent = show(pay.regularPay);
  $("ot-t-over").textContent = `Overtime pay, ${durationText(values.overtime)}`;
  $("ot-r-over").textContent = show(pay.pay);
  $("ot-r-total").textContent = show(pay.total);
  $("ot-extra").textContent = pay.extra > 0 ? `Overtime adds ${show(pay.extra)} on top of your normal rate.` : "Fill in your rate and overtime hours to see what overtime adds.";
  clearTimeout(sayTimer);
  sayTimer = setTimeout(() => { $("ot-say").textContent = `Overtime rate ${rate} an hour. Overtime pay ${show(pay.pay)}. Total ${show(pay.total)}.`; }, 900);
}

const local = emptyCard(deviceZone());
$("ot-currency").replaceChildren(...CURRENCIES.map((c) => new Option(c, c)));
$("ot-currency").value = local.currency;
if (local.currency === "PHP") { // a working day in the Philippines, in place of the US week in the page
  $("ot-rate").value = "100";
  $("ot-regular").value = "8";
  $("ot-over").value = "2";
  times.value = "1.25";
}
fields.forEach(([, el]) => { el.addEventListener("input", render); el.addEventListener("focus", () => el.select()); });
$("ot-currency").addEventListener("change", render);
times.addEventListener("change", render);
render();
clearTimeout(sayTimer); // nothing to announce before the first change
