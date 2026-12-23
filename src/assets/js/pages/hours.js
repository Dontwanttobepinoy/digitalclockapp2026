import { $, h, toast, download, copyText, track } from "../lib/dom.js";
import { KEYS, load, save, onOtherTab, getFormat } from "../lib/store.js";
import { clockTime } from "../lib/time.js";
import { CURRENCIES, money } from "../lib/tracker-core.js";
import * as H from "../lib/hours.js";

const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
const weeksEl = $("weeks");
const read = () => H.cleanCard(load(KEYS.hours, null)) || H.emptyCard(zone);
let card = read();

const clock = (min) => clockTime(Math.floor(min / 60), min % 60, getFormat());
const kids = (el, selector) => [...el.querySelectorAll(`:scope > ${selector}`)];
const setText = (el, value) => { if (el.textContent !== value) el.textContent = value; };
const boxes = () => [...weeksEl.querySelectorAll("input")];

/* ---------- The rows ----------
   The page already holds one empty week. More weeks and shifts are copies of it, so the markup lives in one place. */
const mould = (selector) => {
  const el = weeksEl.querySelector(selector).cloneNode(true);
  el.querySelectorAll("input").forEach((i) => { i.value = ""; });
  return () => el.cloneNode(true);
};
const newWeek = mould(".week");
const newShift = mould(".hrs-shift");
function fit(parent, selector, count, make) {
  const have = kids(parent, selector);
  for (let i = have.length; i < count; i += 1) parent.append(make());
  have.slice(count).forEach((el) => el.remove());
  return kids(parent, selector);
}

const textOf = (key, value) => {
  if (key === "brk") return value ? `${value} min` : "";
  return value === null ? "" : clock(value).split(" ")[0];
};
/** Fills one box, unless someone is typing in it. */
function fill(input, value, force) {
  if (!force && (document.activeElement === input || input.getAttribute("aria-invalid"))) return;
  input.value = input.dataset.text = textOf(input.dataset.key, value);
  input.removeAttribute("aria-invalid");
}

function paintShift(el, shift, i, label, addable, force) {
  const [inBox, outBox, brkBox] = el.querySelectorAll("input");
  const extra = i ? `, shift ${i + 1}` : "";
  [[inBox, "in", "time in"], [outBox, "out", "time out"], [brkBox, "brk", "break in minutes"]].forEach(([input, key, name]) => {
    input.setAttribute("aria-label", `${label} ${name}${extra}`);
    fill(input, shift[key], force);
    const half = input.nextElementSibling;
    if (!half) return;
    half.hidden = shift[key] === null || getFormat() === 24;
    const now = shift[key] >= 720 ? "pm" : "am";
    setText(half, now);
    half.setAttribute("aria-label", `${label} ${name}${extra} is ${now}. Switch to ${now === "am" ? "pm" : "am"}`);
  });
  const btn = el.querySelector(".shift-btn");
  setText(btn, i ? "\u00d7" : "+");
  btn.title = i ? "Remove this shift" : "Add another shift that day";
  btn.setAttribute("aria-label", i ? `Remove shift ${i + 1} on ${label}` : `Add another shift on ${label}`);
  btn.disabled = !i && !addable;
  const unread = el.querySelector("[aria-invalid]");
  const { error, nextDay } = H.shiftMinutes(shift);
  const wrong = unread ? (unread === brkBox ? "Type the break in minutes, like 30." : "Type a time like 9, 930 or 5:30 pm.") : error;
  const note = el.querySelector(".hrs-note");
  setText(note, wrong || (nextDay ? "Ends the next day." : ""));
  note.classList.toggle("form-error", Boolean(wrong));
}

