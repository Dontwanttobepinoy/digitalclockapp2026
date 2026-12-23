import test from "node:test";
import assert from "node:assert/strict";
import * as D from "../src/assets/js/lib/duration.js";
import { wallToEpoch } from "../src/assets/js/lib/time.js";

const S = 1000, M = 60 * S, HR = 60 * M;
const len = (h, m = 0, s = 0) => h * HR + m * M + Math.round(s * S);
const row = (h, m = "", s = "", sign = 1) => ({ sign, h: String(h), m: String(m), s: String(s) });
const at = (h, m = 0, s = 0) => h * 3600 + m * 60 + s;

test("a box takes whole numbers and decimals, with a dot or a comma", () => {
  const good = { "": 0, " ": 0, "0": 0, "45": 45, "1.5": 1.5, "1,5": 1.5, ".5": 0.5, "2.": 2, "0045": 45, " 7 ": 7 };
  for (const [text, want] of Object.entries(good)) assert.equal(D.parseNumber(text), want, `"${text}"`);
  for (const text of ["x", "-5", "1:45", "1.2.3", ".", "1 2", "12345678", "1e5"]) assert.equal(D.parseNumber(text), null, text);
  assert.equal(D.parseNumber(undefined), 0);
});

test("adding: 60 minutes carry over into an hour", () => {
  const sum = (...rows) => D.lengthText(D.addUp(rows).total);
  assert.equal(sum(row(1, 45), row(2, 30)), "4h 15m"); // the example in the page
  assert.equal(sum(row(1, 45), row(2, 30), row(0, 50)), "5h 05m");
  assert.equal(sum(row(0, 90)), "1h 30m");
  assert.equal(sum(row("1.5")), "1h 30m");
  assert.equal(sum(row("", "", 3661)), "1h 01m 01s");
  assert.equal(sum(row("", 59, 59), row("", "", 1)), "1h 00m");
  assert.equal(sum(row(0, 1, "12.34"), row(0, 1, "12.67")), "0h 02m 25.01s");
  assert.equal(sum(...Array.from({ length: 200 }, () => row("", "", "0.1"))), "0h 00m 20s"); // no drift
});
test("subtracting: an hour is borrowed, and the total can go below zero", () => {
  const sum = (...rows) => D.lengthText(D.addUp(rows).total);
  assert.equal(sum(row(5, 10), row(2, 45, "", -1)), "2h 25m"); // the example in the page
  assert.equal(sum(row(1), row(0, 0, 1, -1)), "0h 59m 59s");
  assert.equal(sum(row(1), row(1, 45, "", -1)), "\u22120h 45m");
  assert.equal(sum(row(1), row(1, "", "", -1)), "0h 00m");
});
test("empty rows do not count, rows that cannot be read are named and left out", () => {
  const out = D.addUp([row(""), row(1, 30), row("x", 5), row(0), row(2)]);
  assert.deepEqual([out.total, out.count, out.wrong], [len(3, 30), 3, [2]]);
  assert.deepEqual(D.addUp([]), { total: 0, count: 0, taken: 0, wrong: [], average: null });
  assert.equal(D.addUp([row(3), row(1, "", "", -1), row("", "", "", -1)]).taken, 1);
});
test("the average is for two or more times that were all added", () => {
  const average = (...rows) => { const { average: a } = D.addUp(rows); return a === null ? null : D.lengthText(a); };
  assert.equal(average(row(1, 45), row(2, 30), row(0, 50)), "1h 41m 40s");
  assert.equal(average(row(0, 4, 10), row(0, 5, 11)), "0h 04m 41s"); // 4:40.5 to the nearest second
  assert.equal(average(row(0, 0, "10.1"), row(0, 0, "10.2")), "0h 00m 10.15s");
  assert.equal(average(row(1)), null);
  assert.equal(average(row(3), row(1, "", "", -1)), null);
});

