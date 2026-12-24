// New Year countdown: midnight in a chosen city, and the order the world gets there.
import { $, h, toast, copyText, track } from "../lib/dom.js";
import { getCities, getFormat, deviceZone } from "../lib/store.js";
import { cityIndex } from "../lib/cities.js";
import { setupFullScreen } from "../lib/full-screen.js";
import { fireworks } from "../lib/fireworks.js";
import { newYearIn, timeLeft, roughly } from "../lib/new-year.js";
import { parseCityParam, cityParam, readableQuery } from "../lib/share.js";
import { zonedParts, clockTime, shortDate, hourKind, isValidZone, sameZone, pad2, WEEKDAY_LONG, MONTH_LONG } from "../lib/time.js";

const stage = $("ny-stage");
const select = $("ny-select");
const cells = [...$("ny-digits").children];
const rows = [...document.querySelectorAll("#ny-order [data-at]")].map((el) => ({ el, at: Number(el.dataset.at), names: el.cells[0].firstChild.textContent, note: el.cells[0].lastElementChild, clock: el.cells[1] }));

const here = { name: "Where I am", zone: deviceZone() };
const shared = parseCityParam(new URLSearchParams(location.search).get("z"), isValidZone)?.[0];
const all = cityIndex().slice().sort((a, b) => a.name.localeCompare(b.name));
const same = (a, b) => a === b || (a.name === b.name && a.zone === b.zone);
const quick = [here, ...(shared ? [shared] : []), ...getCities().filter((c) => !sameZone(c.zone, here.zone) && !(shared && same(c, shared)))].slice(0, 5);
let city = shared || here;
let wasDay = null; // null until this city has been shown once
let minute = "";

const inCity = () => (city === here ? "where you are" : `in ${city.name}`);
const longWhen = (at, zone) => {
  const p = zonedParts(at, zone);
  return `${WEEKDAY_LONG[p.weekday]}, ${MONTH_LONG[p.month - 1]} ${p.day}, ${clockTime(p.hour, p.minute, getFormat())}`;
};

/* ---------- The countdown ---------- */
function paint() {
  const now = Date.now();
  const target = newYearIn(city.zone, now);
  const left = timeLeft(target.at - now);
  stage.dataset.sky = hourKind(zonedParts(now, city.zone).hour);
  $("ny-title").textContent = target.isDay ? `It is ${target.year} ${inCity()}` : `Countdown to ${target.year} ${inCity()}`;
  $("ny-digits").hidden = target.isDay;
  $("ny-happy").hidden = !target.isDay;
  if (!target.isDay) {
    $("ny-digits").dataset.n = left[0][0] > 99 ? 5 : left.length; // sets the size of the numbers
    cells.forEach((cell, i) => {
      const part = left[i - (cells.length - left.length)];
      cell.hidden = !part;
      if (!part) return;
      cell.firstElementChild.textContent = part === left[0] ? part[0] : pad2(part[0]);
      cell.lastElementChild.textContent = part[1];
    });
  }
  if (target.isDay && wasDay !== true) fireworks($("ny-sparks"), wasDay === null ? 7000 : 25000);
  wasDay = target.isDay;

  const key = `${Math.floor(now / 60000)}|${target.isDay}|${city.name}|${city.zone}|${getFormat()}`;
  if (key !== minute) { minute = key; paintSlow(now, target); }
}
/** The parts that change once a minute at most. */
function paintSlow(now, target) {
  const next = rows.find((r) => r.at > now);
  const elsewhere = city !== here && !sameZone(city.zone, here.zone);
  // The page is built for one year. On January 2 a city can already be counting to the next one.
  for (const [el, text] of [[document.querySelector("h1"), "textContent"], [document, "title"]]) el[text] = el[text].replace(/\d{4}/, target.year);
  $("ny-when").textContent = !target.isDay ? `${longWhen(target.at, city.zone)}${city === here ? "" : ` in ${city.name}`}`
    : next ? `Next: ${next.names}, in ${roughly(next.at - now)}` : "";
  $("ny-you").textContent = !target.isDay && elsewhere ? `${longWhen(target.at, here.zone)} where you are` : "";
  const mine = newYearIn(here.zone, now).at;
  for (const r of rows) {
    const p = zonedParts(r.at, here.zone);
    r.clock.textContent = `${shortDate(p)}, ${clockTime(p.hour, p.minute, getFormat())}`;
    r.el.className = r.at <= now ? "is-past" : r === next ? "is-next" : "";
    r.note.textContent = [r.at === mine && "Your midnight", r.at <= now ? "Celebrated" : r === next && `Next, in ${roughly(r.at - now)}`].filter(Boolean).join(". ");
  }
}
function loop() {
  paint();
  setTimeout(loop, 1000 - (Date.now() % 1000) + 5);
}

/* ---------- Choosing a city ---------- */
/** The visitor's own choice. Phones share the main address if the page names one, so from here on it does not. */
function pick(c) {
  document.querySelector('link[rel="canonical"]')?.remove();
  choose(c);
}
function choose(c) {
  city = c;
  wasDay = null;
  $("ny-pills").replaceChildren(...quick.map((q) => h("button", { type: "button", "aria-pressed": String(same(q, city)), onclick: () => pick(q) }, q.name)));
  const at = all.findIndex((x) => same(x, city));
  select.value = city === here ? "here" : at >= 0 ? String(at) : "other";
  // The two addresses in the page file. A link to a chosen city uses the second.
  history.replaceState(null, "", city === here ? "/new-year-countdown/" : `/midnight/?${readableQuery({ z: cityParam([city]) })}`);
  paint();
}
select.replaceChildren(h("option", { value: "here" }, "Where I am"), ...all.map((c, i) => h("option", { value: String(i) }, `${c.name}, ${c.region}`)));
if (shared && !all.some((c) => same(c, shared))) select.prepend(h("option", { value: "other" }, shared.name));
select.addEventListener("change", () => pick(select.value === "here" ? here : all[Number(select.value)] || shared));

/* ---------- Sharing ---------- */
const canShare = typeof navigator.share === "function" && matchMedia("(pointer: coarse)").matches;
if (canShare) $("ny-share").textContent = "Share";
$("ny-share").addEventListener("click", async () => {
  const url = location.href;
  track("new_year_share", { method: canShare ? "share" : "copy" });
  if (canShare) {
    try { await navigator.share({ title: $("ny-title").textContent, url }); return; }
    catch (e) { if (e.name === "AbortError") return; } // closed without sharing
  }
  toast((await copyText(url)) ? "Link copied. Everyone who opens it sees their own time." : "Could not copy. Your browser blocked it.");
});

setupFullScreen(stage, $("ny-full"), $("ny-exit"));
$("ny-clock").textContent = "Your time";
$("ny-note").textContent = "on your own clock";
choose(city);
loop();
window.addEventListener("dca:format", paint);
document.addEventListener("visibilitychange", () => { if (!document.hidden) paint(); });
