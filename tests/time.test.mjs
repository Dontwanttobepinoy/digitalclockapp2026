import test from "node:test";
import assert from "node:assert/strict";
import * as t from "../src/assets/js/lib/time.js";
import { parseCityParam, cityParam, icsEvent } from "../src/assets/js/lib/share.js";
import { findDueAlarm } from "../src/assets/js/lib/alarms.js";

test("Manila to New York shifts by an hour between winter and summer", () => {
  const nyAt = (date) => t.zonedParts(t.slotToEpoch(date, 42, "Asia/Manila"), "America/New_York").hour; // 9 pm in Manila
  assert.equal(nyAt("2027-01-15"), 8);
  assert.equal(nyAt("2027-07-15"), 9);
});
test("half-hour and 45-minute zones", () => {
  const e = Date.UTC(2027, 0, 1, 0, 0);
  assert.equal(t.utcLabel(t.offsetMinutes(e, "Asia/Kolkata")), "UTC+5:30");
  assert.equal(t.utcLabel(t.offsetMinutes(e, "Asia/Kathmandu")), "UTC+5:45");
  assert.equal(t.utcLabel(t.offsetMinutes(e, "America/St_Johns")), "UTC-3:30");
  assert.equal(t.relativeLabel(-210), "-3.5h");
});
test("a slot in the hour skipped by daylight saving still resolves", () => {
  const p = t.zonedParts(t.slotToEpoch("2027-03-14", 5, "America/New_York"), "America/New_York");
  assert.equal(p.dateStr, "2027-03-14");
  assert.ok(p.hour === 1 || p.hour === 3);
});
test("clock and date text", () => {
  assert.equal(t.clockTime(0, 5, 12), "12:05 am");
  assert.equal(t.clockTime(12, 0, 12), "12:00 pm");
  assert.equal(t.clockTime(23, 59, 24, 7), "23:59:07");
  assert.equal(t.shiftDate("2027-12-31", 1), "2028-01-01");
  assert.equal(t.isRealDate("2027-02-30"), false);
  assert.equal(t.centiseconds(3661230), "01:01:01.23");
  assert.equal(t.countdownLabel(1), "00:00:01");
});
test("share links round trip and reject bad zones", () => {
  const cities = [{ name: "São Paulo, SP", region: "Brazil", zone: "America/Sao_Paulo" }];
  assert.deepEqual(parseCityParam(cityParam(cities), t.isValidZone), cities);
  assert.equal(parseCityParam("<script>~x~Not/AZone", t.isValidZone), null);
  assert.equal(parseCityParam("%E0%A4%A", t.isValidZone), null);
  assert.equal(parseCityParam("Asia/Manila", t.isValidZone)[0].name, "Manila");
});
test("calendar file is valid and escaped", () => {
  const ics = icsEvent({ from: Date.UTC(2027, 0, 1, 1), to: Date.UTC(2027, 0, 1, 2), title: "A, B; C", details: "x\n".repeat(60) });
  assert.match(ics, /DTSTART:20270101T010000Z\r\n/);
  assert.match(ics, /SUMMARY:A\\, B\\; C/);
  assert.ok(ics.split("\r\n").every((l) => l.length <= 75));
});

const at = (h, m, d = 23) => Date.UTC(2026, 11, d, h - 8, m); // Manila wall time; Dec 23 is a Wednesday
const alarm = (o) => ({ id: "a", hour: 8, minute: 0, enabled: true, repeatDays: [], ...o });
test("alarm rings once in its minute, in the home zone", () => {
  const st = { lastCheck: at(7, 59), fired: [], snoozes: {} };
  assert.equal(findDueAlarm([alarm()], st, "Asia/Manila", at(7, 59)), null);
  const due = findDueAlarm([alarm()], st, "Asia/Manila", at(8, 0) + 500);
  assert.equal(due.alarm.id, "a");
  assert.equal(findDueAlarm([alarm()], { ...st, fired: [due.key] }, "Asia/Manila", at(8, 0) + 1500), null);
});
test("alarm still rings when a sleeping tab missed the exact minute", () => {
  assert.ok(findDueAlarm([alarm()], { lastCheck: at(7, 58) }, "Asia/Manila", at(8, 3)));
  assert.equal(findDueAlarm([alarm()], { lastCheck: at(7, 58) }, "Asia/Manila", at(9, 0)), null);
});
test("alarm respects weekdays, off switch, creation time and snooze", () => {
  const st = { lastCheck: at(7, 59) };
  assert.equal(findDueAlarm([alarm({ repeatDays: [1] })], st, "Asia/Manila", at(8, 0)), null);
  assert.ok(findDueAlarm([alarm({ repeatDays: [3] })], st, "Asia/Manila", at(8, 0)));
  assert.equal(findDueAlarm([alarm({ enabled: false })], st, "Asia/Manila", at(8, 0)), null);
  assert.equal(findDueAlarm([alarm({ since: at(8, 0) + 5000 })], st, "Asia/Manila", at(8, 0) + 9000), null);
  assert.ok(findDueAlarm([alarm({ enabled: false })], { snoozes: { a: at(8, 5) } }, "Asia/Manila", at(8, 5)).snoozed);
});
