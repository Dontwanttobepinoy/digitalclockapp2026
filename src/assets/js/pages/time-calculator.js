// Time calculator: a list of times that are added or taken away. The list lasts until the tab is closed.
import { $, toast, copyText, selectOnFocus, track } from "../lib/dom.js";
import { addUp, rowLength, parseList, lengthText, daysText, inUnits } from "../lib/duration.js";
import { showLength } from "../lib/calc-panel.js";

const KEY = "dca_time_rows_v1", KEYS = ["h", "m", "s"], MAX = 300, DAY = 86400000;
const list = $("calc-rows");
const mould = list.querySelector(".calc-row").cloneNode(true);
const rowsOf = () => [...list.children];
const boxes = (row) => KEYS.map((key) => row.querySelector(`[data-key="${key}"]`));
const read = () => rowsOf().map((row) => {
  const [h, m, s] = boxes(row).map((el) => el.value);
  return { sign: Number(row.querySelector("[data-sign]").dataset.sign), h, m, s };
});
const isEmpty = (row) => boxes(row).every((el) => !el.value.trim());

/* ---------- Rows ---------- */
function setSign(row, sign) {
  const btn = row.querySelector("[data-sign]");
  btn.dataset.sign = String(sign);
  btn.textContent = sign < 0 ? "\u2212" : "+";
  btn.setAttribute("aria-label", sign < 0 ? "Taken away. Switch to add" : "Added. Switch to subtract");
  row.classList.toggle("is-minus", sign < 0);
}
function fill(row, { sign, h, m, s }) {
  boxes(row).forEach((el, i) => { el.value = [h, m, s][i]; });
  setSign(row, sign);
}
function addRow(before = null) {
  const row = mould.cloneNode(true);
  boxes(row).forEach((el) => { el.value = ""; });
  list.insertBefore(row, before);
  return row;
}
/** There is always an empty row at the end, so nobody has to ask for one. */
function tidy() {
  while (list.children.length < 3 || (list.children.length < MAX && !isEmpty(list.lastElementChild))) addRow();
  rowsOf().forEach((row, i) => {
    row.setAttribute("aria-label", `Time ${i + 1}`);
    const remove = row.querySelector(".shift-btn");
    remove.setAttribute("aria-label", `Remove time ${i + 1}`);
    remove.style.visibility = isEmpty(row) && (list.children.length <= 3 || row === list.lastElementChild) ? "hidden" : "";
  });
}
function setRows(rows) {
  list.replaceChildren();
  rows.forEach((values) => fill(addRow(), values));
  update();
}

/* ---------- The total ---------- */
function update(quiet) {
  tidy();
  const rows = read();
  const { total, count, taken, wrong, average } = addUp(rows);
  rowsOf().forEach((row, i) => boxes(row).forEach((el, k) => el.toggleAttribute("aria-invalid", wrong.includes(i) && rowLength({ [KEYS[k]]: el.value }) === null)));
  $("calc-error").textContent = wrong.length ? "Type numbers only, like 45 or 1.5. A row that cannot be read is left out." : "";
  const added = count - taken;
  const note = !count ? "Type a time to see the total here." : [
    Math.abs(total) >= DAY ? `That is ${daysText(total)}.` : "",
    `${added} time${added === 1 ? "" : "s"} added${taken ? `, ${taken} taken away` : ""}.`,
    average === null ? "" : `Average: ${lengthText(average)}.`
  ].filter(Boolean).join(" ");
  showLength(total, note, quiet ? undefined : "Total");
  $("calc-copy").disabled = !count;
  $("calc-clear").disabled = rowsOf().every(isEmpty);
  try { sessionStorage.setItem(KEY, JSON.stringify(rows.filter((r) => [r.h, r.m, r.s].some(Boolean)))); } catch { /* private window: the list is gone after a refresh */ }
}
let counted = false;
function count() { // tells us that the calculator was used, never what was typed
  if (counted || addUp(read()).count < 2) return;
  counted = true;
  track("time_calculated", { mode: "add" });
}

