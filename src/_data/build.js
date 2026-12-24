const now = Date.now();
export default {
  year: new Date(now).getFullYear(),
  newYear: new Date(now - 1.5 * 864e5).getUTCFullYear() + 1 // the year being counted down to, kept until January 1 is over everywhere (January 2, 12:00 UTC)
};
