import { $, h, toast, download, copyText, track } from "../lib/dom.js";
import { KEYS, load, getCities, getHome, saveCities, getFormat, onOtherTab, deviceZone } from "../lib/store.js";
import { searchCities, searchOnline, regionOf } from "../lib/cities.js";
import {
  MONTH_SHORT, MONTH_LONG, WEEKDAY_SHORT, zonedParts, slotToEpoch, offsetMinutes, relativeLabel, clockTime,
  shortDate, longDate, slotDuration, shiftDate, parseDate, isRealDate, isValidZone, pad2, dateStr, hourKind, sameZone, zoneName } from "../lib/time.js";
import { parseCityParam, cityParam, readableQuery, icsEvent, utcStamp } from "../lib/share.js";

const SLOTS = 48;
const narrow = matchMedia("(max-width: 1023px)");
const rowsEl = $("rows");

const PAGE = "/time-zone-converter/", SHARED = "/meet/"; // the two addresses in the page file; links to share use the second
const params = new URLSearchParams(location.search);
const sharedCities = parseCityParam(params.get("z"), isValidZone)?.map((c) => ({ ...c, region: c.region || regionOf(c.name, c.zone) }));
const view = {
  cities: sharedCities || getCities(),
  shared: Boolean(sharedCities), // viewing someone's link: do not touch the visitor's own list
  link: null,     // the moment in that link, and the reader's own city: { from, to, me }
  date: "",
  sel: null,      // { start, end } in half-hour slots, inclusive
  anchor: null,   // first tap of a two-tap selection
  hover: null,
  drag: null,
  now: Date.now(),
  minute: ""
};
const homeZone = () => view.cities[0].zone;
const today = () => zonedParts(Date.now(), homeZone()).dateStr;
const time = (p) => clockTime(p.hour, p.minute, getFormat());
const persist = () => { if (!view.shared && !saveCities(view.cities)) toast("Your browser would not save your cities."); };
const selTimes = () => ({ from: slotToEpoch(view.date, view.sel.start, homeZone()), to: slotToEpoch(view.date, view.sel.end + 1, homeZone()) });

view.date = isRealDate(params.get("date")) ? params.get("date") : today();
{
  const start = Number(params.get("start") ?? NaN);
  const dur = Number(params.get("dur") ?? NaN);
  if (Number.isInteger(start) && Number.isInteger(dur) && start >= 0 && start < SLOTS && dur >= 1) view.sel = { start, end: start + Math.min(SLOTS, dur) - 1 };
}
// Someone who opens a meeting link wants to know when it is for them, so their own city joins the list.
if (view.shared && view.sel) {
  const zone = deviceZone();
  const home = getHome();
  let me = view.cities.find((c) => sameZone(c.zone, zone));
  if (!me) {
    me = { ...(sameZone(home.zone, zone) ? home : { name: zoneName(zone), zone }) };
    me.region = regionOf(me.name, zone) || me.region || "";
    view.cities.splice(1, 0, me);
  }
  view.link = { ...selTimes(), me };
}

/* ---------- Rows ---------- */

function renderRows() {
  const columns = Array.from({ length: 24 }, (_, col) => slotToEpoch(view.date, col * 2, homeZone()));
  rowsEl.replaceChildren(...view.cities.map((city, i) => buildRow(city, i, columns)), h("div", { class: "track-overlay", "aria-hidden": "true" }));
  renderReadouts();
  renderLayers();
}

