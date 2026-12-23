import { $, h, toast } from "../lib/dom.js";
import { KEYS, load, save, onOtherTab, getFormat, getHome } from "../lib/store.js";
import { clockTime, WEEKDAY_SHORT } from "../lib/time.js";
import { chime } from "../lib/chime.js";

const ORDER = [1, 2, 3, 4, 5, 6, 0]; // Monday first
const read = () => { const a = load(KEYS.alarms, []); return Array.isArray(a) ? a.filter((x) => x && x.id) : []; };
let alarms = read();
const days = new Set();

function write(fn) {
  alarms = read();
  fn();
  if (!save(KEYS.alarms, alarms)) toast("Your browser would not save this alarm.");
  paint();
}
function dayText(list) {
  if (!list || !list.length) return "Once";
  const set = new Set(list);
  if (set.size === 7) return "Every day";
  if (set.size === 5 && !set.has(0) && !set.has(6)) return "Weekdays";
  if (set.size === 2 && set.has(0) && set.has(6)) return "Weekends";
  return ORDER.filter((d) => set.has(d)).map((d) => WEEKDAY_SHORT[d]).join(", ");
}
function paint() {
  const home = getHome();
  $("alarm-zone").textContent = `${home.name} time (${home.zone.replace(/_/g, " ")})`;
  $("alarm-days").replaceChildren(...ORDER.map((d) => h("button", {
    type: "button", "aria-pressed": String(days.has(d)),
    onclick: (e) => { if (!days.delete(d)) days.add(d); e.currentTarget.setAttribute("aria-pressed", String(days.has(d))); }
  }, WEEKDAY_SHORT[d])));
  const sorted = alarms.slice().sort((a, b) => a.hour * 60 + a.minute - (b.hour * 60 + b.minute));
  $("alarm-list").replaceChildren(...(sorted.length ? sorted.map((a) => h("li", { class: a.enabled ? "" : "is-off" },
    h("div", {}, h("p", { class: "alarm-time num" }, clockTime(a.hour, a.minute, getFormat())), h("p", { class: "muted" }, `${a.label || "Alarm"}, ${dayText(a.repeatDays)}`)),
    h("div", { class: "btn-row" },
      h("button", {
        type: "button", class: "switch", role: "switch", "aria-checked": String(Boolean(a.enabled)), "aria-label": `${a.label || "Alarm"} on`,
        onclick: () => write(() => { const x = alarms.find((y) => y.id === a.id); if (x) { x.enabled = !x.enabled; x.since = Date.now(); } })
      }),
      h("button", {
        type: "button", class: "btn btn-quiet", "aria-label": `Delete ${a.label || "alarm"}`,
        onclick: () => {
          write(() => { alarms = alarms.filter((y) => y.id !== a.id); });
          toast("Alarm deleted.", { label: "Undo", run: () => write(() => alarms.push(a)) });
        }
      }, "Delete"))
  )) : [h("li", { class: "empty" }, "No alarms yet. Add your first one.")]));
}

$("alarm-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const [hour, minute] = $("alarm-time").value.split(":").map(Number);
  if (!Number.isInteger(hour) || !Number.isInteger(minute)) return;
  write(() => alarms.push({
    id: `alm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    hour, minute, label: $("alarm-label").value.trim() || "Alarm",
    repeatDays: ORDER.filter((d) => days.has(d)), enabled: true, since: Date.now()
  }));
  days.clear();
  $("alarm-label").value = "";
  paint();
  toast(`Alarm set for ${clockTime(hour, minute, getFormat())}. Keep this site open in a tab.`);
});
$("alarm-test").addEventListener("click", chime);

const notifyBtn = $("alarm-notify");
if ("Notification" in window && Notification.permission === "default") {
  notifyBtn.hidden = false;
  notifyBtn.addEventListener("click", async () => {
    const answer = await Notification.requestPermission();
    notifyBtn.hidden = true;
    toast(answer === "granted" ? "Notifications are on. They show when this tab is in the background." : "No problem. Alarms will still ring in the tab.");
  });
}
window.addEventListener("dca:alarms", () => { alarms = read(); paint(); });
window.addEventListener("dca:format", paint);
onOtherTab(KEYS.alarms, () => { alarms = read(); paint(); });
onOtherTab(KEYS.cities, paint);
paint();
