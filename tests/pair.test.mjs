import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { wallToEpoch, isValidZone, durationText } from "../src/assets/js/lib/time.js";
import { pairView, nextChange, letters, officeRows } from "../src/assets/js/lib/pair.js";

const places = JSON.parse(readFileSync(new URL("../src/_data/places.json", import.meta.url)));
const P = (name) => ({ name, ...places[name] });
const at = (date, h, m, name) => wallToEpoch(date, h * 60 + m, places[name].zone);
const view = (a, b, date, h, m = 0, format) => pairView(P(a), P(b), at(date, h, m, a), format);

test("every place has a real zone and one or two sets of letters", () => {
  for (const [name, p] of Object.entries(places)) assert.ok(isValidZone(p.zone) && p.short.length >= 1 && p.short.length <= 2, name);
});
test("New York and India, winter and summer", () => {
  const winter = view("New York", "India", "2027-01-15", 9);
  assert.equal(winter.say, "9:00 am in New York is 7:30 pm in India.");
  assert.equal(winter.a.letters, "EST");
  assert.equal(winter.gapLine, "India is 10 hours 30 minutes ahead of New York. From Mar 14, 2027, when New York changes its clocks, it is 9 hours 30 minutes.");
  const summer = view("New York", "India", "2027-07-15", 15);
  assert.equal(summer.say, "3:00 pm in New York is 12:30 am the next day in India.");
  assert.equal(summer.a.letters, "EDT");
  assert.equal(view("New York", "India", "2027-01-15", 9, 0, 24).say, "09:00 in New York is 19:30 in India.");
});
test("the day before, UTC wording and places that never change", () => {
  assert.equal(view("Manila", "New York", "2027-01-15", 8).say, "8:00 am in Manila is 7:00 pm the day before in New York.");
  assert.equal(view("UTC", "New York", "2027-01-15", 2).say, "2:00 am UTC is 9:00 pm the day before in New York.");
  assert.equal(view("New York", "UTC", "2027-01-15", 20).say, "8:00 pm in New York is 1:00 am UTC the next day.");
  assert.equal(view("Dubai", "India", "2027-01-15", 10).gapLine, "India is 1 hour 30 minutes ahead of Dubai. It stays the same all year.");
  assert.equal(view("Singapore", "Manila", "2027-01-15", 10).gapLine, "Singapore and Manila are on the same time. It stays the same all year.");
  assert.equal(view("Los Angeles", "New York", "2027-01-15", 9).next, null);
});
test("the one-week gap between the US and Europe is found, from any day and hour", () => {
  for (const hour of [0, 1, 6, 13, 23]) {
    assert.deepEqual(nextChange(P("London"), P("New York"), at("2027-10-20", hour, 30, "London")), { date: "2027-10-31", gap: -240, mover: "London" });
    assert.deepEqual(nextChange(P("New York"), P("London"), at("2027-11-01", hour, 30, "New York")), { date: "2027-11-07", gap: 300, mover: "New York" });
    assert.equal(nextChange(P("Berlin"), P("New York"), at("2027-03-13", hour, 10, "Berlin")).date, "2027-03-14");
  }
});
test("Sydney moves the other way", () => {
  const v = view("Sydney", "Manila", "2027-01-15", 9);
  assert.equal(v.a.letters, "AEDT");
  assert.equal(v.gapLine, "Manila is 3 hours behind Sydney. From Apr 4, 2027, when Sydney changes its clocks, it is 2 hours.");
  assert.equal(letters(P("Sydney"), at("2027-06-15", 9, 0, "Sydney")), "AEST");
  assert.equal(letters(P("London"), at("2027-06-15", 9, 0, "London")), "BST");
});
test("London and UTC share a clock in winter only", () => {
  assert.equal(view("UTC", "London", "2027-01-15", 9).gapLine, "UTC and London are on the same time. From Mar 28, 2027, when London changes its clocks, London is 1 hour ahead.");
  assert.equal(view("UTC", "London", "2027-07-15", 9).gapLine, "London is 1 hour ahead of UTC. From Oct 31, 2027, when London changes its clocks, they are on the same time.");
});
test("durations in words", () => {
  assert.deepEqual([60, 90, 61, 45, 1, 0, -330].map(durationText), ["1 hour", "1 hour 30 minutes", "1 hour 1 minute", "45 minutes", "1 minute", "0 hours", "5 hours 30 minutes"]);
});
test("office hours seen from Manila", () => {
  const rows = (name, year = 2027) => officeRows(P(name), P("Manila"), year).map((r) => [r.letters, r.when, r.gap, r.from, r.to].join(" | "));
  assert.deepEqual(rows("New York"), ["EST | November to March | 13 hours ahead | 10:00 pm | 6:00 am", "EDT | March to November | 12 hours ahead | 9:00 pm | 5:00 am"]);
  for (const year of [2026, 2027, 2028, 2029, 2030, 2031, 2032]) assert.match(rows("New York", year)[0], /^EST \| November to March/, `${year}`); // 2026: the change is on November 1
  assert.deepEqual(rows("Sydney"), ["AEST | April to October | 2 hours behind | 7:00 am | 3:00 pm", "AEDT | October to April | 3 hours behind | 6:00 am | 2:00 pm"]);
  assert.deepEqual(rows("London"), ["GMT | October to March | 8 hours ahead | 5:00 pm | 1:00 am", "BST | March to October | 7 hours ahead | 4:00 pm | 12:00 am"]);
  assert.deepEqual(rows("Auckland").map((r) => r.split(" | ")[1]), ["April to September", "September to April"]);
  assert.deepEqual(rows("India"), ["IST | All year | 2 hours 30 minutes ahead | 11:30 am | 7:30 pm"]);
  assert.deepEqual(rows("Hong Kong"), ["HKT | All year | Same time | 9:00 am | 5:00 pm"]);
});
