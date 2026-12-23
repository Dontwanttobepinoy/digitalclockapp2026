import test from "node:test";
import assert from "node:assert/strict";
process.env.TZ = "Asia/Manila";
const T = await import("../src/assets/js/lib/tracker-core.js");

const H = 3600000, M = 60000;
const set = { round: "none" };
const start = T.fromLocal("2026-12-21", "22:00"); // a Monday
const entry = (o = {}) => ({ id: "1", projectId: "p", note: "Work", start, end: start + 2 * H, breakMs: 0, breakStart: null, billable: true, rate: 30, currency: "USD", ...o });

test("breaks are not paid", () => {
  assert.equal(T.workedMs(entry({ breakMs: 30 * M })), 1.5 * H);
  assert.equal(T.workedMs(entry({ end: null, breakStart: start + H }), start + 3 * H), H);
});
test("three 20-minute jobs pay for one full hour", () => {
  const list = [0, 1, 2].map((i) => entry({ id: String(i), end: start + 20 * M }));
  const sum = T.summarize(list, set);
  assert.equal(sum.hours, 1);
  assert.deepEqual(sum.money, { USD: 30 });
});
test("rounding rules", () => {
  assert.equal(T.roundMs(7 * M, "n15"), 0);
  assert.equal(T.roundMs(8 * M, "n15"), 15 * M);
  assert.equal(T.roundMs(1 * M, "u15"), 15 * M);
  assert.equal(T.roundMs(15 * M, "u15"), 15 * M);
  assert.equal(T.roundMs(15 * M + 3000, "u15"), 15 * M);
  assert.equal(T.roundMs(7 * M, "none"), 7 * M);
});
test("currencies are never mixed, unbillable time earns nothing", () => {
  const sum = T.summarize([entry(), entry({ id: "2", currency: "PHP", rate: 500 }), entry({ id: "3", billable: false })], set);
  assert.deepEqual(sum.money, { USD: 60, PHP: 1000 });
  assert.equal(sum.hours, 6);
  assert.equal(sum.billableHours, 4);
});
test("a night shift belongs to the day it started", () => {
  const e = entry({ end: start + 9 * H });
  const inDay = (d) => T.filterEntries([e], T.rangeFor("custom", 0, 1, { from: d, to: d })).length;
  assert.equal(inDay("2026-12-21"), 1);
  assert.equal(inDay("2026-12-22"), 0);
});
test("weeks and months", () => {
  const now = T.fromLocal("2026-12-23", "10:00");
  const days = (k, w) => T.rangeFor(k, now, w).map(T.localDate);
  assert.deepEqual(days("week", 1), ["2026-12-21", "2026-12-28"]);
  assert.deepEqual(days("week", 0), ["2026-12-20", "2026-12-27"]);
  assert.deepEqual(days("lastweek", 1), ["2026-12-14", "2026-12-21"]);
  assert.deepEqual(days("lastmonth", 1), ["2026-11-01", "2026-12-01"]);
});
test("CSV quotes text and defuses formulas", () => {
  const csv = T.toCsv([entry({ note: '=HYPERLINK("http://x","y"), ok' })], [{ id: "p", name: "Site", client: "-Acme" }], set);
  const [head, row] = csv.trim().split("\r\n");
  assert.match(head, /^Date,Time in,Time out/);
  assert.equal(row, `2026-12-21,22:00,00:00,2026-12-22,0,2.00,'-Acme,Site,"'=HYPERLINK(""http://x"",""y""), ok",Yes,30.00,60.00,USD`);
});
test("damaged or foreign backups are refused or cleaned", () => {
  assert.equal(T.cleanState({ hello: 1 }), null);
  assert.equal(T.cleanState(null), null);
  const s = T.cleanState({ projects: [{ id: "p", name: "A", rate: -5, currency: "XXX" }], entries: [entry(), { start: "x" }, entry({ id: "2", end: start - 1 })], settings: { round: "evil" } });
  assert.equal(s.entries.length, 1);
  assert.equal(s.projects[0].rate, 0);
  assert.equal(s.projects[0].currency, "USD");
  assert.equal(s.settings.round, "none");
});
test("restoring adds to what is there and keeps the newest copy", () => {
  const now = { ...T.emptyState(), entries: [entry({ note: "new", updatedAt: 5 })] };
  const old = { ...T.emptyState(), entries: [entry({ note: "old", updatedAt: 1 }), entry({ id: "2" })] };
  const m = T.mergeStates(now, old);
  assert.equal(m.entries.length, 2);
  assert.equal(m.entries.find((e) => e.id === "1").note, "new");
});

test("leftover seconds are never billed", () => {
  const e = entry({ end: start + 2 * H + 3600, rate: 20, billable: true });
  assert.equal(T.hoursOf(e, { round: "none" }), 2);
  assert.equal(T.amountOf(e, { round: "none" }), 40);
});