function paintRows(force) {
  const many = card.weeks.length > 1;
  const sums = H.totals(card).weeks;
  fit(weeksEl, ".week", card.weeks.length, newWeek).forEach((weekEl, w) => {
    const head = weekEl.querySelector(".week-head");
    head.hidden = !many;
    setText(head.querySelector("h2"), `Week ${w + 1}`);
    setText(head.querySelector("p"), sums[w].total ? `${H.hoursText(sums[w].total)} (${H.decimal(sums[w].total)})` : "");
    head.querySelector("button").setAttribute("aria-label", `Remove week ${w + 1}`);
    kids(weekEl, ".hrs-day").forEach((dayEl, d) => {
      const shifts = card.weeks[w][d];
      const { name, date } = H.dayName(card, w, d);
      const label = `${many ? `Week ${w + 1} ` : ""}${name}`;
      dayEl.setAttribute("aria-label", label);
      setText(dayEl.querySelector(".hrs-name strong"), name);
      setText(dayEl.querySelector(".hrs-name span"), date);
      fit(dayEl.querySelector(".hrs-shifts"), ".hrs-shift", shifts.length, newShift).forEach((el, i) => paintShift(el, shifts[i], i, label, H.canAddShift(shifts), force));
      const minutes = H.dayMinutes(shifts);
      const [text, dec] = dayEl.querySelectorAll(".hrs-sum > *");
      setText(text, minutes ? H.hoursText(minutes) : "");
      setText(dec, minutes ? H.decimal(minutes) : "");
    });
  });
}

/* ---------- Totals, pay and buttons ---------- */
function paintTotals() {
  const t = H.totals(card);
  const paid = card.rate > 0;
  const cash = (n) => money(n, card.currency);
  setText($("t-total"), H.hoursText(t.total));
  setText($("t-decimal"), `${H.decimal(t.total)} hours`);
  setText($("t-pay"), paid && t.total ? cash(t.pay) : "");
  const leave = H.finishBy(card);
  setText($("t-hint"), !t.total && !leave ? "Fill in a day to see your total here." : leave ? `${H.dayName(card, leave.week, leave.day).name}: time out at ${clock(leave.at)} for ${+(leave.goal / 60).toFixed(2)} hours${leave.kind === "week" ? " this week" : ""}.` : "");

  const parts = [["Regular", t.regular, 1, t.regularPay], ["Overtime", t.overtime, card.times, t.overtimePay], ["Double time", t.double, 2, t.doublePay]];
  $("t-lines").replaceChildren(...(paid || t.overtime || t.double ? parts.filter(([label, min]) => min || label === "Regular") : []).map(([label, min, times, pay]) =>
    h("div", {}, h("dt", {}, label), h("dd", {}, `${H.decimal(min)} h${paid ? ` \u00d7 ${cash(card.rate * times)}` : ""}`), h("dd", {}, paid ? cash(pay) : ""))));

  const any = t.total > 0;
  ["x-pdf", "x-copy", "x-csv"].forEach((id) => { $(id).disabled = !any; });
  const from = firstDay();
  $("copy-day").disabled = !from || !emptyWeekdays().length;
  setText($("copy-day"), `Copy ${from ? H.dayName(card, from.w, from.d).name : H.dayName(card, 0, 0).name} to the empty weekdays`);
  $("add-week").disabled = !H.canAddWeek(card);
  $("clear").disabled = card.weeks.length === 1 && card.weeks[0].every(H.isEmptyDay);
}
let sayTimer = 0;
function say() { // for screen readers: the new total, once typing has settled
  clearTimeout(sayTimer);
  const t = H.totals(card);
  sayTimer = setTimeout(() => setText($("t-say"), t.total ? `Total ${H.hoursText(t.total)}, ${H.decimal(t.total)} hours${card.rate ? `, ${money(t.pay, card.currency)}` : ""}` : ""), 700);
}

const show = (value) => (value ? String(value).replace(/(\.\d)$/, "$10") : "");
function paintFields(force) {
  const set = (id, value) => { if (force || document.activeElement !== $(id)) $(id).value = value; };
  set("rate", show(card.rate));
  set("daily", card.daily || "");
  set("weekly", card.weekly || "");
  set("times", String(card.times));
  set("start", card.start);
  set("who", card.name);
  $("currency").value = card.currency;
  $("rule").value = card.rule;
  $("own").hidden = card.rule !== "own";
  $("times-wrap").hidden = card.rule === "none" || card.rule === "california";
}
function render(force) {
  paintRows(force);
  paintTotals();
  paintFields(force);
}
let warned = false;
function changed(force) {
  if (!save(KEYS.hours, card) && !warned) { warned = true; toast("Your browser would not save this card. It will be gone when you close the page."); }
  render(force);
  say();
}

