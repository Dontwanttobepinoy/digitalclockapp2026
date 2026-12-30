// The paper sky behind the headings: six kinds of cloud on one sheet per light, a sun, and the moon in its phases.
import { lightPaper } from "./paper.mjs";
import { cut, disc, glue, slab, strip, move, turn } from "./kit.mjs";

/* Clouds as [x, y, radius] humps on a foot [x, y, width, height]. Long and low, so they stay calm behind a heading. */
const hump = (fill, foot, ...humps) => glue(fill, slab(...foot, foot[3] / 2), ...humps.map((h) => disc(...h)));
const long = (f) => hump(f, [0, 62, 400, 30], [52, 62, 24], [104, 50, 34], [168, 40, 42], [232, 52, 32], [300, 60, 26], [348, 70, 18]);
const heap = (f) => hump(f, [0, 78, 250, 32], [38, 82, 26], [84, 62, 38], [142, 48, 48], [196, 74, 34], [226, 88, 20]);
const loaf = (f) => hump(f, [0, 36, 190, 24], [36, 38, 20], [78, 28, 28], [124, 36, 22], [158, 44, 15]);
const puff = (f) => hump(f, [0, 26, 96, 18], [28, 24, 17], [54, 18, 18], [76, 30, 12]);

const flat = (f) => glue(f, slab(0, 22, 380, 13, 6.5), disc(96, 24, 58, 12), disc(176, 20, 86, 17), disc(276, 25, 60, 10));

/** Where each kind sits on its sheet: x, y, width, height. The same numbers are in site.css. */
export const SHEET = { w: 640, h: 800 };
export const KINDS = { cover: [0, 0, 640, 210], heap: [0, 210, 400, 200], rain: [0, 410, 400, 220], high: [0, 630, 440, 170], loaf: [400, 210, 240, 120], puff: [440, 630, 200, 100] };

function clouds([a, b, c, d]) { // from the nearest, lightest sheet to the farthest
  const at = (kind, x, y, art, size) => move(KINDS[kind][0] + x, KINDS[kind][1] + y, art, size);
  const rain = [];
  for (let i = 0; i < 12; i += 1) { const x = 70 + i * 20; rain.push(turn(14, x, 138, strip(`M${x} ${122 + ((i * 3) % 4) * 6}v${22 + ((i * 5) % 3) * 10}`, 2.6, i % 3 ? a : b))); }
  return [
    { z: 6, art: at("cover", 196, 26, long(d)) + at("heap", 126, 34, long(d), 0.58) + at("rain", 24, 26, long(d), 0.86) + at("high", 70, 22, flat(d), 0.86) + at("loaf", 62, 20, loaf(d), 0.8) },
    { z: 8, art: move(KINDS.rain[0], KINDS.rain[1], rain.join("")) },
    { z: 11, art: at("cover", 34, 36, long(c), 1.05) + at("heap", 34, 24, heap(c), 1.05) + at("rain", 72, 22, heap(c), 0.92) + at("high", 20, 52, flat(c), 0.8) + at("puff", 80, 14, puff(c), 0.8) },
    { z: 17, art: at("cover", 292, 56, heap(b), 1.04) + at("cover", 84, 74, loaf(b), 1.1) + at("heap", 84, 78, loaf(b), 1.15) + at("rain", 34, 64, loaf(b), 1.2) + at("high", 150, 82, flat(b), 0.62) + at("loaf", 20, 30, loaf(b), 0.86) },
    { z: 23, art: at("cover", 212, 98, long(a), 0.74) + at("heap", 28, 98, puff(a), 1.05) + at("rain", 184, 80, puff(a), 1.2) + at("loaf", 106, 52, puff(a), 0.8) + at("puff", 22, 26, puff(a), 1) }
  ];
}

const warm = { sun: [0.56, 0.42, 0.28], sky: [0.5, 0.46, 0.5], from: [-1, -0.7], soft: 0.5 };
const noon = { sun: [0.44, 0.42, 0.38], sky: [0.57, 0.59, 0.62], from: [-0.45, -0.85], soft: 0.45 };
const dusk = { sun: [0.5, 0.36, 0.32], sky: [0.5, 0.46, 0.62], from: [0.9, -0.7], soft: 0.5 };
const moon = { sun: [0.42, 0.45, 0.58], sky: [0.52, 0.55, 0.66], from: [0.5, -0.9], soft: 0.45 };
const LOOKS = { // light, the colour of shadows on the sky, and four papers from near to far
  dawn: [warm, "#b2562a", ["#fff4e6", "#ffe6d2", "#ffd0b2", "#f9b797"]],
  day: [noon, "#2b63a6", ["#ffffff", "#f4f9ff", "#deecfb", "#c2dcf6"]],
  evening: [dusk, "#120833", ["#8a5790", "#744683", "#5b3978", "#472e6b"]],
  night: [moon, "#02040f", ["#46549a", "#374384", "#2a366f", "#202b5e"]],
  "dawn-dark": [warm, "#1d0d24", ["#99606a", "#825062", "#6b4159", "#56344f"]],
  "day-dark": [noon, "#04173a", ["#4a7db2", "#376a9f", "#28588d", "#1d4a7d"]]
};