test("a pasted column from a spreadsheet becomes rows", () => {
  const rows = (text) => D.parseList(text)?.map((r) => `${r.sign < 0 ? "-" : ""}${r.h}|${r.m}|${r.s}`);
  assert.deepEqual(rows("1:45\n2:30\n0:50\n"), ["1|45|", "2|30|", "0|50|"]);
  assert.deepEqual(rows("Hours\r\n1:45\r\n\r\n2:30"), ["1|45|", "2|30|"]); // title and empty line
  assert.deepEqual(rows("1:45:00\t2:30:15"), ["1|45|00", "2|30|15"]);
  assert.deepEqual(rows("1:45, 2:30, 0:50"), ["1|45|", "2|30|", "0|50|"]);
  assert.deepEqual(rows("1:45,2:30,0:50"), ["1|45|", "2|30|", "0|50|"]);
  assert.deepEqual(rows("7.75\n8\n6,5"), ["7.75||", "8||", "6,5||"]); // decimal hours
});
test("lengths in words, sums on one line, and video lengths", () => {
  const rows = (text) => D.parseList(text)?.map((r) => `${r.sign < 0 ? "-" : ""}${r.h}|${r.m}|${r.s}`);
  assert.deepEqual(rows("1h 45m + 2h 30m - 15m"), ["1|45|", "2|30|", "-|15|"]);
  assert.deepEqual(rows("1:45 \u2212 0:15"), ["1|45|", "-0|15|"]);
  assert.deepEqual(rows("1 hour and 45 minutes; 90 min; 30 seconds; 1h45; 2 hrs"), ["1|45|", "|90|", "||30", "1|45|", "2||"]);
  assert.deepEqual(rows("1:02:33\n12:34\n3:05"), ["1|02|33", "|12|34", "|3|05"]); // minutes and seconds next to a longer one
  assert.equal(D.lengthText(D.addUp(D.parseList("1:02:33\n12:34\n3:05")).total), "1h 18m 12s");
  for (const text of ["", "hello", "9:15 am", "1:75", "Total 4:15", "12:34:56:78", "\n\n"]) assert.equal(D.parseList(text), null, text);
});

test("times of day can have seconds", () => {
  assert.equal(D.parseTime("9"), at(9));
  assert.equal(D.parseTime("9:15:30"), at(9, 15, 30));
  assert.equal(D.parseTime("9:15:30 pm"), at(21, 15, 30));
  assert.equal(D.parseTime("17:40:05"), at(17, 40, 5));
  assert.equal(D.parseTime("5", { end: true, after: at(9) }), at(17));
  assert.equal(D.parseTime("5:30:10", { end: true, after: at(9, 15, 30) }), at(17, 30, 10));
  assert.equal(D.parseTime("6", { end: true, after: at(22) }), at(6));
  assert.equal(D.parseTime("5", { end: true, after: at(9), h24: true }), at(5));
  for (const text of ["", "x", "9:75", "9:15:75", "25:00:00"]) assert.equal(D.parseTime(text), null, text);
});
test("between two times, past midnight and with a break", () => {
  const span = (start, end, more = {}) => { const r = D.between({ start, end, ...more }); return r.error || `${D.lengthText(r.length)}${r.nextDay ? " next day" : ""}`; };
  assert.equal(span(at(9), at(17)), "8h 00m");
  assert.equal(span(at(9), at(17), { brk: 30 }), "7h 30m");
  assert.equal(span(at(9, 15), at(17, 40)), "8h 25m");
  assert.equal(span(at(22, 15), at(6, 45)), "8h 30m next day");
  assert.equal(span(at(22, 15), at(6, 45), { brk: 45 }), "7h 45m next day");
  assert.equal(span(at(10, 15, 30), at(11, 2, 10)), "0h 46m 40s");
  assert.equal(span(at(9), at(9)), "0h 00m");
  assert.match(span(at(9), at(10), { brk: 90 }), /break is longer/);
});
test("with dates it counts the days, and the hour when clocks change", () => {
  const zone = "America/New_York";
  const span = (startDate, start, endDate, end, z = zone) => { const r = D.between({ start, end, startDate, endDate, zone: z }); return r.error || [D.lengthText(r.length), r.jump]; };
  assert.deepEqual(span("2026-12-24", at(9), "2026-12-26", at(12, 25)), ["51h 25m", 0]);
  assert.deepEqual(span("2027-03-13", at(22), "2027-03-14", at(8)), ["9h 00m", 60]); // the night clocks go forward
  assert.deepEqual(span("2027-11-06", at(22), "2027-11-07", at(8)), ["11h 00m", -60]); // and back
  assert.deepEqual(span("2027-03-13", at(22), "2027-03-14", at(8), "Asia/Manila"), ["10h 00m", 0]);
  assert.deepEqual(span("2026-12-31", at(23, 59, 50), "2027-01-01", at(0, 0, 5)), ["0h 00m 15s", 0]);
  assert.match(span("2026-12-24", at(17), "2026-12-24", at(9)), /before the start/);
});