function buildRow(city, i, columns) {
  const action = (label, title, disabled, run, cls = "") => h("button", { type: "button", class: `row-btn ${cls}`, title, "aria-label": `${title}: ${city.name}`, disabled, onclick: run }, label);
  const h24 = getFormat() === 24;
  let prev = "";
  const tiles = columns.map((epoch, col) => {
    const p = zonedParts(epoch, city.zone);
    const newDay = p.dateStr !== prev;
    const rollover = newDay && col > 0;
    prev = p.dateStr;
    const label = rollover || p.hour === 0
      ? [h("b", {}, String(p.day)), h("small", {}, MONTH_SHORT[p.month - 1])]
      : [h("b", {}, `${h24 ? pad2(p.hour) : p.hour % 12 || 12}${p.minute ? `:${pad2(p.minute)}` : ""}`), h24 ? null : h("small", {}, p.hour >= 12 ? "pm" : "am")];
    return h("div", { class: `tile ${hourKind(p.hour)}${rollover ? " new-day" : ""}` }, newDay ? h("span", { class: "day-flag" }, WEEKDAY_SHORT[p.weekday]) : null, ...label);
  });
  const slider = i === 0 ? {
    tabindex: "0", role: "slider", "aria-label": "Meeting slot. Arrow keys move it, Shift with arrow keys changes its length.",
    "aria-valuemin": "0", "aria-valuemax": String(SLOTS - 1)
  } : { "aria-hidden": "true" };
  const place = [city.region, city.zone.replace(/_/g, " ")].filter(Boolean).join(", ");
  return h("article", { class: "city-row", data: { row: String(i) }, "aria-label": city.name },
    h("div", { class: "city-meta" },
      h("div", { class: "city-id" }, h("h2", {}, city.name, " ", city === view.link?.me ? [h("span", { class: "you-tag" }, "You"), " "] : null, h("span", { class: "offset num" })), h("p", { title: place }, place)),
      h("p", { class: "city-now" }, h("strong", { class: "num city-time" }), h("span", { class: "city-date" })),
      h("div", { class: "city-actions" },
        i === 0 ? h("span", { class: "home-tag" }, "Home city") : action("Set as home", "Set as home city", false, () => setHome(i)),
        action("\u2191", "Move up", i === 0, () => move(i, -1)),
        action("\u2193", "Move down", i === view.cities.length - 1, () => move(i, 1)),
        action("\u00d7", "Remove", view.cities.length <= 1, () => removeCity(i), "danger"))),
    h("div", { class: "track num", ...slider }, tiles, h("div", { class: "row-overlay", "aria-hidden": "true" })));
}

function renderReadouts() {
  const ref = view.sel ? selTimes().from : view.hover !== null ? slotToEpoch(view.date, view.hover, homeZone()) : view.now;
  const homeOffset = offsetMinutes(ref, homeZone());
  const homeDate = zonedParts(ref, homeZone()).dateStr;
  rowsEl.querySelectorAll(".city-row").forEach((row, i) => {
    const city = view.cities[i];
    const p = zonedParts(ref, city.zone);
    row.querySelector(".city-time").textContent = view.sel ? `${time(p)} \u2013 ${time(zonedParts(selTimes().to, city.zone))}` : time(p);
    const date = row.querySelector(".city-date");
    date.textContent = shortDate(p);
    date.classList.toggle("other-day", p.dateStr !== homeDate);
    row.querySelector(".offset").textContent = i === 0 ? "" : relativeLabel(offsetMinutes(ref, city.zone) - homeOffset);
  });
  const slider = rowsEl.querySelector('[role="slider"]');
  slider.setAttribute("aria-valuenow", String(view.sel ? view.sel.start : 0));
  slider.setAttribute("aria-valuetext", view.sel ? `${selText()}, ${slotDuration(view.sel.end - view.sel.start + 1)}` : "No slot picked. Press Enter to pick one.");
}
const selText = () => {
  const { from, to } = selTimes();
  const a = zonedParts(from, homeZone());
  return `${view.cities[0].name}: ${shortDate(a)}, ${time(a)} \u2013 ${time(zonedParts(to, homeZone()))}`;
};

/** Draws the "now" line, hover column and selection frame. Phones show 12 hours per line, so everything can split in two. */
function renderLayers() {
  const perLine = narrow.matches ? SLOTS / 2 : SLOTS;
  const lines = narrow.matches ? [0, 1] : [0];
  const pct = (n) => `${(n / perLine) * 100}%`;
  const box = (cls, from, to, line, extra = {}, ...kids) => {
    const el = h("div", { class: `${cls} line-${line}`, ...extra }, ...kids);
    el.style.left = pct(from - line * perLine);
    el.style.width = pct(to - from);
    return el;
  };
  const build = () => {
    const out = [];
    const p = zonedParts(view.now, homeZone());
    if (p.dateStr === view.date) {
      const at = (p.hour * 60 + p.minute) / 30;
      const line = Math.floor(at / perLine);
      out.push(box("now-line", at, at, line));
    }
    if (view.hover !== null && !view.sel && !narrow.matches) out.push(box("hover-col", view.hover, view.hover + 1, 0));
    if (view.sel) {
      const { start, end } = view.sel;
      for (const line of lines) {
        const lo = line * perLine, hi = lo + perLine;
        const from = Math.max(start, lo), to = Math.min(end + 1, hi);
        if (from >= to) { out.push(box("dim", lo, hi, line)); continue; }
        out.push(box("dim", lo, from, line), box("dim", to, hi, line));
        out.push(box("frame", from, to, line, { data: { handle: "move" } },
          start >= lo ? h("i", { class: "grip left", data: { handle: "left" } }) : null,
          end < hi ? h("i", { class: "grip right", data: { handle: "right" } }) : null));
      }
    }
    return out;
  };
  const wide = rowsEl.querySelector(".track-overlay");
  if (wide) wide.replaceChildren(...(narrow.matches ? [] : build()));
  rowsEl.querySelectorAll(".row-overlay").forEach((el) => el.replaceChildren(...(narrow.matches ? build() : [])));
}

