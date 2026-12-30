// Shapes cut from paper: helpers that return SVG markup for paper.mjs. Units are pixels of the finished picture.
import { readFileSync } from "node:fs";

const letters = JSON.parse(readFileSync(new URL("letters.json", import.meta.url), "utf8")); // the site's own font as outlines, 1000 units per em
const n = (v) => Number(v.toFixed(2));

/* Outlines, to combine in one cut() */
export const disc = (x, y, r, ry = r) => `M${n(x - r)} ${n(y)}a${n(r)} ${n(ry)} 0 1 0 ${n(2 * r)} 0a${n(r)} ${n(ry)} 0 1 0 ${n(-2 * r)} 0z`;
export const slab = (x, y, w, h, r = 0) => { const q = Math.min(r, w / 2, h / 2); return `M${n(x + q)} ${n(y)}h${n(w - 2 * q)}a${n(q)} ${n(q)} 0 0 1 ${n(q)} ${n(q)}v${n(h - 2 * q)}a${n(q)} ${n(q)} 0 0 1 ${n(-q)} ${n(q)}h${n(2 * q - w)}a${n(q)} ${n(q)} 0 0 1 ${n(-q)} ${n(-q)}v${n(2 * q - h)}a${n(q)} ${n(q)} 0 0 1 ${n(q)} ${n(-q)}z`; };
export const poly = (...points) => `M${points.map(([x, y]) => `${n(x)} ${n(y)}`).join("L")}z`;
/** A slice of a clock face, angles in hours from the top. */
export const wedge = (x, y, r, from, to) => {
  const at = (hours) => { const a = (hours / 12) * Math.PI * 2; return `${n(x + Math.sin(a) * r)} ${n(y - Math.cos(a) * r)}`; };
  return `M${n(x)} ${n(y)}L${at(from)}A${n(r)} ${n(r)} 0 ${(to - from) % 12 > 6 ? 1 : 0} 1 ${at(to)}z`;
};

