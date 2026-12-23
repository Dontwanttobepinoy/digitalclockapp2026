import { $, h, toast, download, copyText, track } from "../lib/dom.js";
import { KEYS, load, save, onOtherTab, getFormat } from "../lib/store.js";
import { clockTime, longDate, WEEKDAY_SHORT } from "../lib/time.js";
import * as T from "../lib/tracker-core.js";

const LONG_SESSION = 12 * 60 * 60 * 1000;

function guessCurrency() {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
  if (zone === "Asia/Manila") return "PHP";
  if (zone === "Europe/London") return "GBP";
  if (zone.startsWith("Australia/")) return "AUD";
  return "USD";
}
const read = () => T.cleanState(load(KEYS.tracker, null)) || T.emptyState(guessCurrency());

let state = read();
const ui = { range: "week", from: "", to: "", project: "" };

/** All changes go through here: re-read first so another open tab is never overwritten. */
function change(fn) {
  state = read();
  fn(state);
  if (!save(KEYS.tracker, state)) toast("Your browser would not save this. Check that storage is allowed and not full.");
  render();
}
const projectOf = (e) => state.projects.find((p) => p.id === e.projectId);
const projectLabel = (p) => (p ? (p.client ? `${p.name} (${p.client})` : p.name) : "No project");
const timeOf = (ms) => { const d = new Date(ms); return clockTime(d.getHours(), d.getMinutes(), getFormat()); };
const dayTitle = (date) => `${WEEKDAY_SHORT[new Date(T.fromLocal(date, "12:00")).getDay()]}, ${longDate(date)}`;
const moneyList = (m) => Object.entries(m).map(([c, a]) => T.money(a, c)).join(" + ");

/* ---------- Clocking in and out ---------- */
function newEntry(fields) {
  return { id: T.newId(), projectId: "", note: "", start: Date.now(), end: null, breakMs: 0, breakStart: null, billable: true, rate: 0, currency: state.settings.currency, updatedAt: Date.now(), ...fields };
}
function applyProject(e, s, projectId) {
  const p = s.projects.find((x) => x.id === projectId);
  e.projectId = p ? p.id : "";
  e.rate = p ? p.rate : 0;
  e.currency = p ? p.currency : s.settings.currency;
}
function finish(s, at = Date.now()) {
  const e = s.active;
  if (!e) return null;
  if (e.breakStart) e.breakMs += Math.max(0, at - e.breakStart);
  Object.assign(e, { breakStart: null, end: Math.max(at, e.start), updatedAt: Date.now() });
  s.entries.push(e);
  s.active = null;
  return e;
}
function timeIn(from) {
  change((s) => {
    finish(s);
    const e = newEntry({ note: from ? from.note : $("punch-note").value.trim(), billable: from ? from.billable : $("punch-billable").checked });
    applyProject(e, s, from ? from.projectId : $("punch-project").value);
    s.active = e;
  });
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  track("time_in");
}
$("punch-main").addEventListener("click", () => {
  if (!read().active) {
    timeIn();
    toast(`Timed in at ${timeOf(state.active.start)}.`);
    return;
  }
  let done;
  change((s) => {
    s.active.note = $("punch-note").value.trim();
    done = finish(s);
  });
  $("punch-note").value = "";
  toast(`Timed out. ${T.hoursMinutes(T.workedMs(done))} logged.`);
  track("time_out");
});
$("punch-break").addEventListener("click", () => change((s) => {
  const e = s.active;
  if (!e) return;
  if (e.breakStart) { e.breakMs += Math.max(0, Date.now() - e.breakStart); e.breakStart = null; } else e.breakStart = Date.now();
}));
$("punch-edit").addEventListener("click", () => openEntry(state.active, true));

// While running, changes to the form apply to the running session.
$("punch-note").addEventListener("change", () => { if (state.active) change((s) => { if (s.active) s.active.note = $("punch-note").value.trim(); }); });
$("punch-note").addEventListener("keydown", (e) => { if (e.key === "Enter" && !state.active) $("punch-main").click(); });
$("punch-billable").addEventListener("change", () => { if (state.active) change((s) => { if (s.active) s.active.billable = $("punch-billable").checked; }); });
$("punch-project").addEventListener("change", (ev) => {
  if (ev.target.value === "__new") {
    ev.target.value = state.active ? state.active.projectId : "";
    openProjects();
    return;
  }
  if (state.active) change((s) => { if (s.active) applyProject(s.active, s, ev.target.value); });
});

