// The "days until" box above event articles. It arrives already filled in; this counts from the reader's own date and time zone.
import { $, download, toast, track } from "../lib/dom.js";
import { deviceZone, getFormat } from "../lib/store.js";
import { googleEvent, icsEvent } from "../lib/share.js";
import { calendarEntry, untilView } from "../lib/until.js";

const events = JSON.parse($("until").dataset.events);
let entry;

function paint() {
  const view = untilView(events, Date.now(), deviceZone(), { format: getFormat() });
  for (const part of ["month", "day", "weekday", "big", "rest", "when", "more"]) $(`until-${part}`).textContent = view[part];
  entry = calendarEntry(view.event, location.origin + location.pathname);
  $("until-google").href = googleEvent(entry);
}
$("until-google").addEventListener("click", () => track("event_saved", { format: "google" }));
$("until-ics").addEventListener("click", () => {
  download("event.ics", icsEvent(entry), "text/calendar;charset=utf-8");
  toast("Calendar file downloaded.");
  track("event_saved", { format: "ics" });
});
paint();
setInterval(paint, 30000); // a new day can start while the page is open
window.addEventListener("dca:format", paint);
document.addEventListener("visibilitychange", () => { if (!document.hidden) paint(); });