/* Artwork */
/** One piece of paper from one or more outlines. Outlines inside others become holes. */
export const cut = (fill, ...outlines) => `<path fill="${fill}" fill-rule="evenodd" d="${outlines.join("")}"/>`;
/** Pieces glued into one sheet: overlaps stay filled. */
export const glue = (fill, ...outlines) => outlines.map((d) => `<path fill="${fill}" d="${d}"/>`).join("");
/** A strip along a line. */
export const strip = (d, width, color, cap = "round") => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="${cap}" stroke-linejoin="round"/>`;
export const move = (x, y, art, size = 1) => `<g transform="translate(${n(x)} ${n(y)}) scale(${size})">${art}</g>`;
export const turn = (deg, x, y, art) => `<g transform="rotate(${n(deg)} ${n(x)} ${n(y)})">${art}</g>`;
export const flip = (x, art) => `<g transform="translate(${n(2 * x)} 0) scale(-1 1)">${art}</g>`;

export const widthOf = (words, size) => [...words].reduce((w, c) => w + (c === " " ? 240 : letters[c][0]), 0) * size / 1000;
/** Words in the site's own font. y is the line they stand on. */
export function words(string, x, y, size, fill, align = "middle") {
  let at = x - (align === "middle" ? widthOf(string, size) / 2 : align === "end" ? widthOf(string, size) : 0);
  let out = "";
  for (const c of string) {
    if (c !== " ") out += `<path fill="${fill}" transform="translate(${n(at)} ${n(y)}) scale(${size / 1000})" d="${letters[c][1]}"/>`;
    at += (c === " " ? 240 : letters[c][0]) * size / 1000;
  }
  return out;
}

/* Clouds: round humps on a straight foot, as [x, y, radius] */
const CLOUDS = {
  heap: { humps: [[40, 116, 26], [82, 92, 40], [142, 62, 54], [212, 74, 48], [262, 104, 34]], foot: [16, 98, 280, 44] },
  loaf: { humps: [[34, 58, 22], [82, 42, 34], [146, 50, 30], [196, 62, 20]], foot: [12, 48, 208, 34] },
  puff: { humps: [[30, 40, 18], [62, 28, 26], [98, 42, 18]], foot: [12, 34, 106, 26] },
  long: { humps: [[48, 84, 26], [104, 62, 42], [176, 46, 50], [250, 66, 40], [322, 50, 50], [392, 72, 36], [440, 90, 22]], foot: [20, 72, 444, 40] }
};
export function cloud(kind, x, y, fill, size = 1, mirror = false) {
  const { humps, foot } = CLOUDS[kind];
  const wide = foot[0] * 2 + foot[2];
  const art = glue(fill, slab(...foot, foot[3] / 2), ...humps.map((h) => disc(...h)));
  return move(x, y, mirror ? flip(wide / 2, art) : art, size);
}

/* ---------- Things made of several sheets: each returns [{ z, art }] ---------- */

/** The colours of the site, as paper. */
export const C = {
  ink: "#151b33", navy: "#1f2a63", night: "#161d4d", blue: "#3547c9", mid: "#5b7fd6", sky: "#9fcdfa", pale: "#dcecfc",
  white: "#fdfcf8", paper: "#f8f2e6", cream: "#ffeccb", sand: "#f0d9b5", kraft: "#cf9a66", wood: "#a8693f", brown: "#6e4029",
  sun: "#ffc53d", orange: "#ff9f51", peach: "#ffc39b", blush: "#ffdfca", coral: "#f0694a", red: "#d53f2e", wine: "#8f2436",
  plum: "#3b2766", violet: "#7d3f7c", mauve: "#a56aa0", lilac: "#d3c8f3", pink: "#f7b7b9", rose: "#e27a8b",
  green: "#2c7a5a", leaf: "#5fae7c", mint: "#c2e5d2", moss: "#1d5445", teal: "#1f7484", grey: "#cfd4e2", steel: "#8d96b5"
};

export const ground = (color) => ({ z: 0, art: cut(color, slab(-20, -20, 480, 270)) });
/** One full sheet with a wavy or hilly upper edge, given as points from left to right. */
export function hills(color, points, bottom = 260) {
  let d = `M-20 ${bottom}L-20 ${points[0]}`;
  const step = 440 / (points.length - 1);
  for (let i = 1; i < points.length; i += 1) { const x0 = -20 + step * (i - 1), x1 = -20 + step * i; d += `C${n(x0 + step / 2)} ${points[i - 1]} ${n(x0 + step / 2)} ${points[i]} ${n(x1)} ${points[i]}`; }
  return cut(color, `${d}V${bottom}z`);
}

/** A clock with a raised rim, so the rim throws a shadow on the face. */
export function clock(x, y, r, hour, minute, { z = 5, rim = C.navy, face = C.white, ink = C.navy, tip = C.coral, extra = "", ticks = 12, hands = true } = {}) {
  let marks = "";
  for (let i = 0; i < ticks; i += 1) marks += turn((i * 360) / ticks, x, y, strip(`M${x} ${n(y - r * 0.78)}V${n(y - r * (i % (ticks / 4) ? 0.71 : 0.66))}`, r * (i % (ticks / 4) ? 0.035 : 0.055), ink));
  return [
    { z, art: cut(face, disc(x, y, r * 0.97)) + extra + marks },
    { z: z + 7, art: cut(rim, disc(x, y, r), disc(x, y, r * 0.86)) },
    ...(hands ? [
      { z: z + 4, art: turn((hour % 12) * 30 + minute / 2, x, y, strip(`M${x} ${n(y + r * 0.1)}V${n(y - r * 0.4)}`, r * 0.09, ink)) },
      { z: z + 7, art: turn(minute * 6, x, y, strip(`M${x} ${n(y + r * 0.13)}V${n(y - r * 0.62)}`, r * 0.06, ink)) },
      { z: z + 9, art: cut(tip, disc(x, y, r * 0.085)) }
    ] : [])
  ];
}

/** A leaf from a wall calendar: a coloured head and one big number. */
export function leaf(x, y, w, h, number, { z = 6, paper = C.white, head = C.coral, ink = C.navy, title = "", size = h * 0.56, tilt = 0 } = {}) {
  const top = h * 0.26;
  const art = cut(paper, slab(x, y, w, h, 5)) + cut(head, `M${x} ${n(y + top)}V${y + 5}a5 5 0 0 1 5 -5H${x + w - 5}a5 5 0 0 1 5 5V${n(y + top)}z`)
    + (title ? words(title, x + w / 2, y + top * 0.7, top * 0.62, C.white) : "") + words(String(number), x + w / 2, y + top + (h - top) / 2 + size * 0.345, size, ink);
  return [{ z, art: turn(tilt, x + w / 2, y + h / 2, art) }];
}

/** Lines of writing that are only suggested. */
export const lines = (x, y, widths, gap, color, thick = 3) => widths.map((w, i) => cut(color, slab(x, y + i * gap, w, thick, thick / 2))).join("");

/** Puts sheets of the same height together and flattens lists. */
export function stack(...things) {
  const byHeight = new Map();
  for (const { z, art, ...rest } of things.flat(9).filter(Boolean)) {
    const key = `${z}|${JSON.stringify(rest)}`;
    if (byHeight.has(key)) byHeight.get(key).art += art; else byHeight.set(key, { z, art, ...rest });
  }
  return [...byHeight.values()];
}