/* ---------- Painting ---------- */
function fillProjects(select, { first, value, addNew, keep }) {
  const list = state.projects.filter((p) => !p.archived || p.id === keep).sort((a, b) => projectLabel(a).localeCompare(projectLabel(b)));
  select.replaceChildren(
    ...first.map(([v, t]) => h("option", { value: v }, t)),
    ...list.map((p) => h("option", { value: p.id }, projectLabel(p))),
    ...(addNew ? [h("option", { value: "__new" }, "+ Add a project")] : [])
  );
  select.value = value;
  if (select.selectedIndex < 0) select.selectedIndex = 0;
}

function renderPunch() {
  const e = state.active;
  const note = $("punch-note");
  $("punch").classList.toggle("is-running", Boolean(e));
  $("punch").classList.toggle("is-break", Boolean(e && e.breakStart));
  $("punch-main").textContent = e ? "Time out" : "Time in";
  $("punch-break").hidden = $("punch-edit").hidden = !e;
  $("punch-break").textContent = e && e.breakStart ? "End break" : "Start break";
  fillProjects($("punch-project"), { first: [["", "No project"]], value: e ? e.projectId : $("punch-project").value, addNew: true, keep: e && e.projectId });
  if (e) {
    if (document.activeElement !== note) note.value = e.note;
    $("punch-billable").checked = e.billable;
  }
  tick();
}

function tick() {
  const e = state.active;
  const now = Date.now();
  const base = "Free Time Tracker for Freelancers: Time In, Time Out | DigitalClockApp";
  if (!e) {
    $("punch-status").textContent = "Not timed in";
    $("punch-clock").textContent = "0:00:00";
    $("punch-sub").textContent = "";
    $("punch-warning").hidden = true;
    document.title = base;
    return;
  }
  const worked = T.workedMs(e, now);
  $("punch-status").textContent = e.breakStart ? `On a break since ${timeOf(e.breakStart)}` : `Timed in since ${timeOf(e.start)}`;
  $("punch-clock").textContent = T.hms(worked);
  const breakNow = e.breakMs + (e.breakStart ? now - e.breakStart : 0);
  const bits = [];
  if (T.localDate(e.start) !== T.localDate(now)) bits.push(`Started ${dayTitle(T.localDate(e.start))}`);
  if (breakNow >= 1000) bits.push(`${T.hoursMinutes(breakNow)} of breaks`);
  if (e.billable && e.rate) bits.push(`${T.money((worked / 3600000) * e.rate, e.currency)} so far`);
  $("punch-sub").textContent = bits.join(", ");
  $("punch-warning").hidden = worked < LONG_SESSION;
  $("punch-warning").textContent = "You have been timed in for over 12 hours. If you forgot to stop, press Time out, then edit the entry below.";
  document.title = `${T.hms(worked)} ${e.breakStart ? "(break)" : ""} Time tracker`.replace("  ", " ");
}

function renderTotals() {
  const now = Date.now();
  const all = state.active ? [...state.entries, { ...state.active }] : state.entries;
  $("totals").replaceChildren(...[["today", "Today"], ["week", "This week"], ["month", "This month"]].map(([kind, label]) => {
    const sum = T.summarize(T.filterEntries(all, T.rangeFor(kind, now, state.settings.weekStart)), state.settings, now);
    return h("div", {}, h("dt", {}, label), h("dd", { class: "num" }, T.hoursMinutes(sum.ms)), h("dd", { class: "totals-money num" }, moneyList(sum.money) || " "));
  }));
}

const currentRange = () => T.rangeFor(ui.range, Date.now(), state.settings.weekStart, ui);
const shownEntries = () => T.filterEntries(state.entries, currentRange(), ui.project);
function rangeText() {
  const [from, to] = currentRange();
  const rows = shownEntries();
  const a = Number.isFinite(from) ? T.localDate(from) : rows.length ? T.localDate(rows[rows.length - 1].start) : "";
  const b = Number.isFinite(to) ? T.localDate(to - 1) : rows.length ? T.localDate(rows[0].start) : "";
  return a === b ? longDate(a) : `${longDate(a)} to ${longDate(b)}`;
}