/* ---------- Typing ---------- */
function at(el) {
  const shiftEl = el.closest(".hrs-shift"), dayEl = el.closest(".hrs-day"), weekEl = el.closest(".week");
  const w = kids(weeksEl, ".week").indexOf(weekEl), d = kids(weekEl, ".hrs-day").indexOf(dayEl), i = kids(shiftEl.parentElement, ".hrs-shift").indexOf(shiftEl);
  return { w, d, i, shifts: card.weeks[w][d], shift: card.weeks[w][d][i] };
}
/** Reads what is in a box. Undefined when it makes no sense yet. */
function parse(input, shift) {
  const text = input.value.trim(), key = input.dataset.key;
  if (key === "brk") return H.parseBreak(text) ?? undefined;
  if (!text) return null;
  const h24 = getFormat() === 24;
  const value = H.parseClock(text, { h24, end: key === "out", after: key === "out" ? shift.in : null });
  if (value === null) return undefined;
  const old = shift[key];
  // Changing only the minutes keeps the am or pm that was there.
  if (!h24 && old !== null && /^[\d:. ]+$/.test(text) && Math.floor((value % 720) / 60) === Math.floor((old % 720) / 60)) return (value % 720) + (old >= 720 ? 720 : 0);
  return value;
}
function take(input) {
  const { shift } = at(input);
  const value = parse(input, shift);
  if (value === undefined || shift[input.dataset.key] === value) return value !== undefined;
  shift[input.dataset.key] = value;
  return true;
}
let counted = false;
function count() { // tells us that the calculator was used, never what was typed
  if (counted || !H.totals(card).total) return;
  counted = true;
  track("hours_calculated");
}
weeksEl.addEventListener("input", (e) => {
  e.target.removeAttribute("aria-invalid");
  if (take(e.target)) changed();
});
// Going into a box selects what is there, so typing replaces it. A mouse click would undo that, so it selects again after the click.
let pressed = null;
weeksEl.addEventListener("focusin", (e) => { if (e.target.matches("input")) e.target.select(); });
weeksEl.addEventListener("pointerdown", (e) => { pressed = e.target.matches("input") && e.target !== document.activeElement ? e.target : null; });
weeksEl.addEventListener("focusout", (e) => {
  const input = e.target;
  if (!input.matches("input") || !input.isConnected || input.value === input.dataset.text) return;
  const { shift } = at(input);
  if (take(input)) fill(input, shift[input.dataset.key], true);
  else {
    shift[input.dataset.key] = input.dataset.key === "brk" ? 0 : null;
    input.setAttribute("aria-invalid", "true");
  }
  changed();
  count();
});
weeksEl.addEventListener("keydown", (e) => {
  if (!e.target.matches("input")) return;
  const all = boxes(), i = all.indexOf(e.target);
  const same = all.filter((x) => x.dataset.key === e.target.dataset.key);
  const next = e.key === "Enter" ? all[i + 1] || $("rate") : e.key === "ArrowDown" ? same[same.indexOf(e.target) + 1] : e.key === "ArrowUp" ? same[same.indexOf(e.target) - 1] : null;
  if (!next) return;
  e.preventDefault();
  next.focus();
});
weeksEl.addEventListener("click", (e) => {
  if (e.target === pressed) pressed.select();
  const btn = e.target.closest("button");
  if (!btn) return;
  if (btn.matches(".half")) {
    const { shift } = at(btn);
    const input = btn.previousElementSibling;
    shift[input.dataset.key] = (shift[input.dataset.key] + 720) % 1440;
    fill(input, shift[input.dataset.key], true);
    changed();
  } else if (btn.matches(".shift-btn")) {
    const { shifts, i } = at(btn);
    const row = btn.closest(".hrs-shifts");
    if (i) {
      const [gone] = shifts.splice(i, 1);
      changed(true);
      row.querySelector("input").focus();
      if (gone.in !== null || gone.out !== null) toast("Shift removed.", { label: "Undo", run: () => { shifts.splice(i, 0, gone); changed(true); } });
    } else {
      shifts.push(H.emptyShift());
      changed();
      kids(row, ".hrs-shift").pop().querySelector("input").focus();
    }
  } else if (btn.matches(".week-remove")) {
    const w = kids(weeksEl, ".week").indexOf(btn.closest(".week"));
    undoable(`Week ${w + 1} removed.`, () => { card.weeks.splice(w, 1); });
  }
});