function renderSelection() {
  renderLayers();
  renderReadouts();
  $("export-bar").hidden = !view.sel;
  if (view.sel) {
    $("sel-duration").textContent = slotDuration(view.sel.end - view.sel.start + 1);
    $("sel-text").textContent = selText();
  }
}
function select(sel, anchor = null) {
  view.sel = sel;
  view.anchor = anchor;
  view.hover = null;
  renderSelection();
}
function clearSelection() {
  select(null);
  if (location.search && !view.shared) history.replaceState(null, "", PAGE);
}

/* ---------- Pointer: drag to select, slide, resize, or tap twice ---------- */
function slotAt(x, y, row) {
  const el = rowsEl.querySelectorAll(".track")[row] || rowsEl.querySelector(".track");
  const r = el.getBoundingClientRect();
  const fx = Math.max(0, Math.min(0.999999, (x - r.left) / r.width));
  if (!narrow.matches) return Math.floor(fx * SLOTS);
  return ((y - r.top) / r.height >= 0.5 ? 24 : 0) + Math.floor(fx * 24);
}
const rowOf = (target) => { const r = target.closest(".city-row"); return r ? Number(r.dataset.row) : 0; };

rowsEl.addEventListener("pointermove", (e) => {
  if (view.drag || e.pointerType !== "mouse" || view.sel) return;
  const slot = e.target.closest(".track") ? slotAt(e.clientX, e.clientY, rowOf(e.target)) : null;
  if (slot === view.hover) return;
  view.hover = slot;
  renderLayers();
  renderReadouts();
});
rowsEl.addEventListener("pointerleave", () => {
  if (view.drag || view.hover === null) return;
  view.hover = null;
  renderLayers();
  renderReadouts();
});
rowsEl.addEventListener("pointerdown", (e) => {
  if (e.button !== 0) return;
  const grip = e.target.closest("[data-handle]");
  if (!grip && !e.target.closest(".track")) return;
  e.preventDefault();
  const row = rowOf(e.target);
  view.drag = {
    mode: grip && view.sel ? grip.dataset.handle : "new", row, id: e.pointerId, x: e.clientX, y: e.clientY, moved: false,
    slot: slotAt(e.clientX, e.clientY, row), before: view.sel, anchorBefore: view.anchor
  };
  document.body.classList.add("is-dragging");
});
window.addEventListener("pointermove", (e) => {
  const d = view.drag;
  if (!d || e.pointerId !== d.id) return;
  const slot = slotAt(e.clientX, e.clientY, d.row);
  if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 5) return;
  d.moved = true;
  if (d.last === slot) return;
  d.last = slot;
  const b = d.before;
  if (d.mode === "new") select({ start: Math.min(d.slot, slot), end: Math.max(d.slot, slot) });
  else if (d.mode === "left") select({ start: Math.min(b.end, slot), end: b.end });
  else if (d.mode === "right") select({ start: b.start, end: Math.max(b.start, slot) });
  else {
    const len = b.end - b.start;
    const start = Math.max(0, Math.min(SLOTS - 1 - len, b.start + slot - d.slot));
    select({ start, end: start + len });
  }
});
function endDrag(cancelled) {
  const d = view.drag;
  if (!d) return;
  view.drag = null;
  document.body.classList.remove("is-dragging");
  if (cancelled) return select(d.before, d.anchorBefore); // the finger was scrolling the page
  if (d.moved) return track("slot_selected");
  if (d.anchorBefore === null) select({ start: d.slot, end: d.slot }, d.slot);
  else if (d.slot === d.anchorBefore) clearSelection();
  else { select({ start: Math.min(d.anchorBefore, d.slot), end: Math.max(d.anchorBefore, d.slot) }); track("slot_selected"); }
}
window.addEventListener("pointerup", () => endDrag(false));
window.addEventListener("pointercancel", () => endDrag(true));