function entryRow(e) {
  const p = projectOf(e);
  const crosses = T.localDate(e.start) !== T.localDate(e.end);
  const amount = T.amountOf(e, state.settings);
  return h("li", { class: "entry" },
    h("p", { class: "entry-what" }, h("strong", {}, e.note || "No description"), h("span", {}, projectLabel(p))),
    h("p", { class: "entry-when num" }, `${timeOf(e.start)} to ${timeOf(e.end)}${crosses ? " (next day)" : ""}`, e.breakMs >= 30000 ? h("span", {}, `${Math.round(e.breakMs / 60000)} min break`) : null),
    h("p", { class: "entry-total num" }, h("strong", {}, T.hoursMinutes(T.roundMs(T.workedMs(e), state.settings.round))), h("span", {}, e.billable ? (amount ? T.money(amount, e.currency) : "Billable") : "Not billable")),
    h("div", { class: "entry-actions" },
      h("button", { type: "button", class: "btn", "aria-label": `Continue ${e.note || "this entry"}`, onclick: () => { const was = state.active; timeIn(e); toast(was ? "Previous session saved. Timed in again." : "Timed in again."); scrollTo({ top: 0, behavior: "smooth" }); } }, "Continue"),
      h("button", { type: "button", class: "btn", "aria-label": `Edit ${e.note || "this entry"}`, onclick: () => openEntry(e) }, "Edit"),
      h("button", { type: "button", class: "btn btn-quiet", "aria-label": `Delete ${e.note || "this entry"}`, onclick: () => removeEntry(e) }, "Delete"))
  );
}

function renderSheet() {
  fillProjects($("f-project"), { first: [["", "All projects"], ["none", "No project"]], value: ui.project, keep: ui.project });
  $("f-custom").hidden = ui.range !== "custom";
  const rows = shownEntries();
  const sum = T.summarize(rows, state.settings);
  for (const id of ["x-csv", "x-pdf", "x-copy"]) $(id).disabled = !rows.length;
  $("x-backup").disabled = !state.entries.length && !state.projects.length && !state.active;

  if (!rows.length) {
    $("sheet-summary").replaceChildren();
    $("sheet-body").replaceChildren(h("p", { class: "empty" }, state.entries.length ? "Nothing logged for this period. Try a longer one." : "Your finished sessions will show up here. Press Time in to start your first one."));
    return;
  }
  const byProject = [...T.groupBy(rows, (e) => e.projectId)];
  $("sheet-summary").replaceChildren(
    h("p", {}, h("strong", { class: "num" }, `${sum.hours.toFixed(2)} hours`), ` (${sum.billableHours.toFixed(2)} billable)`, moneyList(sum.money) ? h("span", {}, " worth ", h("strong", { class: "num" }, moneyList(sum.money))) : ""),
    byProject.length > 1 ? h("ul", { class: "project-sums" }, byProject.map(([, list]) => {
      const s = T.summarize(list, state.settings);
      return h("li", {}, h("span", {}, projectLabel(projectOf(list[0]))), h("span", { class: "num" }, `${s.hours.toFixed(2)} h${moneyList(s.money) ? `, ${moneyList(s.money)}` : ""}`));
    })) : ""
  );
  $("sheet-body").replaceChildren(...[...T.groupBy(rows, (e) => T.localDate(e.start))].map(([date, list]) =>
    h("section", { class: "log-day" },
      h("h3", {}, dayTitle(date), h("span", { class: "num" }, T.hoursMinutes(T.summarize(list, state.settings).ms))),
      h("ul", {}, list.map(entryRow)))));
}

function render() {
  renderPunch();
  renderTotals();
  renderSheet();
}

function removeEntry(e) {
  change((s) => { s.entries = s.entries.filter((x) => x.id !== e.id); });
  toast("Entry deleted.", { label: "Undo", run: () => change((s) => { if (!s.entries.some((x) => x.id === e.id)) s.entries.push(e); }) });
}

/* ---------- Filters ---------- */
$("f-range").addEventListener("change", (ev) => {
  ui.range = ev.target.value;
  if (ui.range === "custom" && !ui.from) {
    const [from] = T.rangeFor("month", Date.now());
    ui.from = $("f-from").value = T.localDate(from);
    ui.to = $("f-to").value = T.localDate(Date.now());
  }
  renderSheet();
});
$("f-project").addEventListener("change", (ev) => { ui.project = ev.target.value; renderSheet(); });
$("f-from").addEventListener("change", (ev) => { ui.from = ev.target.value; renderSheet(); });
$("f-to").addEventListener("change", (ev) => { ui.to = ev.target.value; renderSheet(); });

/* ---------- Dialogs ---------- */
document.querySelectorAll("dialog").forEach((d) => {
  d.addEventListener("click", (e) => { if (e.target === d || e.target.closest("[data-close]")) d.close(); });
});

