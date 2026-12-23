import test from "node:test";
import assert from "node:assert/strict";
import * as H from "../src/assets/js/lib/hours.js";

const at = (h, m = 0) => h * 60 + m;
const shift = (a, b, brk = 0) => ({ in: a, out: b, brk });
const card = (o = {}, days = []) => {
  const c = { ...H.emptyCard("America/New_York"), ...o };
  days.forEach((d, i) => { c.weeks[Math.floor(i / 7)] ||= H.emptyWeek(); c.weeks[Math.floor(i / 7)][i % 7] = Array.isArray(d) ? d : [d]; });
  return c;
};
const hours = (n) => shift(0, Math.round(n * 60)); // a shift of n hours from midnight

test("times are read the way people type them", () => {
  const same = { "9": at(9), "09": at(9), "930": at(9, 30), "9:30": at(9, 30), "9.30": at(9, 30), "9h30": at(9, 30), " 9 30 am ": at(9, 30), "9a": at(9), "5p": at(17), "5:30 P.M.": at(17, 30), "12a": 0, "12p": at(12), noon: at(12), midnight: 0, "17": at(17), "1730": at(17, 30), "0:30": 30, "24:00": 0, "17:30pm": at(17, 30) };
  for (const [text, want] of Object.entries(same)) assert.equal(H.parseClock(text), want, text);
  for (const text of ["", "abc", "25", "9:75", "9:5", "99", "12345", "24:30", "13am", "-5"]) assert.equal(H.parseClock(text), null, text);
});
test("am or pm is worked out when it is left off", () => {
  assert.equal(H.parseClock("1"), at(13)); // a shift that starts at 1 is 1 pm
  assert.equal(H.parseClock("12"), at(12));
  assert.equal(H.parseClock("5", { end: true }), at(17));
  assert.equal(H.parseClock("5", { after: at(9) }), at(17));
  assert.equal(H.parseClock("12", { after: at(9) }), at(12));
  assert.equal(H.parseClock("6", { after: at(22) }), at(6)); // night shift
  assert.equal(H.parseClock("9", { after: at(9) }), at(21));
  assert.equal(H.parseClock("5", { h24: true, after: at(9) }), at(5)); // 24-hour users mean what they type
});
test("breaks and hours are read in minutes", () => {
  const breaks = { "": 0, "30": 30, "45m": 45, "0:30": 30, "1:15": 75, "1h": 60, "1h15": 75, "1 hour": 60, "0.5": 30, "90 min": 90 };
  for (const [text, want] of Object.entries(breaks)) assert.equal(H.parseBreak(text), want, text);
  for (const text of ["x", "1:75", "-30"]) assert.equal(H.parseBreak(text), null, text);
  const typed = { "5": 300, "5.5": 330, "5:30": 330, "5h30m": 330, "2,25": 135, "45 min": 45, ".5h": 30 };
  for (const [text, want] of Object.entries(typed)) assert.equal(H.parseHours(text), want, text);
  for (const text of ["", ".", "x", "-1"]) assert.equal(H.parseHours(text), null, text);
});
test("rates are read with or without a thousands comma", () => {
  const typed = { "20": 20, "20.50": 20.5, "$ 20": 20, "1,250": 1250, "1,250.75": 1250.75, "12,50": 12.5, ".5": 0.5, "20.": 20 };
  for (const [text, want] of Object.entries(typed)) assert.equal(H.parseMoney(text), want, text);
  for (const text of ["", ".", "x", "-5", "1.2.3"]) assert.equal(H.parseMoney(text), null, text);
});
test("one shift: breaks, midnight and mistakes", () => {
  assert.equal(H.shiftMinutes(shift(at(9, 10), at(17, 40), 45)).minutes, at(7, 45));
  const night = H.shiftMinutes(shift(at(22), at(6), 30));
  assert.equal(night.minutes, at(7, 30));
  assert.equal(night.nextDay, true);
  assert.match(H.shiftMinutes(shift(at(9), at(9))).error, /same/);
  assert.match(H.shiftMinutes(shift(at(9), at(10), 90)).error, /break/i);
  assert.equal(H.shiftMinutes(shift(at(9), null)).missing, "out");
});
test("decimal hours are not hours and minutes with a dot", () => {
  assert.equal(H.decimal(at(7, 45)), "7.75");
  assert.equal(H.decimal(at(8, 20)), "8.33");
  assert.equal(H.hoursText(at(42, 5)), "42h 05m");
});