/* ---------- Typing ---------- */
list.addEventListener("input", (e) => {
  const el = e.target, row = el.closest(".calc-row"), key = el.dataset.key;
  const typed = el.value;
  const sign = typed.match(/^\s*([+\-\u2212])/); // a sign typed in front counts for the whole row
  if (sign) { setSign(row, sign[1] === "+" ? 1 : -1); el.value = typed.replace(sign[0], ""); }
  // 1:45 and 1h45 typed in one go: the colon moves on to the next box
  if ((key === "h" && /\d\s*[:h]$/i.test(el.value)) || (key === "m" && /\d\s*[:m]$/i.test(el.value))) {
    el.value = el.value.replace(/\s*[:hm]$/i, "");
    boxes(row)[KEYS.indexOf(key) + 1].focus();
  }
  update();
});
list.addEventListener("focusout", count);
list.addEventListener("keydown", (e) => {
  if (!e.target.matches("input") || !["Enter", "ArrowDown", "ArrowUp"].includes(e.key)) return;
  const row = e.target.closest(".calc-row");
  const next = e.key === "ArrowUp" ? row.previousElementSibling : row.nextElementSibling;
  if (!next) return;
  e.preventDefault();
  boxes(next)[e.key === "Enter" ? 0 : KEYS.indexOf(e.target.dataset.key)].focus();
});
list.addEventListener("paste", (e) => {
  const text = e.clipboardData?.getData("text") || "";
  if (!/[^\d.,\s]|\S\s+\S/.test(text.trim())) return; // one plain number goes in the box it was pasted in
  e.preventDefault();
  const pasted = parseList(text);
  if (!pasted) return toast("That list could not be read. Use times like 1:45 or 1h 45m.");
  const before = read();
  const at = rowsOf().indexOf(e.target.closest(".calc-row"));
  let end = at + 1; // empty rows below are used up first, as in a spreadsheet
  while (end - at < pasted.length && rowsOf()[end] && isEmpty(rowsOf()[end])) end += 1;
  const rows = [...before.slice(0, at), ...pasted, ...before.slice(end)];
  if (rows.filter((r) => r.h || r.m || r.s).length > MAX) return toast(`That is too much for one list. It holds ${MAX} times.`);
  setRows(rows);
  boxes(rowsOf()[Math.min(at + pasted.length, list.children.length - 1)])[0].focus();
  if (pasted.length > 1) toast(`${pasted.length} times pasted.`, { label: "Undo", run: () => setRows(before) });
  count();
});
selectOnFocus(list);

/* ---------- Buttons ---------- */
list.addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;
  const row = btn.closest(".calc-row");
  if (btn.dataset.sign) setSign(row, -Number(btn.dataset.sign));
  else {
    const next = row.nextElementSibling || row.previousElementSibling;
    row.remove();
    if (next) boxes(next)[0].focus();
  }
  update();
});
$("calc-clear").addEventListener("click", () => {
  const before = read();
  setRows([]);
  boxes(list.firstElementChild)[0].focus();
  toast("List cleared.", { label: "Undo", run: () => setRows(before) });
});
$("calc-copy").addEventListener("click", async () => {
  const rows = read().filter((r) => rowLength(r) && [r.h, r.m, r.s].some((v) => v.trim()));
  const { total } = addUp(rows);
  const lines = rows.map((r, i) => `${r.sign < 0 ? "\u2212 " : i ? "+ " : "  "}${lengthText(rowLength(r))}`);
  toast((await copyText([...lines, `= ${lengthText(total)} (${inUnits(total).hours} hours)`].join("\n"))) ? "Times and total copied." : "Could not copy. Your browser blocked it.");
  track("time_copied", { mode: "add" });
});

/* ---------- Go ---------- */
let kept = null;
try { kept = JSON.parse(sessionStorage.getItem(KEY)); } catch { kept = null; }
const typedAlready = rowsOf().some((row) => !isEmpty(row)); // before this script was ready
if (!typedAlready && Array.isArray(kept) && kept.length) {
  setRows(kept.slice(0, MAX).map((r) => ({ sign: r?.sign < 0 ? -1 : 1, h: String(r?.h ?? ""), m: String(r?.m ?? ""), s: String(r?.s ?? "") })));
}
update(true);