let editing = null; // { entry, running } or null for a new entry
function openEntry(entry, running = false) {
  editing = entry ? { entry, running } : null;
  const now = Date.now();
  const p = state.projects.find((x) => x.id === $("punch-project").value);
  const e = entry || newEntry({ start: now - 3600000, end: now, projectId: p ? p.id : "", rate: p ? p.rate : 0, currency: p ? p.currency : state.settings.currency });
  $("entry-title").textContent = running ? "Change this session" : entry ? "Edit entry" : "Add time by hand";
  fillProjects($("e-project"), { first: [["", "No project"]], value: e.projectId, keep: e.projectId });
  $("e-note").value = e.note;
  $("e-date").value = T.localDate(e.start);
  $("e-in").value = T.localTime(e.start);
  $("e-out").value = running ? "" : T.localTime(e.end);
  $("e-out-wrap").hidden = $("e-extra").hidden = running;
  $("e-out").required = !running;
  $("e-break").value = Math.round(e.breakMs / 60000);
  $("e-rate").value = e.rate || "";
  $("e-billable").checked = e.billable;
  $("e-error").textContent = "";
  entryHint();
  $("entry-dialog").showModal();
}

/** Reads the form. Times that were not touched keep their exact seconds. */
function readEntryForm() {
  const old = editing && editing.entry;
  const running = Boolean(editing && editing.running);
  const date = $("e-date").value;
  if (!date || !$("e-in").value || (!running && !$("e-out").value)) return { error: "Fill in the date and both times." };
  let start = T.fromLocal(date, $("e-in").value);
  if (old && T.localDate(old.start) === date && T.localTime(old.start) === $("e-in").value) start = old.start;
  if (running) return start > Date.now() ? { error: "The start time is in the future." } : { start, running };
  let end = T.fromLocal(date, $("e-out").value);
  if (old && start === old.start && T.localTime(old.end) === $("e-out").value) end = old.end;
  else if (end < start) { const d = new Date(end); d.setDate(d.getDate() + 1); end = d.getTime(); }
  let breakMs = Math.max(0, Number($("e-break").value) || 0) * 60000;
  if (old && Math.round(old.breakMs / 60000) * 60000 === breakMs) breakMs = old.breakMs;
  if (breakMs > end - start) return { error: "The break is longer than the session." };
  if (end === start) return { error: "Time in and time out are the same." };
  return { start, end, breakMs };
}
function entryHint() {
  const f = readEntryForm();
  $("e-hint").textContent = f.error || f.running ? "" : `${T.hoursMinutes(f.end - f.start - f.breakMs)} worked${T.localDate(f.end) !== T.localDate(f.start) ? ", ending the next day" : ""}`;
}
$("entry-form").addEventListener("input", (ev) => {
  if (ev.target.id === "e-project") {
    const p = state.projects.find((x) => x.id === ev.target.value);
    $("e-rate").value = p && p.rate ? p.rate : "";
  }
  entryHint();
});
$("entry-form").addEventListener("submit", (ev) => {
  const f = readEntryForm();
  if (f.error) { ev.preventDefault(); $("e-error").textContent = f.error; return; }
  change((s) => {
    const id = editing && editing.entry.id;
    const target = id ? (s.active && s.active.id === id ? s.active : s.entries.find((x) => x.id === id)) : newEntry({});
    if (!target) return;
    const p = s.projects.find((x) => x.id === $("e-project").value);
    const projectChanged = target.projectId !== (p ? p.id : "");
    if (f.running && projectChanged) applyProject(target, s, p ? p.id : "");
    Object.assign(target, { note: $("e-note").value.trim(), projectId: p ? p.id : "", start: f.start, updatedAt: Date.now() });
    if (!f.running) {
      if (projectChanged || !id) target.currency = p ? p.currency : s.settings.currency;
      Object.assign(target, { end: f.end, breakMs: f.breakMs, breakStart: null, billable: $("e-billable").checked, rate: Math.max(0, Number($("e-rate").value) || 0) });
      if (!id) s.entries.push(target);
    } else {
      if (target.breakStart && target.breakStart < f.start) target.breakStart = f.start;
      target.breakMs = Math.min(target.breakMs, Math.max(0, Date.now() - f.start));
    }
  });
  if (!f.running) {
    const [from, to] = currentRange();
    toast(f.start >= from && f.start < to ? "Saved." : "Saved. It is outside the period shown below.");
  }
});
$("add-entry").addEventListener("click", () => openEntry(null));

