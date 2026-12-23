const now = Date.now();
export default {
  year: new Date(now).getFullYear(),
  newYear: new Date(now - 2 * 864e5).getUTCFullYear() + 1 // the year being counted down to, kept until January 1 is over everywhere
};