rowsEl.addEventListener("keydown", (e) => {
  if (e.target.getAttribute("role") !== "slider") return;
  const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
  if (!step && e.key !== "Enter" && e.key !== " ") return;
  e.preventDefault();
  if (!view.sel) {
    const p = zonedParts(Date.now(), homeZone());
    const start = view.date === p.dateStr ? Math.min(SLOTS - 2, Math.ceil((p.hour * 60 + p.minute) / 30)) : 18;
    return select({ start, end: start + 1 });
  }
  if (!step) return;
  const { start, end } = view.sel;
  const fits = step < 0 || end + step < SLOTS;
  if (e.shiftKey) { if (end + step >= start && fits) select({ start, end: end + step }); }
  else if (start + step >= 0 && fits) select({ start: start + step, end: end + step });
});

/* ---------- City list ---------- */
/** Changes the list. When another city ends up on top, the picked slot stays the same moment. */
function changeCities(change) {
  const home = view.cities[0], at = view.sel && selTimes(), onToday = view.date === today();
  change();
  if (view.cities[0] !== home) {
    if (at) {
      const p = zonedParts(at.from, homeZone());
      const start = Math.floor((p.hour * 60 + p.minute) / 30);
      view.date = p.dateStr;
      view.sel = { start, end: start + Math.round((at.to - at.from) / 1800000) - 1 };
    } else if (onToday) view.date = today();
  }
  persist();
  renderDates();
  renderRows();
  renderSelection();
}
const moveCity = (from, to) => changeCities(() => { const [c] = view.cities.splice(from, 1); view.cities.splice(to, 0, c); });
function setHome(i) {
  moveCity(i, 0);
  toast(`${view.cities[0].name} is now your home city.`);
}
const move = (i, by) => moveCity(i, i + by);
function removeCity(i) {
  const c = view.cities[i];
  changeCities(() => view.cities.splice(i, 1));
  toast(`Removed ${c.name}.`, { label: "Undo", run: () => changeCities(() => view.cities.splice(i, 0, c)) });
}
function addCity(c) {
  if (view.cities.some((x) => x.name.toLowerCase() === c.name.toLowerCase() && x.zone === c.zone)) return toast(`${c.name} is already in your list.`);
  changeCities(() => view.cities.push({ name: c.name, region: c.region || "", zone: c.zone }));
  rowsEl.querySelector(".city-row:last-of-type").classList.add("just-added");
  toast(`Added ${c.name}.`);
  track("city_added");
}
/** Tells the reader of a link when the meeting is for them. */
function renderNote() {
  document.documentElement.toggleAttribute("data-shared", view.shared);
  if (!view.shared) return;
  const l = view.link;
  $("shared-info").textContent = l ? `That is ${l.me.name} time, going by your device. Your own cities are untouched.` : "Your own cities are untouched.";
  if (!l) { $("shared-time").textContent = "These cities came with the link."; return; }
  const a = zonedParts(l.from, l.me.zone), b = zonedParts(l.to, l.me.zone);
  $("shared-time").textContent = `${l.to < Date.now() ? "This has passed. For you it was" : "For you:"} ${shortDate(a)}, ${time(a)} \u2013 ${a.dateStr === b.dateStr ? "" : `${shortDate(b)}, `}${time(b)}`;
}
$("shared-keep").addEventListener("click", () => {
  const mine = load(KEYS.cities, null) ? getCities() : [view.link?.me || getHome()];
  changeCities(() => {
    view.shared = false;
    view.link = null;
    view.cities = [...mine, ...view.cities.filter((c) => !mine.some((m) => m.name === c.name && sameZone(m.zone, c.zone)))];
  });
  renderNote();
  toast("Added to your cities.");
});
$("shared-back").addEventListener("click", () => { location.href = PAGE; });

/* ---------- Search ---------- */
const input = $("city-input");
const list = $("city-results");
const search = { items: [], at: -1, timer: 0, ctrl: null };