/* Projects */
let editingProject = "";
const currencyOptions = (select, value) => {
  select.replaceChildren(...T.CURRENCIES.map((c) => h("option", { value: c }, c)));
  select.value = value;
};
function projectFormFor(p) {
  editingProject = p ? p.id : "";
  $("project-form-title").textContent = p ? `Edit ${p.name}` : "New project";
  $("p-name").value = p ? p.name : "";
  $("p-client").value = p ? p.client : "";
  $("p-rate").value = p && p.rate ? p.rate : "";
  currencyOptions($("p-currency"), p ? p.currency : state.settings.currency);
  $("p-save").textContent = p ? "Save project" : "Add project";
  $("p-cancel").hidden = !p;
}
function renderProjectList() {
  $("project-list").replaceChildren(...state.projects.map((p) => h("li", { class: p.archived ? "is-archived" : "" },
    h("span", {}, h("strong", {}, p.name), h("span", { class: "muted" }, [p.client, p.rate ? `${T.money(p.rate, p.currency)}/hour` : "No rate", p.archived ? "archived" : ""].filter(Boolean).join(", "))),
    h("span", { class: "btn-row" },
      h("button", { type: "button", class: "btn", "aria-label": `Edit ${p.name}`, onclick: () => { projectFormFor(p); $("p-name").focus(); } }, "Edit"),
      h("button", { type: "button", class: "btn btn-quiet", "aria-label": `${p.archived ? "Restore" : "Archive"} ${p.name}`, onclick: () => { change((s) => { const x = s.projects.find((y) => y.id === p.id); if (x) Object.assign(x, { archived: !x.archived, updatedAt: Date.now() }); }); renderProjectList(); } }, p.archived ? "Restore" : "Archive")))));
}
function openProjects() {
  projectFormFor(null);
  renderProjectList();
  $("projects-dialog").showModal();
}
$("open-projects").addEventListener("click", openProjects);
$("p-cancel").addEventListener("click", () => projectFormFor(null));
$("project-form").addEventListener("submit", (ev) => {
  ev.preventDefault();
  const name = $("p-name").value.trim();
  if (!name) return;
  const fields = { name, client: $("p-client").value.trim(), rate: Math.max(0, Number($("p-rate").value) || 0), currency: $("p-currency").value, updatedAt: Date.now() };
  const id = editingProject || T.newId();
  const isNew = !editingProject;
  change((s) => {
    const p = s.projects.find((x) => x.id === id);
    if (p) Object.assign(p, fields);
    else s.projects.push({ id, archived: false, ...fields });
  });
  if (isNew && !state.active) $("punch-project").value = id;
  projectFormFor(null);
  renderProjectList();
  toast(isNew ? `Added ${name}.` : `Saved ${name}.`);
});

/* Settings */
$("open-settings").addEventListener("click", () => {
  const s = state.settings;
  $("s-name").value = s.name;
  $("s-round").value = s.round;
  $("s-week").value = String(s.weekStart);
  currencyOptions($("s-currency"), s.currency);
  $("settings-dialog").showModal();
});
$("settings-form").addEventListener("submit", () => {
  change((s) => { s.settings = { name: $("s-name").value.trim(), round: $("s-round").value, weekStart: Number($("s-week").value), currency: $("s-currency").value }; });
  toast("Settings saved.");
});

/* ---------- Export, backup, print ---------- */
const fileSpan = () => {
  const rows = shownEntries();
  return `${T.localDate(rows[rows.length - 1].start)}_to_${T.localDate(rows[0].start)}`;
};
$("x-csv").addEventListener("click", () => {
  // The leading BOM lets Excel read accented and non-Latin text correctly.
  download(`timesheet_${fileSpan()}.csv`, "\ufeff" + T.toCsv(shownEntries(), state.projects, state.settings), "text/csv;charset=utf-8");
  toast("CSV downloaded. It opens in Excel and Google Sheets.");
  track("timesheet_export", { format: "csv" });
});
$("x-copy").addEventListener("click", async () => {
  const rows = shownEntries();
  const sum = T.summarize(rows, state.settings);
  const lines = [`Timesheet, ${rangeText()}`];
  for (const [date, list] of [...T.groupBy(rows, (e) => T.localDate(e.start))].reverse()) {
    lines.push("", dayTitle(date));
    for (const e of list.slice().reverse()) lines.push(`- ${timeOf(e.start)} to ${timeOf(e.end)}, ${T.hoursOf(e, state.settings).toFixed(2)} h: ${[e.note, projectOf(e) && projectOf(e).name].filter(Boolean).join(", ") || "No description"}`);
  }
  lines.push("", `Total: ${sum.hours.toFixed(2)} hours${moneyList(sum.money) ? `, ${moneyList(sum.money)}` : ""}`);
  toast((await copyText(lines.join("\n"))) ? "Summary copied." : "Could not copy. Your browser blocked it.");
  track("timesheet_export", { format: "copy" });
});