export const skyFiles = Object.keys(LOOKS);
export async function skySheet(name, detail = 2) {
  const [light, shade, papers] = LOOKS[name];
  return lightPaper({ ...SHEET, light, shade, scale: 1.6, detail, rays: 14, sheets: clouds(papers) });
}

/** Clouds along the edges of the explainers on the home page, 520 by 360. The middle stays free for the story. */
export async function sceneSheet(name) {
  const [light, shade, [a, b, c, d]] = LOOKS[name];
  return lightPaper({ w: 520, h: 360, light, shade, scale: 1.6, detail: 2, rays: 14, sheets: [
    { z: 5, art: move(-120, 262, long(d), 0.9) + move(300, 254, long(d), 0.9) + move(404, 66, loaf(d), 0.72) },
    { z: 11, art: move(-96, 284, heap(c), 0.98) + move(372, 276, heap(c), 0.9) + move(34, 20, puff(c), 0.8) },
    { z: 17, art: move(66, 322, loaf(b), 1) + move(286, 318, loaf(b), 1.05) + move(432, 76, puff(b), 0.95) },
    { z: 23, art: move(-34, 330, loaf(a), 1.05) + move(424, 322, loaf(a), 1) + move(62, 28, puff(a), 0.62) }
  ] });
}

/** The sun: a disc on two see-through rings, like tracing paper. */
export async function sunPicture(name) {
  const [light, shade] = LOOKS[name], c = 130, warmSun = name.startsWith("dawn");
  const [ring, fill] = warmSun ? ["#fff0d8", "#ff9f51"] : ["#ffffff", "#ffc53d"];
  const faint = name.endsWith("dark") ? 0.55 : 1;
  return lightPaper({ w: 260, h: 260, light, shade, scale: 2, detail: 2, rays: 16, sheets: [
    { z: 2, veil: 0.24 * faint, art: cut(ring, disc(c, c, 116)) },
    { z: 6, veil: 0.42 * faint, art: cut(ring, disc(c, c, 90)) },
    { z: 12, art: cut(fill, disc(c, c, 62)) }
  ] });
}

/** The lit part of the moon in phase p, 0 to 15: 0 new, 4 half, 8 full, 12 half on the other side. skyAt in lib/sky.js counts the same way. */
export const MOONS = 16;
function litPart(p, c, r) {
  const lit = (1 - Math.cos((p / MOONS) * Math.PI * 2)) / 2, right = p <= MOONS / 2, bulge = Math.abs(1 - 2 * lit) * r;
  const outer = `M${c} ${c - r}A${r} ${r} 0 0 ${right ? 1 : 0} ${c} ${c + r}`;
  return `${outer}A${bulge.toFixed(2)} ${r} 0 0 ${(lit > 0.5) === right ? 1 : 0} ${c} ${c - r}z`;
}
export async function moonPicture(p) {
  const c = 130, r = 62, craters = [disc(112, 104, 13, 11), disc(128, 90, 8, 7), disc(152, 118, 9), disc(118, 148, 16, 13), disc(150, 152, 6), disc(96, 130, 5), disc(163, 98, 4)];
  return lightPaper({ w: 260, h: 260, light: moon, shade: "#02040f", scale: 2, detail: 2, rays: 16, sheets: [
    { z: 2, veil: 0.05, art: cut("#cfd6fb", disc(c, c, 116)) },
    { z: 5, veil: 0.09, art: cut("#cfd6fb", disc(c, c, 90)) },
    { z: 8, veil: 0.84, art: cut("#1d2257", disc(c, c, r)) }, // the dark side: paper too, so no star shines through it
    ...(p ? [{ z: 11, art: `<clipPath id="p"><path d="${litPart(p, c, r)}"/></clipPath><g clip-path="url(#p)">${cut("#d9d3c4", disc(c, c, r))}</g>` },
      { z: 14, art: `<clipPath id="p"><path d="${litPart(p, c, r)}"/></clipPath><g clip-path="url(#p)">${cut("#fdf6e6", disc(c, c, r), ...craters)}</g>` }] : [])
  ] });
}