/** Runs a change that replaces several boxes, with a way back. */
function undoable(message, run) {
  const before = JSON.stringify(card);
  run();
  changed(true);
  toast(message, { label: "Undo", run: () => { card = H.cleanCard(JSON.parse(before)); changed(true); } });
}

/* ---------- Buttons under the week ---------- */
function firstDay() {
  for (let w = 0; w < card.weeks.length; w += 1) {
    const d = card.weeks[w].findIndex((shifts) => H.dayMinutes(shifts) > 0);
    if (d >= 0) return { w, d };
  }
  return null;
}
const emptyWeekdays = () => card.weeks.flatMap((week, w) => week.map((shifts, d) => ({ w, d, shifts }))).filter(({ w, d, shifts }) => H.isEmptyDay(shifts) && !H.dayName(card, w, d).name.startsWith("S"));
$("copy-day").addEventListener("click", () => {
  const { w, d } = firstDay();
  const from = card.weeks[w][d];
  undoable(`Copied ${H.dayName(card, w, d).name}.`, () => emptyWeekdays().forEach((x) => { card.weeks[x.w][x.d] = from.map((s) => ({ ...s })); }));
  count();
});
$("add-week").addEventListener("click", () => {
  card.weeks.push(H.emptyWeek());
  changed();
  const last = kids(weeksEl, ".week").pop();
  last.classList.add("just-added");
  last.querySelector("input").focus();
});
$("clear").addEventListener("click", () => undoable("Times cleared. Your rate is still here.", () => { Object.assign(card, { weeks: [H.emptyWeek()], start: "" }); }));

/* ---------- Rate, overtime, name and date ---------- */
$("currency").replaceChildren(...CURRENCIES.map((c) => h("option", { value: c }, c)));
const field = (id, use) => {
  $(id).addEventListener("input", () => { if (use($(id).value.trim()) !== false) changed(); });
  $(id).addEventListener("change", () => paintFields(true));
};
const number = (key, max) => (text) => {
  const n = text ? H.parseMoney(text) : 0;
  if (n === null || n > max) return false;
  card[key] = n;
};
field("rate", number("rate", 1e7));
field("daily", number("daily", 24));
field("weekly", number("weekly", 168));
field("times", (text) => (text && H.parseMoney(text) ? number("times", 10)(text) : false));
field("who", (text) => { card.name = text; });
field("start", (text) => { card.start = text; });
field("currency", (text) => { card.currency = text; });
field("rule", (text) => {
  card.rule = text;
  if (text === "us" || text === "california") card.times = 1.5;
});
$("rate").addEventListener("keydown", (e) => { if (e.key === "Enter") e.target.blur(); });

