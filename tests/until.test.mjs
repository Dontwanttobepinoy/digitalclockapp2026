import test from "node:test";
import assert from "node:assert/strict";
import { builtView, calendarEntry, readEvents, untilView } from "../src/assets/js/lib/until.js";
import { googleEvent, icsEvent } from "../src/assets/js/lib/share.js";

const lunar = readEvents({ "2028-01-26": "Chinese New Year", "2027-02-06": "Chinese New Year" });
const bowl = readEvents({ "2027-02-14 18:30 America/New_York": "the Super Bowl", "2028-02-13": "the Super Bowl" });
const at = (iso) => Date.parse(iso);
const say = (view) => `${view.big} ${view.rest}`;

test("a whole day is counted on the reader's own calendar", () => {
  const now = at("2026-12-23T20:00:00Z"); // already December 24 in Manila
  const manila = untilView(lunar, now, "Asia/Manila");
  assert.equal(say(manila), "44 days until Chinese New Year");
  assert.equal(manila.when, "Saturday, February 6, 2027");
  assert.equal(manila.more, "6 weeks and 2 days away. The next one is on Wednesday, January 26, 2028.");
  assert.deepEqual([manila.month, manila.day, manila.weekday], ["Feb", "6", "Saturday"]);
  assert.equal(say(untilView(lunar, now, "America/New_York")), "45 days until Chinese New Year");
});
test("the last days, the day itself and the day after", () => {
  const on = (iso, zone = "Asia/Manila") => say(untilView(lunar, at(iso), zone));
  assert.equal(on("2027-02-04T10:00:00Z"), "2 days until Chinese New Year");
  assert.equal(on("2027-02-05T10:00:00Z"), "Tomorrow is Chinese New Year");
  assert.equal(on("2027-02-05T16:00:00Z"), "Today is Chinese New Year");
  assert.equal(on("2027-02-06T15:59:00Z"), "Today is Chinese New Year");
  assert.equal(on("2027-02-06T16:00:00Z"), "353 days until Chinese New Year");
  assert.equal(on("2027-02-06T16:00:00Z", "America/Los_Angeles"), "Today is Chinese New Year");
});
test("when every date has passed it says so", () => {
  const past = (iso) => untilView(lunar, at(iso), "UTC");
  assert.equal(say(past("2028-01-27T00:00:00Z")), "Yesterday was Chinese New Year");
  assert.equal(say(past("2028-02-05T00:00:00Z")), "10 days ago was Chinese New Year");
  assert.equal(past("2028-02-05T00:00:00Z").more, "");
  assert.equal(past("2028-02-05T00:00:00Z").left, -10);
});
test("a moment is shown in the reader's time and can be another day there", () => {
  const now = at("2027-01-19T04:00:00Z");
  const manila = untilView(bowl, now, "Asia/Manila");
  assert.equal(say(manila), "27 days until the Super Bowl");
  assert.equal(manila.when, "Monday, February 15, 2027, 7:30 am where you are");
  const home = untilView(bowl, now, "America/New_York", { format: 24 });
  assert.equal(say(home), "27 days until the Super Bowl"); // still January 18 there, and the game is on the 14th
  assert.equal(home.when, "Sunday, February 14, 2027, 18:30 where you are");
  assert.equal(say(untilView(bowl, at("2027-02-15T03:00:00Z"), "America/New_York")), "Today is the Super Bowl", "until midnight, also after kickoff");
  assert.equal(untilView(bowl, at("2027-02-16T03:00:00Z"), "Asia/Manila").when, "Sunday, February 13, 2028");
});
test("the page is built with the time at the event's own place", () => {
  assert.equal(builtView(bowl, at("2027-01-18T16:07:00Z"), "Asia/Manila").when, "Sunday, February 14, 2027, 6:30 pm in New York");
  assert.equal(builtView(bowl, at("2027-02-15T16:07:00Z"), "Asia/Manila").big, "362 days", "a whole day is counted from the date where the site is published");
  assert.equal(say(builtView(lunar, at("2027-02-05T16:07:00Z"), "Asia/Manila")), "Today is Chinese New Year");
  assert.equal(say(builtView(lunar, at("2027-02-06T16:07:00Z"), "Asia/Manila")), "353 days until Chinese New Year");
});
test("another event comes next, and round weeks stay short", () => {
  const seasons = readEvents({ "2027-03-20 16:25 America/New_York": "the first day of spring", "2027-06-21 10:11 America/New_York": "the first day of summer" });
  const view = untilView(seasons, at("2027-03-06T12:00:00Z"), "America/New_York");
  assert.equal(view.more, "2 weeks away. After that comes the first day of summer, on Monday, June 21, 2027, 10:11 am.");
  assert.equal(untilView(seasons, at("2027-03-05T12:00:00Z"), "America/New_York").more.slice(0, 27), "2 weeks and 1 day away. Aft");
  assert.equal(untilView(seasons, at("2027-03-07T12:00:00Z"), "America/New_York").more.slice(0, 10), "After that");
});
test("counting is right over a leap day and a clock change", () => {
  const easter = readEvents({ "2028-04-16": "Easter Sunday" });
  assert.equal(untilView(easter, at("2028-02-28T12:00:00Z"), "Europe/London").left, 48);
  assert.equal(untilView(easter, at("2028-03-25T23:30:00Z"), "Europe/London").left, 22);
  assert.equal(untilView(easter, at("2028-03-26T00:30:00Z"), "Europe/London").left, 21);
});
test("mistakes in the settings give a plain message", () => {
  for (const lines of [{ "2027-02-30": "X" }, { "2027-2-6": "X" }, { "Sat Feb 06 2027 08:00:00 GMT+0800": "X" }, { "2027-02-14 6:30 America/New_York": "X" }, { "2027-02-14 18:30 New York": "X" }, { "2027-02-14 18:30": "X" }, { "2027-02-06": "" }, { "2027-02-06": 5 }]) {
    assert.throws(() => readEvents(lines), /cannot be read.*with the quotes/, JSON.stringify(lines));
  }
  for (const lines of [null, {}]) assert.throws(() => readEvents(lines), /at least one/);
});
test("calendar entries: a whole day and a moment", () => {
  const day = calendarEntry(lunar[0], "https://digitalclockapp.com/blog/x/");
  assert.equal(day.title, "Chinese New Year");
  const ics = icsEvent(day);
  assert.match(ics, /DTSTART;VALUE=DATE:20270206\r\nDTEND;VALUE=DATE:20270207\r\n/);
  assert.match(googleEvent(day), /dates=20270206%2F20270207/);
  const moment = calendarEntry(bowl[0], "https://digitalclockapp.com/blog/x/");
  assert.equal(moment.title, "The Super Bowl");
  assert.match(icsEvent(moment), /DTSTART:20270214T233000Z\r\nDTEND:20270215T003000Z\r\n/);
  assert.match(googleEvent(moment), /dates=20270214T233000Z%2F20270215T003000Z/);
  assert.equal(new URL(googleEvent(day)).searchParams.get("details"), "Countdown and details: https://digitalclockapp.com/blog/x/");
});
