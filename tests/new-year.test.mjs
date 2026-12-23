import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { newYearIn, timeLeft, midnights, roughly } from "../src/assets/js/lib/new-year.js";
import { isValidZone, zonedParts } from "../src/assets/js/lib/time.js";

const at = (s) => Date.parse(s);
const places = JSON.parse(readFileSync("src/_data/midnights.json", "utf8"));

test("counts to the next January 1 in the chosen zone", () => {
  assert.deepEqual(newYearIn("Asia/Manila", at("2026-12-24T00:00:00Z")), { year: 2027, isDay: false, at: at("2026-12-31T16:00:00Z") });
  assert.equal(newYearIn("America/New_York", at("2026-12-31T16:00:00Z")).at, at("2027-01-01T05:00:00Z"));
  assert.equal(newYearIn("Asia/Kolkata", at("2027-07-01T00:00:00Z")).at, at("2027-12-31T18:30:00Z"));
});

test("January 1 is the day itself, from the first second to the last", () => {
  assert.equal(newYearIn("Asia/Manila", at("2026-12-31T15:59:59.999Z")).isDay, false);
  assert.deepEqual(newYearIn("Asia/Manila", at("2026-12-31T16:00:00Z")), { year: 2027, isDay: true, at: at("2026-12-31T16:00:00Z") });
  assert.equal(newYearIn("Asia/Manila", at("2027-01-01T15:59:59Z")).isDay, true);
  assert.deepEqual(newYearIn("Asia/Manila", at("2027-01-01T16:00:00Z")), { year: 2028, isDay: false, at: at("2027-12-31T16:00:00Z") });
});

test("time left drops the parts that are over, and the last second reads 1", () => {
  assert.deepEqual(timeLeft(7 * 864e5 + 3600e3 + 62e3), [[7, "days"], [1, "hour"], [1, "minute"], [2, "seconds"]]);
  assert.deepEqual(timeLeft(5 * 3600e3), [[5, "hours"], [0, "minutes"], [0, "seconds"]]);
  assert.deepEqual(timeLeft(61e3), [[1, "minute"], [1, "second"]]);
  assert.deepEqual(timeLeft(59995), [[1, "minute"], [0, "seconds"]]);
  assert.deepEqual(timeLeft(9995), [[10, "seconds"]]);
  assert.deepEqual(timeLeft(5), [[1, "second"]]);
  assert.deepEqual(timeLeft(0), [[0, "seconds"]]);
  assert.deepEqual(timeLeft(-5), [[0, "seconds"]]);
});

test("the world reaches the year in order, 25 hours from first to last", () => {
  for (const [name, zone] of places) assert.ok(isValidZone(zone), name);
  const rows = midnights(places, 2027);
  assert.deepEqual(rows[0].names, ["Kiritimati, Kiribati"]);
  assert.deepEqual(rows.at(-1).names, ["American Samoa"]);
  assert.equal((rows.at(-1).at - rows[0].at) / 3600e3, 25);
  assert.ok(rows.every((r, i) => !i || r.at > rows[i - 1].at));
  assert.equal(rows.flatMap((r) => r.names).length, places.length);
  const manila = rows.find((r) => r.names.includes("Philippines"));
  assert.ok(manila.names.includes("Singapore") && manila.names.includes("China"));
  const p = zonedParts(manila.at, "America/New_York");
  assert.deepEqual([p.month, p.day, p.hour], [12, 31, 11]);
});

test("rough waiting times", () => {
  assert.equal(roughly(7 * 864e5 + 1), "7 days");
  assert.equal(roughly(47 * 3600e3), "47 hours");
  assert.equal(roughly(3600e3 + 12 * 60e3), "1 hour 12 minutes");
  assert.equal(roughly(10), "1 minute");
});
