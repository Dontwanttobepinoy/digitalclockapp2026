// The logo: an alarm clock with day on one half and night on the other, cut from paper. The slanted cut is the one on the "EST to IST" thumbnails.
// `big` adds the sun, the moon and the hour marks. Small sizes do without them and have thicker hands.
import { cut, disc, slab, strip, turn, stack } from "./kit.mjs";

const X = 64, Y = 72, SLANT = 16, COLOR = { ring: "#ffc53d", bell: "#f0694a", foot: "#d9532f", day: "#c3e3ff", night: "#26316f", ink: "#1b2247", white: "#ffffff" };
const face = (r) => ["day", "night"].map((side) => `<clipPath id="${side}"><path d="${disc(X, Y, r)}"/></clipPath><g clip-path="url(#${side})">${turn(SLANT, X, Y, cut(COLOR[side], slab(X - (side === "day" ? 70 : 0), Y - 70, 70.6, 140)))}</g>`).join("");
const hand = (hours, length, width, color) => turn(hours * 30, X, Y, strip(`M${X} ${Y}V${Y - length}`, width, color));
const bell = (side) => `<g transform="translate(${X + side * 32} ${Y - 41}) rotate(${side * 38})">${cut(COLOR.bell, "M-22 1A22 22 0 0 1 22 1z")}${cut(COLOR.bell, slab(-3.8, -27, 7.6, 9, 3.4))}</g>`;
const feet = (width) => strip(`M${X - 27} ${Y + 40}L${X - 36} ${Y + 52}M${X + 27} ${Y + 40}L${X + 36} ${Y + 52}`, width, COLOR.foot);
const button = strip(`M${X} ${Y - 46}V${Y - 58}`, 6, COLOR.ring) + cut(COLOR.ring, slab(X - 10, Y - 65, 20, 8.6, 4.3));
const marks = cut("#ffb92e", disc(X - 18, Y + 17, 6.6)) + cut("#fdf3d8", `M${X + 20} ${Y + 8}a9 9 0 1 0 8.4 12.6a7.4 7.4 0 0 1 -8.4 -12.6z`)
  + [0, 3, 6, 9].map((h) => turn(h * 30, X, Y, strip(`M${X} ${Y - 34}v3.6`, 3, h === 3 || h === 6 ? "#cfd8ff" : COLOR.ink))).join("");

/** Sheets for paper.mjs, 128 by 128 with room for the shadow. */
export function logoSheets(big) {
  const inner = big ? 39 : 38, thick = big ? 1 : 1.22;
  return stack(
    { z: 2, art: feet(9.5) }, { z: 4, art: bell(-1) + bell(1) }, { z: 6, art: button }, { z: 4.5, art: face(45) }, big && { z: 5.5, art: marks },
    { z: 9, art: hand(-1.8, 20, 8 * thick, COLOR.ink) + hand(1.8, 27.5, 6.6 * thick, COLOR.white) }, { z: 12, art: cut(COLOR.bell, disc(X, Y, 6.4 * thick)) }, { z: 13, art: cut(COLOR.ring, disc(X, Y, 50), disc(X, Y, inner)) }
  ).map((sheet) => ({ ...sheet, art: `<g transform="translate(.5 -1.5) scale(.93)">${sheet.art}</g>` }));
}

/** The same clock without shadows, for the 16 pixels of a browser tab. */
export const flatLogo = () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="2 5 124 124">${feet(11)}${bell(-1)}${bell(1)}${button}${face(46)}${hand(-1.8, 20, 10.5, COLOR.ink)}${hand(1.8, 27, 9, COLOR.white)}${cut(COLOR.ring, disc(X, Y, 50), disc(X, Y, 37))}${cut(COLOR.bell, disc(X, Y, 8))}</svg>\n`;
