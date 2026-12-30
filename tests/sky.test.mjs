import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { skyAt } from "../src/assets/js/lib/sky.js";
import { hourKind } from "../src/assets/js/lib/time.js";

const at = (...parts) => skyAt(new Date(...parts), hourKind);
const utc = (text) => skyAt(new Date(text), hourKind);

test("the sky follows the hour", () => {
  assert.deepEqual([3, 7, 12, 19, 23].map((h) => at(2027, 0, 5, h).hour), ["night", "dawn", "day", "evening", "night"]);
});

test("the sun rises at 6, stands highest at noon and hands over to the moon at 18", () => {
  assert.equal(at(2027, 0, 5, 6).orb, 0);
  assert.equal(at(2027, 0, 5, 12).up, 1);
  assert.equal(at(2027, 0, 5, 18).orb, 0);
  assert.equal(at(2027, 0, 5, 0).up, 1);
});

test("the moon has its real phase", () => {
  assert.equal(utc("2027-02-06T16:00:00Z").moon, 0); // new moon, Chinese New Year
  assert.equal(utc("2027-02-20T23:00:00Z").moon, 8); // full moon
  assert.equal(utc("2027-01-03T12:00:00Z").moon, 14); // a crescent, four days before the new moon
  assert.equal(utc("2027-01-11T12:00:00Z").moon, 2); // and one four days after it
  assert.equal(utc("2026-12-30T19:00:00Z").moon, 12); // last quarter
  assert.equal(utc("2027-08-02T10:00:00Z").moon, 0); // a solar eclipse needs a new moon
});

test("the weather stays the same all day and changes with the date", () => {
  for (const d of [1, 9, 20]) assert.equal(new Set([0, 5, 11, 17, 23].map((h) => at(2027, 2, d, h, 59).weather)).size, 1);
  const year = Array.from({ length: 365 }, (_, i) => at(2027, 0, 1 + i, 12).weather);
  const share = (kind) => year.filter((w) => w === kind).length / 365;
  for (const kind of ["clear", "fair", "high", "cloudy", "rain"]) assert.ok(share(kind) > 0.04, `${kind} on ${share(kind)} of days`);
  assert.ok(share("rain") < 0.2);
});

test("clouds move a little, never far", () => {
  for (let i = 0; i < 2000; i += 1) {
    const s = at(2027, 0, 1, i * 5);
    assert.ok(Math.abs(s.lean) <= 1 && Math.abs(s.drift) <= 1 && s.orb >= 0 && s.orb < 1 && s.up >= 0 && s.up <= 1 && existsSync(`src/assets/sky/moon-${s.moon}.webp`));
  }
  assert.ok(at(2027, 0, 5, 10).drift < at(2027, 0, 5, 11).drift);
});

test("it needs nothing from outside itself, because the script in <head> runs a copy of it", () => {
  const copy = new Function(`return (${skyAt})(new Date(2027, 0, 5, 9), ${hourKind})`)();
  assert.deepEqual(copy, at(2027, 0, 5, 9));
});
