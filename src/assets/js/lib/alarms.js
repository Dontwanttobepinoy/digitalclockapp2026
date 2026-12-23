// Works out which alarm is due. Pure, covered by tests.
import { zonedParts, pad2 } from "./time.js";

const MINUTE = 60000;
const MAX_CATCH_UP = 10; // minutes, in case the browser paused a background tab

const minuteKey = (id, p) => `${id}|${p.dateStr}T${pad2(p.hour)}:${pad2(p.minute)}`;

/**
 * @returns {{alarm: object, key: string, snoozed: boolean} | null}
 * state: { lastCheck, fired: string[], snoozes: { [alarmId]: epochMs } }
 */
export function findDueAlarm(alarms, state, zone, now) {
  for (const alarm of alarms) {
    const snooze = state.snoozes && state.snoozes[alarm.id];
    if (snooze && now >= snooze) return { alarm, key: `${alarm.id}|snooze|${snooze}`, snoozed: true };
  }
  const nowMin = Math.floor(now / MINUTE);
  const lastMin = Math.floor((state.lastCheck || now) / MINUTE);
  const from = Math.max(nowMin - MAX_CATCH_UP, Math.min(lastMin, nowMin));
  for (let m = from; m <= nowMin; m += 1) {
    const p = zonedParts(m * MINUTE, zone);
    for (const alarm of alarms) {
      if (!alarm.enabled || alarm.hour !== p.hour || alarm.minute !== p.minute) continue;
      if (alarm.since && m <= Math.floor(alarm.since / MINUTE)) continue; // set during or after this minute
      const days = alarm.repeatDays || [];
      if (days.length && !days.includes(p.weekday)) continue;
      const key = minuteKey(alarm.id, p);
      if ((state.fired || []).includes(key)) continue;
      return { alarm, key, snoozed: false };
    }
  }
  return null;
}