/* ---------- Taking it with you ---------- */
const fileName = () => `time-card${card.start ? `_${card.start}` : ""}`;
const dayText = (l) => `${card.weeks.length > 1 && !l.date ? `Week ${l.week} ` : ""}${l.name}${l.date ? `, ${l.date}` : ""}`;
const sumLines = (t) => [["Regular", t.regular, card.rate, t.regularPay], ["Overtime", t.overtime, card.rate * card.times, t.overtimePay], ["Double time", t.double, card.rate * 2, t.doublePay]].filter(([, min]) => min);
$("x-copy").addEventListener("click", async () => {
  const t = H.totals(card);
  const out = [["Time card", card.name, H.periodText(card)].filter(Boolean).join(", "), "",
    ...H.lines(card).map((l) => `${dayText(l)}: ${clock(l.in)} to ${clock(l.out)}${l.brk ? `, ${l.brk} min break` : ""}, ${H.hoursText(l.minutes)} (${H.decimal(l.minutes)})`), "",
    `Total: ${H.hoursText(t.total)} (${H.decimal(t.total)} hours)`,
    ...(t.overtime || t.double ? sumLines(t).map(([label, min]) => `${label}: ${H.decimal(min)} hours`) : []),
    ...(card.rate ? [`Pay: ${money(t.pay, card.currency)}`] : [])];
  toast((await copyText(out.join("\n"))) ? "Time card copied." : "Could not copy. Your browser blocked it.");
  track("hours_export", { format: "copy" });
});
$("x-csv").addEventListener("click", () => {
  // The leading BOM lets Excel read accented and non-Latin text correctly.
  download(`${fileName()}.csv`, `\ufeff${H.toCsv(card, clock)}`, "text/csv;charset=utf-8");
  toast("CSV downloaded. It opens in Excel and Google Sheets.");
  track("hours_export", { format: "csv" });
});

function printSheet() {
  const t = H.totals(card);
  const cell = (text, right) => h("td", { class: right ? "right" : "" }, text);
  const head = (names, from) => h("thead", {}, h("tr", {}, names.map((n, i) => h("th", { scope: "col", class: i >= from ? "right" : "" }, n))));
  const facts = [["Name", card.name], ["Period", H.periodText(card)]].filter(([, v]) => v);
  const paid = card.rate > 0;
  return h("section", { id: "print-sheet" },
    h("h1", {}, "Time card"),
    facts.length ? h("dl", {}, facts.map(([k, v]) => h("div", {}, h("dt", {}, k), h("dd", {}, v)))) : null,
    h("table", {}, head(["Day", "In", "Out", "Break", "Hours", "Decimal"], 4),
      h("tbody", {}, H.lines(card).map((l) => h("tr", {}, cell(dayText(l)), cell(clock(l.in)), cell(`${clock(l.out)}${l.nextDay ? " (next day)" : ""}`), cell(l.brk ? `${l.brk} min` : ""), cell(H.hoursText(l.minutes), true), cell(H.decimal(l.minutes), true))))),
    h("table", { class: "print-sums" }, head(["", "Hours", ...(paid ? ["Rate", "Pay"] : [])], 1),
      h("tbody", {}, sumLines(t).map(([label, min, rate, pay]) => h("tr", {}, cell(label), cell(H.decimal(min), true), ...(paid ? [cell(money(rate, card.currency), true), cell(money(pay, card.currency), true)] : []))))),
    h("p", { class: "print-total" }, `Total: ${H.hoursText(t.total)} (${H.decimal(t.total)} hours)${paid ? `, ${money(t.pay, card.currency)}` : ""}`),
    h("div", { class: "print-sign" }, h("p", {}, "Signature"), h("p", {}, "Date"), h("p", {}, "Approved by"), h("p", {}, "Date")),
    h("p", { class: "print-made" }, "Made with the free calculator at digitalclockapp.com/work-hours-calculator"));
}
$("x-pdf").addEventListener("click", () => {
  if ($("print-sheet")) $("print-sheet").remove();
  document.body.append(printSheet());
  document.body.classList.add("print-sheet-only");
  const title = document.title;
  document.title = fileName(); // becomes the PDF file name
  addEventListener("afterprint", () => {
    document.body.classList.remove("print-sheet-only");
    document.title = title;
    if ($("print-sheet")) $("print-sheet").remove();
  }, { once: true });
  track("hours_export", { format: "pdf" });
  window.print();
});

/* ---------- Go ---------- */
boxes().forEach((input) => { if (input.value) take(input); }); // typed before this script was ready
render();
$("more").open = Boolean(card.start || card.name);
onOtherTab(KEYS.hours, () => { card = read(); render(true); });
window.addEventListener("dca:format", () => render(true));
