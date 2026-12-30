// What the sky behind the headings shows. The script in <head> runs this same function before the first paint, so it may use nothing from outside itself.

/**
 * hour: part of the day. orb: 0 rising to 1 setting, the sun by day and the moon by night. up: its height.
 * weather: made up from the date, one kind for the whole day. moon: its real phase, 0 new, 4 half, 8 full, 12 half.
 * lean: -1 to 1, different every day. drift: -1 at midnight to 1 at the next, so clouds move on with the hours.
 */
export function skyAt(now, hourKind) {
  const hour = now.getHours() + now.getMinutes() / 60;
  const day = Math.floor((now.getTime() - now.getTimezoneOffset() * 60000) / 86400000);
  const roll = (n) => { const x = Math.sin(day * 12.9898 + n * 78.233) * 43758.5453; return x - Math.floor(x); };
  const orb = ((hour + 18) % 12) / 12;
  const kinds = ["clear", "fair", "high", "fair", "cloudy", "clear", "fair", "high", "cloudy", "rain"];
  return {
    hour: hourKind(now.getHours()), orb, up: Math.sin(orb * Math.PI),
    weather: kinds[Math.floor(roll(1) * kinds.length)],
    moon: Math.round((((now.getTime() / 86400000 - 10962.76) / 29.530589) % 1) * 16) % 16, // days since the new moon of January 6, 2000
    lean: roll(2) * 2 - 1, drift: hour / 12 - 1
  };
}