function paintResults(status = "") {
  const now = Date.now();
  list.replaceChildren(
    ...search.items.map((c, i) => h("div", {
      class: "result", role: "option", id: `city-${i}`, "aria-selected": String(i === search.at),
      onmousedown: (e) => { e.preventDefault(); pick(c); }
    }, h("span", {}, h("strong", {}, c.name), h("small", {}, `${c.region || "World"}, ${c.zone.replace(/_/g, " ")}`)), h("span", { class: "num" }, time(zonedParts(now, c.zone))))),
    status || !search.items.length ? h("p", { class: "result-status" }, status || "No match. Try a bigger city nearby, or a country.") : ""
  );
  list.hidden = false;
  input.setAttribute("aria-expanded", "true");
  if (search.at >= 0 && search.items.length) {
    input.setAttribute("aria-activedescendant", `city-${search.at}`);
    list.children[search.at].scrollIntoView({ block: "nearest" });
  } else input.removeAttribute("aria-activedescendant");
}
function closeResults() {
  list.hidden = true;
  input.setAttribute("aria-expanded", "false");
  input.removeAttribute("aria-activedescendant");
}
function pick(c) {
  addCity(c);
  input.value = "";
  $("city-clear").hidden = true;
  closeResults();
}
function runSearch() {
  const q = input.value.trim();
  $("city-clear").hidden = !input.value;
  clearTimeout(search.timer);
  if (search.ctrl) search.ctrl.abort();
  search.items = searchCities(q);
  search.at = search.items.length ? 0 : -1;
  if (q.length < 2) return paintResults();
  paintResults("Looking for more places...");
  search.timer = setTimeout(async () => {
    search.ctrl = new AbortController();
    let items = search.items;
    try { items = await searchOnline(q, items, search.ctrl.signal); } catch (err) { if (err.name === "AbortError") return; }
    if (input.value.trim() !== q || document.activeElement !== input) return;
    search.items = items;
    if (search.at < 0 && items.length) search.at = 0;
    paintResults();
  }, 250);
}
input.addEventListener("focus", runSearch);
input.addEventListener("input", runSearch);
input.addEventListener("blur", closeResults);
input.addEventListener("keydown", (e) => {
  const n = search.items.length;
  if ((e.key === "ArrowDown" || e.key === "ArrowUp") && n) {
    e.preventDefault();
    search.at = (search.at + (e.key === "ArrowDown" ? 1 : -1) + n) % n;
    paintResults();
  } else if (e.key === "Enter" && !list.hidden && n) {
    e.preventDefault();
    pick(search.items[Math.max(0, search.at)]);
  } else if (e.key === "Escape") { e.stopPropagation(); closeResults(); input.blur(); }
});
$("city-clear").addEventListener("click", () => { input.value = ""; input.focus(); runSearch(); });

/* ---------- Dates ---------- */
const cal = { open: false, y: 0, m: 0 };
function setDate(d) {
  view.date = d;
  renderDates();
  renderRows();
  renderSelection();
}
function renderDates() {
  const now = today();
  $("date-tabs").replaceChildren(...[-2, -1, 0, 1, 2].map((n) => {
    const d = shiftDate(view.date, n);
    const p = parseDate(d);
    const wk = WEEKDAY_SHORT[new Date(Date.UTC(p.year, p.month - 1, p.day)).getUTCDay()];
    return h("button", { type: "button", "aria-pressed": String(n === 0), class: Math.abs(n) === 2 ? "far" : "", onclick: () => setDate(d) }, d === now ? "Today" : `${wk} ${p.day}`);
  }));
  $("cal-label").textContent = longDate(view.date);
  $("date-today").disabled = view.date === now;
}
function renderCal() {
  $("cal-month").textContent = `${MONTH_LONG[cal.m]} ${cal.y}`;
  const first = new Date(Date.UTC(cal.y, cal.m, 1)).getUTCDay();
  const now = today();
  $("cal-days").replaceChildren(...Array.from({ length: 42 }, (_, i) => {
    const d = new Date(Date.UTC(cal.y, cal.m, 1 - first + i));
    const s = dateStr(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
    return h("button", {
      type: "button", class: `${d.getUTCMonth() !== cal.m ? "outside" : ""}${s === now ? " today" : ""}`, "aria-pressed": String(s === view.date), "aria-label": longDate(s),
      onclick: () => { setDate(s); openCal(false); $("cal-open").focus(); }
    }, String(d.getUTCDate()));
  }));
}
function openCal(open) {
  cal.open = open;
  $("cal-pop").hidden = !open;
  $("cal-open").setAttribute("aria-expanded", String(open));
  if (open) { const p = parseDate(view.date); cal.y = p.year; cal.m = p.month - 1; renderCal(); }
}
function stepMonth(by) {
  const d = new Date(Date.UTC(cal.y, cal.m + by, 1));
  cal.y = d.getUTCFullYear();
  cal.m = d.getUTCMonth();
  renderCal();
}
$("date-prev").addEventListener("click", () => setDate(shiftDate(view.date, -1)));
$("date-next").addEventListener("click", () => setDate(shiftDate(view.date, 1)));
$("date-today").addEventListener("click", () => setDate(today()));
$("cal-open").addEventListener("click", () => openCal(!cal.open));
$("cal-prev").addEventListener("click", () => stepMonth(-1));
$("cal-next").addEventListener("click", () => stepMonth(1));
document.addEventListener("pointerdown", (e) => { if (cal.open && !$("calendar").contains(e.target)) openCal(false); });
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  if (cal.open) { openCal(false); $("cal-open").focus(); } else if (view.sel) clearSelection();
});