test("hours from now cross days, years and clock changes", () => {
  const now = wallToEpoch("2026-12-31", 15 * 60 + 5, "Asia/Manila");
  const view = (hours, format = 12) => { const v = D.momentView(now + hours * HR, now, "Asia/Manila", format); return `${v.clock}, ${v.day}, ${v.date}`; };
  assert.equal(view(8), "11:05 pm, Today, Thursday, December 31, 2026");
  assert.equal(view(8, 24), "23:05, Today, Thursday, December 31, 2026");
  assert.equal(view(12), "3:05 am, Tomorrow, Friday, January 1, 2027");
  assert.equal(view(72), "3:05 pm, In 3 days, Sunday, January 3, 2027");
  assert.equal(view(-24), "3:05 pm, Yesterday, Wednesday, December 30, 2026");
  assert.equal(view(-72), "3:05 pm, 3 days ago, Monday, December 28, 2026");
  const night = wallToEpoch("2027-03-13", 20 * 60, "America/New_York");
  assert.equal(D.momentView(night + 24 * HR, night, "America/New_York", 12).clock, "9:00 pm"); // clocks went forward in between
});
test("the shortcut on the page: 12 less, then am and pm swap", () => {
  const swap = (h) => (h + 12) % 24;
  for (let hour = 0; hour < 24; hour += 1) for (const ahead of [6, 7, 8, 9, 10, 11]) assert.equal((hour + ahead) % 24, swap((hour - (12 - ahead) + 24) % 24));
});

test("one length, shown in every unit", () => {
  assert.deepEqual(D.inUnits(len(5, 5)), { hours: "5.08", minutes: "305", seconds: "18,300" });
  assert.deepEqual(D.inUnits(len(8, 25)), { hours: "8.42", minutes: "505", seconds: "30,300" });
  assert.deepEqual(D.inUnits(len(0, 0, 30)), { hours: "0.01", minutes: "0.5", seconds: "30" });
  assert.deepEqual(D.inUnits(-len(1, 30)), { hours: "\u22121.50", minutes: "\u221290", seconds: "\u22125,400" });
  assert.deepEqual(D.inUnits(-10 * S), { hours: "0.00", minutes: "\u22120.17", seconds: "\u221210" });
  assert.deepEqual(D.inUnits(0), { hours: "0.00", minutes: "0", seconds: "0" });
  assert.equal(D.lengthText(len(1234, 5)), "1,234h 05m");
  assert.equal(D.daysText(len(26, 15)), "1 day 2h 15m");
  assert.equal(D.daysText(len(72)), "3 days");
  assert.equal(D.lengthWords(len(5, 5, 30)), "5 hours 5 minutes 30 seconds");
  assert.equal(D.lengthWords(len(1, 1, 1)), "1 hour 1 minute 1 second");
  assert.equal(D.lengthWords(-len(0, 45)), "minus 45 minutes");
  assert.equal(D.lengthWords(0), "0 minutes");
});
