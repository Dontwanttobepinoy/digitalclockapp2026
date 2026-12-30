// Pinholes in the night sky, spread by chance but never too close together. Prints an SVG.
import { dice } from "./paper.mjs";
const w = 1280, h = 640, roll = dice(27), stars = [];
while (stars.length < 120) {
  const x = roll() * w, y = roll() * h;
  if (stars.some(([a, b]) => Math.hypot(a - x, b - y) < 46)) continue;
  stars.push([x, y, roll() < 0.12 ? 1.5 : 0.6 + roll() * 0.5, 0.45 + roll() * 0.55]);
}
console.log(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" fill="#fff">${stars.map(([x, y, r, o]) => `<circle cx="${x.toFixed()}" cy="${y.toFixed()}" r="${r.toFixed(1)}" opacity="${o.toFixed(1)}"/>`).join("")}</svg>`);