function buildPrintSheet() {
  const rows = shownEntries().slice().reverse();
  const sum = T.summarize(rows, state.settings);
  const only = ui.project && ui.project !== "none" ? state.projects.find((p) => p.id === ui.project) : null;
  const facts = [["From", state.settings.name], ["Client", only && only.client], ["Project", only && only.name], ["Period", rangeText()], ["Time zone", Intl.DateTimeFormat().resolvedOptions().timeZone]].filter(([, v]) => v);
  const cell = (t, right) => h("td", { class: right ? "right" : "" }, t);
  return h("section", { id: "print-sheet" },
    h("h1", {}, "Timesheet"),
    h("dl", {}, facts.map(([k, v]) => h("div", {}, h("dt", {}, k), h("dd", {}, v)))),
    h("table", {},
      h("thead", {}, h("tr", {}, ["Date", "In", "Out", "Break", "Work", "Hours", "Rate", "Amount"].map((t, i) => h("th", { scope: "col", class: i > 4 ? "right" : "" }, t)))),
      h("tbody", {}, rows.map((e) => {
        const p = projectOf(e);
        const amount = T.amountOf(e, state.settings);
        return h("tr", {}, cell(dayTitle(T.localDate(e.start))), cell(timeOf(e.start)), cell(timeOf(e.end)), cell(e.breakMs >= 30000 ? `${Math.round(e.breakMs / 60000)} min` : ""),
          cell([e.note, !only && p ? projectLabel(p) : ""].filter(Boolean).join(", ")), cell(T.hoursOf(e, state.settings).toFixed(2), true), cell(e.billable && e.rate ? T.money(e.rate, e.currency) : "", true), cell(amount ? T.money(amount, e.currency) : e.billable ? "" : "Not billable", true));
      }))),
    h("p", { class: "print-total" }, `Total: ${sum.hours.toFixed(2)} hours`, moneyList(sum.money) ? `, ${moneyList(sum.money)}` : "")
  );
}
$("x-pdf").addEventListener("click", () => {
  const old = $("print-sheet");
  if (old) old.remove();
  document.body.append(buildPrintSheet());
  document.body.classList.add("print-sheet-only");
  const title = document.title;
  document.title = `timesheet_${fileSpan()}`; // becomes the PDF file name
  addEventListener("afterprint", () => {
    document.body.classList.remove("print-sheet-only");
    document.title = title;
    if ($("print-sheet")) $("print-sheet").remove();
  }, { once: true });
  track("timesheet_export", { format: "pdf" });
  window.print();
});

$("x-backup").addEventListener("click", () => {
  download(`digitalclockapp-time-backup_${T.localDate(Date.now())}.json`, JSON.stringify({ app: "digitalclockapp-time-tracker", ...read() }, null, 2), "application/json");
  toast("Backup downloaded. Keep it somewhere safe.");
});
$("x-restore").addEventListener("click", () => $("restore-file").click());
$("restore-file").addEventListener("change", async (ev) => {
  const file = ev.target.files[0];
  ev.target.value = "";
  if (!file) return;
  let incoming = null;
  try { if (file.size < 20e6) incoming = T.cleanState(JSON.parse(await file.text())); } catch { incoming = null; }
  if (!incoming) { toast("That file is not a time tracker backup."); return; }
  const before = read();
  change((s) => { Object.assign(s, T.mergeStates(s, incoming)); });
  toast(`Backup restored: ${incoming.entries.length} entries read.`, { label: "Undo", run: () => { save(KEYS.tracker, before); state = read(); render(); } });
});

/* ---------- Go ---------- */
onOtherTab(KEYS.tracker, () => { state = read(); render(); });
window.addEventListener("dca:format", render);
render();
let slow = 0;
setInterval(() => {
  if (!state.active) return;
  tick();
  slow += 1;
  if (slow % 30 === 0) renderTotals();
}, 1000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) { tick(); renderTotals(); } });