const example = [shift(at(9, 10), at(17, 40), 45), shift(at(8, 55), at(18, 5), 30), shift(at(9), at(18), 30), shift(at(8, 30), at(18, 5), 45), shift(at(9), at(18, 15), 30)];
test("the week in the home page explainer: 42 h 30 min is $875 at $20 an hour", () => {
  const t = H.totals(card({ rate: 20 }, example));
  assert.deepEqual([t.total, t.regular, t.overtime], [at(42, 30), at(40), at(2, 30)]);
  assert.deepEqual([t.regularPay, t.overtimePay, t.pay], [800, 75, 875]);
});
test("overtime rules", () => {
  const ten = Array.from({ length: 5 }, () => hours(10));
  const split = (rule, days = ten, extra = {}) => { const t = H.totals(card({ rule, ...extra }, days)); return [t.regular / 60, t.overtime / 60, t.double / 60]; };
  assert.deepEqual(split("none"), [50, 0, 0]);
  assert.deepEqual(split("us"), [40, 10, 0]);
  assert.deepEqual(split("daily"), [40, 10, 0]);
  assert.deepEqual(split("both"), [40, 10, 0]); // the same two hours a day are not counted twice
  assert.deepEqual(split("us", [hours(12), hours(12)]), [24, 0, 0]);
  assert.deepEqual(split("daily", [hours(12), hours(12)]), [16, 8, 0]);
  assert.deepEqual(split("both", Array.from({ length: 6 }, () => hours(8))), [40, 8, 0]);
  assert.deepEqual(split("own", ten, { daily: 0, weekly: 44 }), [44, 6, 0]); // Ontario
});
test("California: daily overtime, double time after 12 hours and the seventh day", () => {
  const split = (days) => { const w = H.splitWeek(days.map((h) => h * 60), { rule: "california" }); return [w.regular / 60, w.overtime / 60, w.double / 60]; };
  assert.deepEqual(split([14, 0, 0, 0, 0, 0, 0]), [8, 4, 2]);
  assert.deepEqual(split([8, 8, 8, 8, 8, 8, 0]), [40, 8, 0]);
  assert.deepEqual(split([4, 4, 4, 4, 4, 4, 10]), [24, 8, 2]); // all seven days worked
  assert.deepEqual(split([4, 4, 4, 4, 4, 0, 10]), [28, 2, 0]); // a day off, so no seventh-day rule
});
test("when can I leave: the time out that makes 40 hours, or an 8-hour day", () => {
  const open = { in: at(9), out: null, brk: 30 };
  const four = example.slice(0, 4); // 33 h 45 min by Thursday
  assert.deepEqual(H.finishBy(card({}, [...four, open])), { week: 0, day: 4, kind: "week", goal: 2400, at: at(15, 45) });
  assert.deepEqual(H.finishBy(card({}, [open])), { week: 0, day: 0, kind: "day", goal: 480, at: at(17, 30) });
  assert.equal(H.finishBy(card({}, [{ in: at(22), out: null, brk: 0 }])).at, at(6)); // past midnight
  assert.equal(H.finishBy(card({}, [[shift(at(8), at(12)), { in: at(13), out: null, brk: 0 }]])).at, at(17)); // second half of a split day
  assert.equal(H.finishBy(card({}, four)), null); // nothing open
  assert.equal(H.finishBy(card({}, [open, open])), null); // two open days
  assert.equal(H.finishBy(card({}, [...Array(4).fill(hours(12)), open])).kind, "day"); // already past 40
});
test("each week has its own 40 hours", () => {
  const t = H.totals(card({}, [...Array(5).fill(hours(10)), hours(0), hours(0), ...Array(5).fill(hours(6))].map((s) => (s.out ? s : H.emptyShift()))));
  assert.deepEqual([t.total / 60, t.regular / 60, t.overtime / 60], [80, 70, 10]);
});
test("pay uses exact minutes, so three 20-minute jobs pay a full hour", () => {
  const t = H.totals(card({ rate: 20, rule: "none" }, [[shift(540, 560), shift(600, 620), shift(660, 680)]]));
  assert.equal(t.total, 60);
  assert.equal(t.pay, 20);
  assert.equal(H.payFor(1, 0.3), 0.01); // half a cent rounds up
});
test("defaults follow the visitor's country", () => {
  assert.deepEqual(["rule", "times", "currency"].map((k) => H.emptyCard("Asia/Manila")[k]), ["daily", 1.25, "PHP"]);
  assert.deepEqual(["rule", "times", "currency"].map((k) => H.emptyCard("America/Indiana/Knox")[k]), ["us", 1.5, "USD"]);
  assert.equal(H.emptyCard("Europe/London").rule, "none");
  assert.equal(H.emptyCard("America/Toronto").rule, "none");
});
test("saved cards are cleaned before use", () => {
  assert.equal(H.cleanCard(null), null);
  assert.equal(H.cleanCard({ weeks: "x" }), null);
  const c = H.cleanCard({ start: "2027-02-30", rate: -5, rule: "x", currency: "ZZZ", times: "2", weeks: [[[{ in: 540, out: 99999, brk: "x" }], null, "x"], ...Array(9).fill([])] });
  assert.deepEqual([c.start, c.rate, c.rule, c.currency, c.times, c.weeks.length], ["", 0, "none", "USD", 1.5, 5]);
  assert.deepEqual(c.weeks[0][0], [{ in: 540, out: null, brk: 0 }]);
  assert.ok(c.weeks.every((w) => w.length === 7 && w.every((d) => d.length)));
  const good = card({ rate: 20, start: "2026-12-21" }, example);
  assert.deepEqual(H.cleanCard(JSON.parse(JSON.stringify(good))), good);
});
test("days, dates and the spreadsheet", () => {
  assert.deepEqual(H.dayName(card(), 0, 0), { name: "Monday", date: "" });
  const c = card({ start: "2026-12-20", rate: 20, name: "=evil" }, example);
  assert.deepEqual(H.dayName(c, 0, 0), { name: "Sunday", date: "Dec 20" });
  assert.deepEqual(H.dayName(c, 1, 6), { name: "Saturday", date: "Jan 2" });
  assert.equal(H.periodText(c), "Dec 20, 2026 to Dec 26, 2026");
  const csv = H.toCsv(c, (m) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`).split("\r\n");
  assert.equal(csv[1], "Sunday,Dec 20,9:10,17:40,45,7:45,7.75");
  assert.ok(csv.includes("Overtime,2.50,30.00,75.00"));
  assert.ok(csv.includes("Total,42.50,,875.00"));
});

test("overtime pay", () => {
  const pay = (rate, regular, overtime, times) => H.overtimePay({ rate, regular, overtime, times });
  assert.deepEqual(pay(20, 2400, 300, 1.5), { rate: 30, regularPay: 800, pay: 150, extra: 50, total: 950 });
  assert.deepEqual(pay(7.25, 2400, 300, 1.5), { rate: 10.875, regularPay: 290, pay: 54.38, extra: 18.13, total: 344.38 });
  assert.deepEqual(pay(100, 480, 120, 1.25), { rate: 125, regularPay: 800, pay: 250, extra: 50, total: 1050 });
  assert.deepEqual(pay(17.5, 0, 330, 2), { rate: 35, regularPay: 0, pay: 192.5, extra: 96.25, total: 192.5 });
  assert.equal(pay(0, 2400, 300, 1.5).total, 0);
});