/* ---------- Sharing ---------- */
function breakdown() {
  const { from, to } = selTimes();
  return [`Meeting times (${slotDuration(view.sel.end - view.sel.start + 1)}):`, ...view.cities.map((c) => {
    const a = zonedParts(from, c.zone);
    const b = zonedParts(to, c.zone);
    return `${c.name}: ${shortDate(a)}, ${time(a)} - ${time(b)}${a.dateStr !== b.dateStr ? ` (${shortDate(b)})` : ""} (${c.zone})`;
  })].join("\n");
}
const link = () => `${location.origin}${SHARED}?${readableQuery({ z: cityParam(view.cities), date: view.date, start: view.sel.start, dur: view.sel.end - view.sel.start + 1 })}`;
const invite = () => `${breakdown()}\n\nSee it in your own time zone: ${link()}`;
const copied = (ok, msg) => toast(ok ? msg : "Could not copy. Your browser blocked it.");
$("ex-copy").addEventListener("click", async () => { copied(await copyText(invite()), "Times copied."); track("slot_export", { format: "copy" }); });
$("ex-link").addEventListener("click", async () => {
  copied(await copyText(link()), "Link copied. Everyone who opens it sees their own time.");
  track("slot_export", { format: "link" });
});
$("ex-gcal").addEventListener("click", () => {
  const { from, to } = selTimes();
  const url = new URL("https://calendar.google.com/calendar/render");
  url.search = new URLSearchParams({ action: "TEMPLATE", text: "Team sync", dates: `${utcStamp(from)}/${utcStamp(to)}`, details: invite() });
  window.open(url.href, "_blank", "noopener,noreferrer");
  track("slot_export", { format: "google" });
});
$("ex-ics").addEventListener("click", () => {
  const { from, to } = selTimes();
  download(`meeting-${view.date}.ics`, icsEvent({ from, to, title: "Team sync", details: invite() }), "text/calendar;charset=utf-8");
  toast("Calendar file downloaded.");
  track("slot_export", { format: "ics" });
});
$("ex-clear").addEventListener("click", clearSelection);

/* ---------- Keep current ---------- */
function refresh() {
  const p = zonedParts(Date.now(), homeZone());
  const key = `${p.dateStr}T${p.hour}:${p.minute}`;
  if (key === view.minute || view.drag) return;
  const dayChanged = view.minute && !view.minute.startsWith(p.dateStr);
  const wasToday = view.minute.startsWith(view.date);
  view.minute = key;
  view.now = Date.now();
  if (dayChanged && wasToday && !view.sel) return setDate(p.dateStr);
  renderLayers();
  renderReadouts();
}
window.addEventListener("dca:format", () => { renderRows(); renderSelection(); renderNote(); });
narrow.addEventListener("change", () => { renderRows(); renderSelection(); });
onOtherTab(KEYS.cities, () => { if (!view.shared) { view.cities = getCities(); renderDates(); renderRows(); renderSelection(); } });
renderNote();
renderDates();
renderRows();
renderSelection();
refresh();
setInterval(refresh, 1000);
