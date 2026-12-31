// The thumbnails. One function per picture, drawn on 400 by 225. The name is the file name in src/assets/pictures/.
// Rules: one thing fills the frame, it shows what the article is about, and the light is the light of the hour it talks about.
import { C, ground, cut, glue, disc, slab, poly, wedge, strip, move, turn, words, hills, clock, leaf, lines, stack, cloud } from "./kit.mjs";
import { dice } from "./paper.mjs";

const scene = (light, ...sheets) => ({ light, sheets: stack(...sheets) });
const at = (z, ...art) => ({ z, art: art.join("") });
export const pictures = {};

/* ---------- Clocks and time zones ---------- */

pictures["meeting-moved"] = () => { // the same meeting, an hour off from the third week on
  const tilt = (art) => turn(-5, 200, 112, art), col = (i) => 52 + i * 62, row = (i) => 40 + i * 33;
  let grid = cut(C.white, slab(38, 8, 330, 240, 8));
  for (let i = 1; i < 5; i += 1) grid += cut("#dfe2ec", slab(col(i) - 4, 8, 1.6, 240));
  for (let i = 0; i < 6; i += 1) grid += cut("#dfe2ec", slab(38, row(i), 330, 1.6));
  const block = (i, r, color) => cut(color, slab(col(i), row(r) + 4, 54, 27, 5)) + lines(col(i) + 8, row(r) + 13, [30, 20], 8, "#ffffff", 3);
  const gone = (i) => `<path d="${slab(col(i) + 1, row(3) + 5, 52, 25, 5)}" fill="#eceef5" stroke="#b9c0d3" stroke-width="1.6" stroke-dasharray="4 4"/>`;
  return scene("day", ground(C.navy), at(6, tilt(grid + gone(2) + gone(3) + gone(4))), at(14, tilt(block(0, 3, C.blue) + block(1, 3, C.blue) + block(2, 2, C.coral) + block(3, 2, C.coral) + block(4, 2, C.coral))));
};

pictures["half-hour-clocks"] = () => scene("day", ground(C.lilac),
  clock(68, 112, 58, 12, 0), clock(200, 112, 58, 5, 30, { extra: cut(C.sun, wedge(200, 112, 50, 0, 6)) }), clock(332, 112, 58, 5, 45, { extra: cut(C.sun, wedge(332, 112, 50, 0, 9)) }));

pictures["overlap"] = () => {
  const bar = (x, y, color, dark) => cut(color, slab(x, y, 238, 34, 10)) + Array.from({ length: 11 }, (_, i) => cut(dark, slab(x + 20 + i * 20, y + 11, 1.8, 12, 1))).join("");
  return scene("day", ground(C.navy), at(5, cut("#ffd98a", slab(156, 22, 88, 182, 10))), at(13, bar(16, 44, C.peach, "#d98b5f") + bar(84, 96, C.sky, "#5f97cf") + bar(146, 148, C.lilac, "#8f7fc7")),
    at(24, cut(C.sun, slab(148, 14, 104, 198, 14), slab(157, 23, 86, 180, 8))));
};

pictures["time-box"] = () => scene("day", ground(C.blush),
  at(2, cut("#f7c3a2", slab(-20, 176, 480, 80))),
  at(5, cut("#8d5836", poly([116, 118], [138, 96], [262, 96], [284, 118]))),
  clock(200, 86, 56, 10, 10, { z: 8 }),
  at(22, cut(C.kraft, slab(116, 118, 168, 92, 2)) + cut("#e8c79c", slab(186, 118, 28, 92)) + cut("#b57f4d", slab(130, 184, 34, 3, 1.5) + slab(130, 191, 24, 3, 1.5))),
  at(25, cut("#dcae7c", poly([116, 118], [186, 118], [172, 142], [88, 142])) + cut("#dcae7c", poly([214, 118], [284, 118], [312, 142], [228, 142]))));

pictures["quarter-hour"] = () => scene("day", ground(C.sun),
  clock(122, 112, 86, 12, 15, { hands: false, extra: cut("#f3ead6", wedge(122, 112, 74, 0, 3)) }),
  at(16, move(9, -9, cut(C.coral, wedge(122, 112, 71, 0, 3)))),
  at(9, words(".25", 300, 146, 104, C.navy)));

/* ---------- Days and countries ---------- */

pictures["year-2027"] = () => {
  const t = (art) => move(0, 18, turn(3, 200, 120, art)), marked = [0, 38, 55, 72, 95, 120, 153, 196, 239, 262, 300, 341, 358, 401, 414];
  let months = "", i = 0;
  for (let m = 0; m < 12; m += 1) for (let d = 0; d < 35; d += 1) {
    const x = 114 + (m % 4) * 46 + (d % 7) * 5, y = 108 + Math.floor(m / 4) * 36 + Math.floor(d / 7) * 5.4;
    months += cut(marked.includes(i) ? C.coral : "#aab2cc", disc(x, y, marked.includes(i) ? 2.6 : 1.5)); i += 1;
  }
  const flags = [C.sun, C.coral, C.white, C.leaf, C.blue, C.sun, C.white, C.coral, C.leaf, C.sun, C.blue].map((color, k) => {
    const x = -8 + k * 40, y = 6 + Math.sin((k + 0.5) / 11 * Math.PI) * 17; return cut(color, poly([x, y], [x + 30, y + 1], [x + 15, y + 34]));
  }).join("");
  return scene("day", ground(C.teal), at(6, t(cut(C.white, slab(88, 46, 224, 220, 8)) + cut(C.navy, `M88 92V54a8 8 0 0 1 8 -8H304a8 8 0 0 1 8 8V92z`) + words("2027", 200, 84, 40, C.white) + months)),
    at(18, flags), at(19, strip("M-20 4C110 32 290 32 420 4", 2.4, C.cream)));
};

pictures["vinta"] = () => { // Mayon and a vinta, the boat with the striped sail
  let rays = "";
  for (let i = 0; i < 8; i += 1) rays += turn(i * 45, 302, 70, cut("#ffc968", poly([302, 8], [295, 38], [309, 38])) + turn(12, 302, 70, cut("#ffc968", poly([302, 20], [299, 38], [305, 38]))) + turn(-12, 302, 70, cut("#ffc968", poly([302, 20], [299, 38], [305, 38]))));
  const stripes = [C.red, C.sun, C.green, C.white, C.blue, C.sun, C.red];
  const sail = `<clipPath id="s"><path d="M96 168C104 120 122 74 152 44C168 84 172 126 166 168z"/></clipPath><g clip-path="url(#s)">${stripes.map((color, i) => cut(color, poly([92 + i * 11.5, 172], [150 + i * 1.5, 40], [153 + i * 2.5, 40], [104 + i * 11.5, 172]))).join("")}</g>`;
  return scene("dawn", ground("#ffd8b8"), at(2, rays), at(5, cut("#ff9f45", disc(302, 70, 29))),
    at(9, cut("#b7788c", "M60 200C136 178 184 116 212 68C220 62 232 62 240 68C268 116 316 178 420 204z")),
    at(13, hills("#6f4f7c", [176, 164, 178, 168, 158, 172])),
    at(17, hills("#2f8796", [186, 184, 187, 185, 186])),
    at(25, sail, strip("M131 40V178", 3, C.brown)),
    at(29, cut(C.brown, "M74 176C104 188 160 188 196 172C188 198 172 202 132 202C98 202 84 196 74 176z") + strip("M58 200H206", 3.4, C.wood)),
    at(33, hills("#1f6d80", [204, 198, 206, 199, 205, 200])));
};

pictures["deckchair"] = () => { // a bank holiday, British style
  const seat = "M134 52H272C268 100 272 146 264 186C222 200 184 200 142 186C138 146 138 100 134 52z";
  const stripes = Array.from({ length: 9 }, (_, i) => cut(i % 2 ? C.white : C.red, poly([126 + i * 17, 48], [143 + i * 17, 48], [140 + i * 15.4, 204], [124.6 + i * 15.4, 204]))).join("");
  const rain = Array.from({ length: 11 }, (_, i) => turn(12, 262 + i * 13, 110, strip(`M${262 + i * 13} ${92 + ((i * 7) % 4) * 8}v${14 + ((i * 5) % 3) * 6}`, 2.4, "#6f9bcd"))).join("");
  return scene("day", ground("#cfe0ef"), at(3, hills("#8fb6d6", [128, 126, 129, 127])), at(6, hills(C.sand, [160, 168, 158, 166, 160])),
    at(10, strip("M142 40L112 224M264 40L296 224", 9, C.wood) + strip("M118 206H290", 7, C.brown)),
    at(18, `<clipPath id="k"><path d="${seat}"/></clipPath><g clip-path="url(#k)">${stripes}</g>`),
    at(24, strip("M126 46H280", 10, C.wood)), at(25, rain), at(29, cloud("long", 226, 2, "#a9bdd3", 0.5)), at(36, cloud("heap", 250, 12, "#eef4fa", 0.6)));
};

const burst = (x, y, r, color, dots, count = 14) => Array.from({ length: count }, (_, i) => turn((i * 360) / count, x, y, strip(`M${x} ${y - r * 0.28}V${y - r * (i % 2 ? 0.74 : 0.94)}`, r * 0.055, color) + cut(dots, disc(x, y - r * (i % 2 ? 0.88 : 1.1), r * 0.06)))).join("");
pictures["fireworks"] = () => scene("night", ground("#18215a"),
  { z: 6, glow: 1, art: burst(110, 74, 52, "#ff7a5c", "#ffd9c4") }, { z: 9, glow: 1, art: burst(296, 62, 44, "#8fb6ff", "#ffffff") }, { z: 12, glow: 1, art: burst(206, 42, 30, "#ffd36b", "#fff3cf", 12) },
  at(5, hills("#121a4a", [186, 176, 184, 172, 186])),
  at(12, cut("#c9cfe6", slab(110, 182, 180, 50) + slab(152, 160, 96, 30) + slab(172, 142, 56, 22)) + cut("#c9cfe6", "M174 144C174 112 190 104 200 104C210 104 226 112 226 144z") + cut("#c9cfe6", slab(196, 88, 8, 18, 3))),
  { z: 14, glow: 1, art: Array.from({ length: 15 }, (_, i) => cut("#ffd98a", slab(118 + i * 11.4, 196, 5, 12, 2))).join("") + Array.from({ length: 6 }, (_, i) => cut("#ffd98a", slab(178 + i * 8, 148, 3.4, 10, 1.6))).join("") });

pictures["new-year-globe"] = () => {
  const roll = dice(4), confetti = Array.from({ length: 44 }, () => { const x = roll() * 400, y = roll() * 225; return turn(roll() * 180, x, y, cut([C.sun, C.coral, C.sky, C.pink, C.mint][Math.floor(roll() * 5)], slab(x, y, 9, 4.5, 1))); }).join("");
  const land = `<clipPath id="g"><path d="${disc(200, 158, 72)}"/></clipPath><g clip-path="url(#g)">${cut(C.leaf, "M150 96C176 92 188 104 184 118C178 132 166 128 164 142C160 158 146 152 138 146C126 134 134 104 150 96z") + cut(C.leaf, "M214 118C232 106 262 110 274 128C284 148 262 152 254 164C246 178 232 170 228 156C224 142 204 136 214 118z") + cut(C.leaf, "M160 176C176 170 190 180 188 196C184 214 168 226 158 214C148 200 146 182 160 176z") + cut(C.leaf, disc(232, 196, 15, 10))}</g>`;
  const hat = (art) => turn(14, 200, 92, art);
  return scene("evening", ground("#4a2f72"), at(4, confetti), at(9, cut("#4f8fd8", disc(200, 158, 72))), at(13, land),
    at(20, hat(cut(C.coral, "M168 96L200 20L232 96C212 106 188 106 168 96z") + `<clipPath id="h"><path d="M168 96L200 20L232 96C212 106 188 106 168 96z"/></clipPath><g clip-path="url(#h)">${[34, 58, 82].map((y) => strip(`M160 ${y + 16}L240 ${y - 6}`, 7, C.sun)).join("")}</g>`)),
    at(26, hat(cut(C.white, disc(200, 20, 9)))));
};

pictures["ball-drop"] = () => { // the ball on its pole above a city at night
  const roll = dice(9), confetti = Array.from({ length: 46 }, () => { const x = roll() * 400, y = roll() * 200; return turn(roll() * 180, x, y, cut([C.sun, C.coral, C.sky, C.pink, C.mint][Math.floor(roll() * 5)], slab(x, y, 9, 4.5, 1))); }).join("");
  const windows = (x, y, cols, rows) => Array.from({ length: cols * rows }, (_, i) => (roll() > 0.35 ? cut("#ffd98a", slab(x + (i % cols) * 13, y + Math.floor(i / cols) * 16, 6, 9, 1)) : "")).join("");
  const ball = disc(200, 78, 46), facets = [-1, 0, 1].map((k) => strip(`M154 ${78 + k * 22}H246`, 2, "#e79a3a") + strip(`M${200 + k * 24} 30Q${200 + k * 34} 78 ${200 + k * 24} 126`, 2, "#e79a3a")).join("");
  return scene("night", ground("#1b2360"), at(3, confetti), at(5, cut("#2c3780", slab(-10, 120, 70, 140) + slab(74, 144, 58, 120) + slab(270, 138, 62, 120) + slab(344, 112, 70, 140))),
    at(6, windows(8, 132, 4, 6) + windows(84, 156, 3, 5) + windows(280, 150, 4, 5) + windows(354, 124, 4, 6)),
    at(9, strip("M200 -10V170", 6, "#c9cfe6")), at(12, cut("#46539f", slab(150, 162, 100, 100, 3))), at(14, cut(C.coral, slab(158, 176, 84, 40, 5)) + words("2027", 200, 206, 28, C.white)),
    { z: 16, glow: 1.2, art: cut("#ffcf6b", ball) }, at(18, `<clipPath id="b"><path d="${ball}"/></clipPath><g clip-path="url(#b)">${facets}</g>`));
};

pictures["lanterns"] = () => {
  const lantern = (x, y, r, z) => {
    const ry = r * 0.84, slats = [-0.62, -0.32, 0, 0.32, 0.62].map((t) => `<ellipse cx="${x}" cy="${y}" rx="${Math.abs(t) * r || 0.01}" ry="${ry}" fill="none" stroke="#a52a22" stroke-width="1.8"/>`).join("");
    return [{ z: z - 1, glow: 1.5, art: cut("#ffb347", disc(x, y, r * 0.9, ry * 0.9)) }, { z, sheer: 0.3, art: cut("#e8452f", disc(x, y, r, ry)) + slats },
      at(z + 3, cut(C.sun, slab(x - r * 0.42, y - ry - 5, r * 0.84, 10, 3) + slab(x - r * 0.42, y + ry - 5, r * 0.84, 10, 3))),
      at(z - 2, strip(`M${x} -10V${y - ry}`, 2, C.sun) + [-0.24, -0.08, 0.08, 0.24].map((t) => strip(`M${x + t * r} ${y + ry}V${y + ry + r * 0.62}`, 2.6, C.sun)).join(""))];
  };
  return scene("evening", ground("#6d1c33"), at(2, cut("#7e2439", disc(330, 40, 70)) + cut("#7e2439", disc(40, 210, 90))), lantern(92, 78, 40, 10), lantern(206, 104, 56, 18), lantern(326, 66, 34, 8));
};

/* ---------- Working and getting paid ---------- */

pictures["working-days"] = () => { // one slip of paper for every weekday of 2027, month by month
  const colors = [C.sky, C.leaf, C.sun, C.coral];
  let slips = "";
  for (let m = 0; m < 12; m += 1) {
    let days = 0;
    for (let d = new Date(Date.UTC(2027, m, 1)); d.getUTCMonth() === m; d.setUTCDate(d.getUTCDate() + 1)) if (d.getUTCDay() % 6) days += 1;
    for (let i = 0; i < days; i += 1) slips += cut(colors[Math.floor(m / 3)], slab(19 + m * 30.6, 203 - i * 8.2, 25, 6, 1));
  }
  return scene("day", ground(C.navy), at(5, slips));
};

const coin = (x, y, r, inside = "") => cut(C.sun, disc(x, y, r)) + `<circle cx="${x}" cy="${y}" r="${r * 0.76}" fill="none" stroke="#d99a1f" stroke-width="${r * 0.09}"/>` + inside;
pictures["hourglass"] = () => { // billable hours run through it as coins
  const glass = "M148 34H252C252 82 214 92 214 112C214 132 252 142 252 190H148C148 142 186 132 186 112C186 92 148 82 148 34z";
  return scene("day", ground(C.teal), at(5, cut("#8fd0d3", "M138 34H262C262 88 224 96 224 112C224 128 262 136 262 190H138C138 136 176 128 176 112C176 96 138 88 138 34z")), at(8, cut("#d9f1ef", glass)),
    at(13, `<clipPath id="q"><path d="${glass}"/></clipPath><g clip-path="url(#q)">${[[200, 92], [188, 76], [212, 76], [176, 59], [200, 58], [224, 59], [160, 180], [186, 182], [212, 181], [238, 182], [174, 164], [200, 162], [226, 165], [188, 147], [212, 148]].map(([x, y]) => coin(x, y, 12)).join("")}</g>`),
    at(17, coin(200, 112, 10)), at(15, coin(201, 130, 9)),
    at(22, cut(C.navy, slab(118, 18, 164, 18, 6) + slab(118, 188, 164, 18, 6))), at(19, cut(C.navy, slab(128, 30, 8, 164) + slab(264, 30, 8, 164))));
};

pictures["hourly-rate"] = () => {
  const t = (art) => turn(-12, 200, 112, art);
  return scene("day", ground(C.blush), at(5, strip("M-20 40C40 14 76 70 126 128", 4, C.navy)),
    at(11, t(cut(C.coral, "M96 112L142 48H352a12 12 0 0 1 12 12V164a12 12 0 0 1 -12 12H142z", disc(124, 112, 9)))),
    clock(204, 114, 45, 1, 0, { z: 15 }), at(18, t(words("= ?", 306, 130, 58, C.white))));
};

pictures["interview"] = () => { // a suit for the camera, pyjamas for three in the morning
  const moons = [[122, 156], [150, 190], [118, 214], [166, 164], [236, 160], [268, 186], [240, 212], [282, 158]].map(([x, y], i) => i % 2 ? cut(C.sun, disc(x, y, 3)) : cut(C.sun, `M${x} ${y - 7}a7.4 7.4 0 1 0 7 8.6a6 6 0 0 1 -7 -8.6z`)).join("");
  const legs = "M108 126H194V230H98z", legs2 = "M206 126H292L302 230H206z";
  return scene("day", ground(C.lilac), at(4, cut("#b9a9e6", slab(-20, 204, 480, 60))),
    at(7, `<clipPath id="l"><path d="${legs}${legs2}"/></clipPath>` + cut("#6fa3e3", legs) + cut("#6fa3e3", legs2) + `<g clip-path="url(#l)">${moons}</g>`),
    at(8, cut("#c98a62", "M176 -20H224V30H176z")),
    at(11, cut(C.white, "M150 14L176 -2L200 40L224 -2L250 14V130H150z")), at(15, cut(C.coral, poly([191, 26], [209, 26], [206, 40], [214, 96], [200, 112], [186, 96], [194, 40]))),
    at(19, cut(C.navy, "M176 -4C150 8 112 14 100 34C90 56 90 100 92 132H196L190 84z") + cut(C.navy, "M224 -4C250 8 288 14 300 34C310 56 310 100 308 132H204L210 84z")),
    at(23, cut("#2c3a80", "M176 -4L150 12L164 34L154 42L190 86L198 60z") + cut("#2c3a80", "M224 -4L250 12L236 34L246 42L210 86L202 60z")),
    at(31, cut(C.wood, slab(-20, 120, 480, 16)) ), at(35, cut(C.grey, slab(150, 88, 100, 34, 5)) + cut("#aeb6cc", disc(200, 105, 5)) + cut("#aeb6cc", slab(140, 118, 120, 5, 2))));
};

pictures["split-flap"] = () => {
  const tiles = [..."17"].map((c, i) => [c, 40 + i * 70]).concat([..."00"].map((c, i) => [c, 206 + i * 70]));
  const top = tiles.map(([, x]) => cut("#2a3055", slab(x, 34, 62, 52, 6))).join(""), bottom = tiles.map(([, x]) => cut("#232846", slab(x, 88, 62, 52, 6))).join("");
  const digits = (id, y, h) => `<clipPath id="${id}"><rect x="0" y="${y}" width="400" height="${h}"/></clipPath><g clip-path="url(#${id})">${tiles.map(([c, x]) => words(c, x + 31, 118, 90, C.white)).join("")}</g>`;
  return scene("day", ground(C.moss), at(4, cut(C.ink, slab(26, 20, 332, 134, 12))), at(8, bottom, digits("u", 88, 60)), at(12, top, digits("t", 20, 66)), at(9, cut(C.sun, disc(192, 72, 5) + disc(192, 102, 5))),
    at(22, turn(-5, 296, 178, cut(C.sun, slab(214, 150, 164, 56, 10)) + words("5:00 pm", 296, 190, 34, C.navy))));
};

pictures["magnifier"] = () => { // rows of hours, one looked at closely
  const row = (y, x0, size, gap, h) => Array.from({ length: 15 }, (_, i) => cut([C.navy, C.navy, C.peach, "#fff0c0", "#fff0c0", "#fff0c0", C.lilac, C.navy][(i + y) % 8], slab(x0 + i * gap, y, size, h, 3))).join("");
  const lens = disc(232, 104, 66);
  return scene("day", ground(C.pale), at(4, cut(C.white, slab(16, 22, 368, 230, 10))), at(6, row(48, 30, 20, 23, 30) + row(98, 30, 20, 23, 30) + row(150, 30, 20, 23, 30)),
    at(18, strip("M282 152L352 220", 20, C.wood)), at(16, cut(C.white, lens)), at(17, `<clipPath id="z"><path d="${lens}"/></clipPath><g clip-path="url(#z)">${row(80, 118, 40, 46, 54)}</g>`), at(24, cut(C.navy, disc(232, 104, 76), lens)));
};

pictures["night-window"] = () => { // one lit window, and an hour missing from the clock
  const panes = [];
  for (let r = 0; r < 3; r += 1) for (let c = 0; c < 4; c += 1) if (!(r === 1 && c === 2)) panes.push(slab(26 + c * 58, 30 + r * 72, 38, 50, 3));
  return scene("night", ground("#1c2560"), at(5, cut("#39478f", slab(-20, -20, 282, 300), ...panes, slab(142, 102, 38, 50, 3))), { z: 2, glow: 1.25, art: cut("#ffc76b", slab(136, 96, 50, 62)) },
    at(3, cut("#7a4a2c", slab(142, 140, 38, 14)) + cut("#2a2f55", "M150 152C150 134 172 134 172 152z") + cut("#2a2f55", disc(161, 126, 6.5)) + cut("#3a4170", slab(145, 128, 11, 9, 1))),
    clock(322, 108, 58, 1, 52, { z: 10, rim: "#c9cfe6", face: "#f4f0e4", extra: cut("#1c2560", wedge(322, 108, 57, 2, 3)) }));
};

pictures["billable-pie"] = () => scene("day", ground(C.mint),
  at(4, cut("#9fd0b6", disc(200, 112, 98))),
  at(12, cut(C.navy, wedge(200, 114, 90, 0, 8)) + words("$", 238, 146, 84, C.sun)),
  at(20, move(-12, -9, cut(C.lilac, wedge(200, 114, 90, 8, 12)) + cut(C.white, slab(136, 66, 40, 27, 3)) + strip("M138 69L156 82L174 69", 2.4, "#9486c8"))));

pictures["invoice-paid"] = () => {
  const back = (art) => turn(7, 230, 120, art), front = (art) => turn(-4, 180, 120, art);
  let rows = "";
  for (let i = 0; i < 6; i += 1) rows += cut(i % 2 ? "#eef1f8" : C.white, slab(98, 74 + i * 22, 164, 22)) + cut("#8d96b5", slab(106, 83 + i * 22, [62, 48, 70, 54, 44, 60][i], 4, 2) + slab(224, 83 + i * 22, 28, 4, 2));
  return scene("day", ground(C.sky), at(4, back(cut(C.cream, slab(150, 14, 170, 260, 5)) + lines(272, 60, [34, 34, 34, 34, 34, 34, 34], 20, "#d9b98a", 4))),
    at(11, front(cut(C.white, slab(90, 18, 180, 260, 5)) + words("INVOICE", 104, 54, 24, C.navy, "start") + rows)),
    at(16, front(strip("M236 40V4a9 9 0 0 1 18 0V46a14 14 0 0 1 -28 0V14", 3.4, C.steel))),
    at(20, turn(-14, 300, 158, cut(C.green, slab(238, 128, 128, 60, 10), slab(244, 134, 116, 48, 6)) + words("PAID", 302, 172, 40, C.green))));
};

pictures["end-of-day"] = () => scene("evening", ground("#8a4f86"), at(2, cut("#a5608c", disc(200, 100, 128))), at(5, cut("#cf7f86", disc(200, 100, 96))), at(9, cut("#ffb04f", disc(200, 100, 64))),
  at(13, cloud("long", -34, 66, "#6d3f7c", 0.42) + cloud("loaf", 286, 30, "#6d3f7c", 0.62)),
  at(16, cut("#2b2152", slab(-20, 192, 480, 60))), at(19, cut("#3b3370", slab(116, 104, 168, 92, 8)) + cut("#6a5fa8", disc(200, 150, 8))), at(27, cut("#c9bfe6", "M84 190H316L330 202C330 206 326 208 322 208H78C74 208 70 206 70 202z") + cut("#8f84bb", slab(170, 190, 60, 5, 2.5))));

pictures["missing-entry"] = () => {
  const row = (y, parts) => { let x = 26; return parts.map(([w, color]) => { const piece = color ? cut(color, slab(x, y, w, 34, 6)) + cut("#ffffff", slab(x + 9, y + 11, w * 0.45, 3.4, 1.7) + slab(x + 9, y + 19, w * 0.3, 3.4, 1.7)) : ""; x += w + 6; return piece; }).join(""); };
  return scene("day", ground(C.cream), at(4, cut(C.white, slab(12, 22, 376, 54, 10) + slab(12, 86, 376, 54, 10) + slab(12, 150, 376, 54, 10)) + `<path d="${slab(166, 97, 92, 32, 6)}" fill="#fff7ea" stroke="${C.coral}" stroke-width="2.4" stroke-dasharray="6 5"/>` + words("?", 212, 124, 32, C.coral)),
    at(10, row(32, [[88, C.blue], [120, C.leaf], [60, C.sun], [68, C.blue]]) + row(96, [[134, C.leaf], [94, null], [116, C.blue]]) + row(160, [[70, C.sun], [150, C.blue], [122, C.leaf]])),
    at(22, turn(-38, 300, 170, cut(C.sun, slab(210, 162, 150, 16)) + cut("#e0a429", slab(210, 172, 150, 6)) + cut(C.sand, poly([210, 162], [210, 178], [186, 170])) + cut(C.navy, poly([194, 167.3], [194, 172.7], [186, 170])) + cut(C.rose, slab(360, 162, 18, 16, 4)) + cut(C.steel, slab(354, 162, 8, 16)))));
};

const skyline = (color, towers, floor = 240) => cut(color, towers.map(([x, w, top]) => slab(x, top, w, floor - top)).join(""));
const litWindows = (towers, seed, chance, color = "#ffd98a") => { const roll = dice(seed); let out = ""; for (const [x, w, top] of towers) for (let yy = top + 8; yy < 222; yy += 11) for (let xx = x + 5; xx < x + w - 6; xx += 9) if (roll() < chance) out += cut(color, slab(xx, yy, 4, 5.5, 0.6)); return out; };
pictures["night-pay"] = () => { // hours after 10 pm pay at least 10% more in the Philippines
  const far = [[-10, 46, 160], [40, 36, 138], [80, 52, 168], [150, 40, 150], [196, 60, 176], [262, 34, 146], [300, 50, 164], [356, 60, 152]], near = [[-14, 70, 188], [60, 54, 174], [118, 66, 194], [212, 58, 184], [274, 62, 192], [340, 80, 180]];
  return scene("night", ground("#18215a"), at(4, `<circle cx="236" cy="82" r="66" fill="#232d6e"/>`), { z: 9, glow: 1.0, art: cut("#ffcb55", disc(236, 82, 52)) + `<circle cx="236" cy="82" r="43" fill="none" stroke="#e39b22" stroke-width="3"/>` + words("+10%", 235, 92, 29, "#8a5a0c") },
    at(14, cloud("long", 10, 70, "#3b4896", 0.42)), at(18, cloud("loaf", 268, 104, "#4a58a8", 0.62)), at(7, skyline("#2a3678", far)), at(13, skyline("#141b4c", near)), { z: 14, glow: 1.05, art: litWindows(near, 5, 0.42) }, { z: 8, glow: 0.8, art: litWindows(far, 9, 0.2) });
};

pictures["phone-in-bed"] = () => { // a client calls at 2:47
  const p = (art) => turn(10, 262, 82, art);
  return { ...scene("night", ground("#3b478f"), at(9, turn(-4, 150, 50, cut("#cfd6f2", "M58 -34H236C276 -34 290 -10 286 34C284 88 276 112 236 112C176 118 118 118 58 112C20 112 10 88 10 36C8 -10 20 -34 58 -34z") + strip("M30 96C80 104 210 106 266 96", 2, "#a9b4dd"))), at(6, cut("#4a57a6", slab(-20, -20, 480, 160))),
    at(16, cut("#e9ecfa", hills("#e9ecfa", [146, 140, 150, 144, 138]).match(/d="([^"]+)"/)[1])), at(22, hills("#25306f", [170, 163, 173, 166, 160])), at(24, hills("#2e3a80", [212, 204, 216, 206, 202])),
    at(18, p(cut("#0b1030", slab(222, 12, 80, 146, 12)))), { z: 20, glow: 1.3, art: p(cut("#bcd4ff", slab(227, 19, 70, 132, 7)) + words("2:47", 262, 56, 28, "#1a2560") + lines(242, 68, [40], 8, "#6f86c9", 4)) },
    { z: 22, glow: 1.15, art: p(cut("#35b37a", disc(243, 124, 12)) + cut("#e5533d", disc(281, 124, 12))) }), lamps: [{ x: 262, y: 84, z: 74, color: "#a9c6ff", power: 1.5, size: 34 }] };
};

pictures["scales"] = () => { // paid by the hour, or for the whole job
  const cords = (x) => strip(`M${x} 52L${x - 44} 142M${x} 52L${x + 44} 142`, 2.4, C.navy);
  const pan = (x) => cut(C.navy, `M${x - 54} 142H${x + 54}C${x + 48} 160 ${x + 26} 168 ${x} 168C${x - 26} 168 ${x - 48} 160 ${x - 54} 142z`);
  return scene("day", ground(C.peach), at(3, cut("#f3a878", slab(-20, 196, 480, 60))), at(6, cords(96) + cords(304)), at(8, cut(C.navy, slab(194, 40, 12, 160, 3)) + cut(C.navy, "M150 206C150 194 176 190 200 190C224 190 250 194 250 206z")),
    clock(96, 104, 36, 3, 0, { z: 11 }), at(12, cut(C.kraft, slab(270, 84, 68, 58, 2)) + cut("#e8c79c", slab(297, 84, 14, 58))), at(18, pan(96) + pan(304)), at(15, cut(C.navy, slab(88, 46, 224, 11, 5.5)) + cut(C.sun, disc(200, 46, 12))));
};

pictures["past-midnight"] = () => scene("night", ground("#1c2663"),
  at(4, cut("#f7f0dc", `M76 38a26 26 0 1 0 25 33a21 21 0 0 1 -25 -33z`)), at(2, [[36, 30], [128, 26], [150, 92], [30, 104], [168, 48], [112, 124]].map(([x, y]) => cut("#e8ecff", disc(x, y, 1.6))).join("")),
  { z: 10, glow: 0.86, art: cut("#ffbd92", slab(214, -20, 220, 280)) }, { z: 13, glow: 0.92, art: cut("#ffdf9a", disc(318, 66, 44)) }, { z: 16, glow: 0.98, art: cut("#ffc23e", disc(318, 66, 28)) },
  { z: 24, glow: 0.96, art: cut("#fff3d6", slab(38, 134, 324, 50, 25)) + words("10 pm", 60, 168, 26, C.navy, "start") + words("6 am", 342, 168, 26, C.navy, "end") + cut(C.coral, disc(200, 159, 7)) + strip("M154 159H180M220 159H258", 3.4, C.coral) });

pictures["tape-measure"] = () => { // planned two hours, took more than six
  let marks = "";
  for (let i = 0; i < 27; i += 1) marks += cut(C.navy, slab(134 + i * 10.5, 128, 1.8, i % 4 === 0 ? 22 : i % 2 ? 9 : 14));
  for (let i = 1; i < 7; i += 1) marks += words(String(i), 134 + i * 42, 172, 20, C.navy);
  return scene("day", ground(C.leaf), at(6, cut(C.sun, slab(100, 128, 340, 52)) + marks), at(12, cut(C.coral, slab(18, 70, 118, 116, 24)) + cut("#cf4f34", slab(118, 122, 18, 64))), at(17, cut(C.white, disc(74, 126, 38)) + cut(C.navy, disc(74, 126, 13))),
    at(14, strip("M218 128V48", 4, C.navy)), at(18, cut(C.white, "M218 44H302L288 62L302 80H218z") + words("plan", 250, 69, 22, C.navy)));
};

pictures["noon-midnight"] = () => {
  const half = (id, x) => `<clipPath id="${id}"><rect x="${x}" y="0" width="200" height="225"/></clipPath>`, stars = [[232, 74], [262, 88], [272, 122], [226, 164], [252, 160]];
  return scene("day", ground(C.sky), at(4, cut(C.navy, slab(200, -20, 240, 280))), { z: 8, art: half("a", 0) + half("b", 200) + `<g clip-path="url(#a)">${cut("#fff6dc", disc(200, 112, 88))}</g><g clip-path="url(#b)">${cut("#2b3777", disc(200, 112, 88))}${stars.map(([x, y]) => cut("#e8ecff", disc(x, y, 1.8))).join("")}</g>` },
    at(16, cut(C.white, disc(200, 112, 98), disc(200, 112, 86))), at(12, cut(C.sun, disc(158, 118, 20)) + Array.from({ length: 10 }, (_, i) => turn(i * 36, 158, 118, strip("M158 91V85", 4, C.sun))).join("") + cut("#fdf3d8", "M244 98a22 22 0 1 0 19 32a18 18 0 0 1 -19 -32z")),
    at(18, strip("M200 124V62", 7, C.coral)), at(9, half("a", 0) + half("b", 200) + `<g clip-path="url(#a)">${words("12", 200, 52, 34, C.navy)}</g><g clip-path="url(#b)">${words("12", 200, 52, 34, "#fff6dc")}</g>`), at(21, cut(C.coral, disc(200, 112, 8))));
};

pictures["thirty-days"] = () => {
  let tiles = "";
  for (let i = 0; i < 29; i += 1) { const x = 40 + (i % 6) * 54, y = 10 + Math.floor(i / 6) * 42; tiles += cut(i % 6 > 3 ? "#e4efe7" : C.white, slab(x, y, 48, 36, 5)) + words(String(i + 1), x + 9, y + 17, 12, "#6d8f80", "start"); }
  return scene("day", ground(C.green), at(5, tiles), at(16, coin(334, 196, 34) + words("30", 334, 207, 30, "#8a5a0c")));
};

pictures["interruptions"] = () => {
  const bubble = (x, y, w, h, color, inside) => cut(color, slab(x, y, w, h, 12)) + cut(color, poly([x + 16, y + h - 4], [x + 38, y + h - 4], [x + 18, y + h + 16])) + inside;
  return scene("day", ground(C.blue), at(5, cut("#f8f2e6", slab(-20, 96, 84, 34)) + cut("#f8f2e6", slab(150, 96, 42, 34)) + cut("#f8f2e6", slab(288, 96, 30, 34)) + cut("#f8f2e6", slab(392, 96, 40, 34))), at(4, cut("#2b3aa9", slab(64, 96, 328, 34))),
    at(18, bubble(58, 42, 96, 76, C.coral, [84, 106, 128].map((x) => cut(C.white, disc(x, 80, 7))).join(""))), at(24, bubble(196, 74, 88, 72, C.sun, cut(C.navy, "M240 86C226 86 222 98 222 108C222 116 218 120 216 124H264C262 120 258 116 258 108C258 98 254 86 240 86z") + cut(C.navy, disc(240, 130, 5)))),
    at(20, bubble(314, 34, 82, 66, C.mint, cut(C.moss, slab(330, 48, 50, 36, 4)) + strip("M333 52L355 69L377 52", 3, C.mint))));
};

pictures["two-screens"] = () => // the same invitation, two different times
  scene("day", ground(C.lilac), at(3, cut("#b9abe4", slab(-20, 184, 480, 60))), at(9, cut(C.navy, slab(44, 28, 212, 144, 10))), at(12, cut(C.white, slab(54, 38, 192, 124, 4)) + cut(C.blue, "M54 66V42a4 4 0 0 1 4 -4H242a4 4 0 0 1 4 4V66z") + words("9:00", 150, 131, 62, C.navy)),
    at(17, cut(C.grey, "M26 172H274L286 186C286 192 282 194 278 194H22C18 194 14 192 14 186z") + cut("#aeb6cc", slab(124, 172, 52, 5, 2.5))),
    at(24, turn(6, 320, 118, cut(C.ink, slab(278, 34, 84, 162, 13)))), at(27, turn(6, 320, 118, cut(C.white, slab(284, 42, 72, 146, 7)) + cut(C.coral, "M284 66V49a7 7 0 0 1 7 -7H349a7 7 0 0 1 7 7V66z") + words("10:00", 320, 119, 22, C.navy) + lines(298, 138, [44, 30], 11, C.grey, 4))));

pictures["envelope"] = () => {
  const t = (art) => turn(-4, 200, 112, art), teeth = [];
  for (let i = 0; i < 9; i += 1) teeth.push(disc(268 + i * 9.5, 46, 2.9), disc(268 + i * 9.5, 128, 2.9));
  for (let i = 1; i < 9; i += 1) teeth.push(disc(266, 46 + i * 9.1, 2.9), disc(346, 46 + i * 9.1, 2.9));
  const waves = Array.from({ length: 5 }, (_, i) => strip(`M150 ${56 + i * 12}q12 -8 24 0t24 0t24 0t24 0t24 0`, 2.6, "#8d96b5")).join("");
  return scene("day", ground("#e27a5c"), at(6, t(cut(C.white, slab(34, 26, 332, 176, 6)))), at(7, t(waves + `<circle cx="160" cy="80" r="30" fill="none" stroke="#8d96b5" stroke-width="2.6"/>` + words("3 pm", 62, 160, 26, C.navy, "start") + words("Manila time", 62, 184, 18, "#616986", "start"))),
    at(10, t(cut(C.sky, slab(266, 46, 80, 82)) + glue("#ffffff", ...teeth))), clock(306, 80, 29, 3, 0, { z: 13 }));
};

const inside = (id, shape, art) => `<clipPath id="${id}"><path d="${shape}"/></clipPath><g clip-path="url(#${id})">${art}</g>`;
const without = (id, hole, art) => `<mask id="${id}" maskUnits="userSpaceOnUse" x="-50" y="-50" width="560" height="360"><rect x="-50" y="-50" width="560" height="360" fill="#fff"/><path d="${hole}" fill="#000"/></mask><g mask="url(#${id})">${art}</g>`;

pictures["stopwatches"] = () => scene("day", ground(C.mint), [[60, 0.25, C.coral], [154, 0.8, C.navy], [248, 0.5, C.teal], [342, 0.62, C.violet]].map(([x, part, color], i) => {
  const y = i % 2 ? 140 : 118, r = 45;
  return [at(6, cut(C.steel, slab(x - 5, y - r * 1.3, 10, 16, 2)) + turn(42, x, y, cut(C.steel, slab(x - 4, y - r * 1.18, 8, 12, 2)))), at(9, cut(color, slab(x - 11, y - r * 1.44, 22, 10, 3)) + turn(42, x, y, cut(color, slab(x - 7, y - r * 1.27, 14, 7, 2)))),
    clock(x, y, r, 0, 0, { z: 8, rim: color, ink: C.navy, hands: false, extra: cut(C.sun, wedge(x, y, r * 0.87, 0, part * 12)) }), at(14, turn(part * 360, x, y, strip(`M${x} ${y + 6}V${y - r * 0.68}`, 3.2, C.navy))), at(17, cut(color, disc(x, y, 5)))];
}));

pictures["empty-chair"] = () => { // a video call, one side has not come
  const left = slab(18, 20, 176, 146, 12), right = slab(206, 20, 176, 146, 12);
  const me = cut("#ffb98f", left) + cut("#c98a62", slab(96, 98, 20, 30, 4)) + cut(C.teal, "M50 176C52 138 78 122 106 122C134 122 160 138 162 176z") + cut("#d59a72", disc(106, 82, 25)) + cut(C.ink, "M79 84C76 54 92 46 108 47C126 48 136 60 133 86C130 74 122 68 104 70C92 70 84 74 79 84z") + strip("M80 84C80 38 132 38 132 84", 3.4, C.navy) + cut(C.navy, slab(75, 78, 9, 18, 4) + slab(128, 78, 9, 18, 4)) + cut(C.ink, disc(101, 84, 2.7) + disc(119, 84, 2.7)) + strip("M102 97H114", 2.4, "#8a4f35");
  const chair = cut("#39457f", slab(206, 20, 176, 146, 12)) + strip("M294 120V172", 8, "#8d96b5") + strip("M262 92V124H326V92", 6, "#8d96b5");
  return scene("day", ground(C.ink), at(6, inside("me", left, me), inside("no", right, chair)), at(13, inside("no2", right, cut(C.lilac, slab(264, 46, 60, 64, 16)) + cut("#b9abe4", slab(256, 114, 76, 16, 8)))),
    at(9, cut(C.steel, disc(160, 196, 13)) + cut(C.steel, disc(240, 196, 13))), at(13, cut(C.coral, slab(182, 183, 36, 26, 13))));
};

pictures["kitchen-timers"] = () => { // three timers at once
  const band = (x, w, number) => cut(C.white, slab(x - w / 2, 122, w, 24, 3)) + Array.from({ length: 9 }, (_, i) => cut(C.navy, slab(x - w / 2 + 6 + i * ((w - 14) / 8), 122, 1.7, i % 2 ? 4 : 7))).join("") + words(number, x, 143.5, 13, C.navy) + cut(C.navy, poly([x - 6, 113], [x + 6, 113], [x, 123]));
  const tomato = cut("#e5492f", "M84 60C122 56 144 84 142 122C140 164 116 188 84 188C52 188 28 164 26 122C24 84 46 56 84 60z"), leafs = [-64, -28, 8, 44, 80].map((a) => turn(a, 84, 64, cut(C.green, "M84 66C76 54 78 44 84 36C90 44 92 54 84 66z"))).join("");
  const lemon = "M140 128C147 124 149 114 157 104C169 86 186 78 203 78C220 78 237 86 249 104C257 114 259 124 266 128C259 133 257 144 249 154C237 172 220 180 203 180C186 180 169 172 157 154C149 144 147 133 140 128z";
  const egg = "M322 58C348 58 366 100 366 134C366 166 348 188 322 188C296 188 278 166 278 134C278 100 296 58 322 58z";
  return scene("day", ground(C.sky), at(3, cut("#6fa5dd", slab(-20, 178, 480, 80))), at(9, tomato), at(13, leafs), at(9, cut("#ffd23f", lemon)), at(13, cut(C.leaf, "M204 78C210 56 232 50 246 54C240 70 224 80 204 78z")), at(9, cut("#f6d7b5", egg)),
    at(14, inside("b1", "M84 60C122 56 144 84 142 122C140 164 116 188 84 188C52 188 28 164 26 122C24 84 46 56 84 60z", band(84, 124, "25")), inside("b2", lemon, band(203, 128, "10")), inside("b3", egg, band(322, 96, "3"))));
};

pictures["lost-day"] = () => { // Manila went from December 30 straight to January 1
  const gap = `<path d="${slab(148, 28, 104, 128, 6)}" fill="none" stroke="#e9c9a4" stroke-width="2.4" stroke-dasharray="7 6"/>`;
  return scene("evening", ground("#a5533f"), leaf(26, 28, 104, 128, 30, { title: "DEC", head: C.navy, z: 8 }), at(2, gap), leaf(270, 28, 104, 128, 1, { title: "JAN", head: C.navy, z: 8 }), leaf(150, 92, 104, 128, 31, { title: "DEC", head: C.coral, z: 24, tilt: 21, paper: "#fff3dc" }));
};

pictures["missing-hour"] = () => { // on one night in March there is no 2:30
  const x = 170, y = 116, r = 92, hole = wedge(x, y, r + 8, 2, 3), numbers = [1, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((h) => { const a = (h / 12) * Math.PI * 2; return words(String(h), x + Math.sin(a) * r * 0.7, y - Math.cos(a) * r * 0.7 + 6.5, 18, C.navy); }).join("");
  const face = cut(C.white, disc(x, y, r * 0.96)) + numbers, rim = cut(C.navy, disc(x, y, r), disc(x, y, r * 0.88)), out = (art) => move(42, -11, art);
  return scene("day", ground(C.sun), at(6, without("h1", hole, face)), at(12, without("h2", hole, rim)), at(17, out(inside("h3", hole, cut(C.coral, disc(x, y, r))))), at(18, out(inside("h4", hole, words("1h", x + r * 0.63, y - r * 0.09, 24, C.white)))),
    at(11, turn(58, x, y, strip(`M${x} ${y + 9}V${y - r * 0.42}`, 7, C.navy))), at(14, strip(`M${x} ${y + 12}V${y - r * 0.6}`, 5, C.navy)), at(17, cut(C.coral, disc(x, y, 7))));
};

pictures["taped-clock"] = () => { // clocks that nobody may change any more
  const tape = (deg, x, y, w) => { const teeth = Array.from({ length: 7 }, (_, i) => [x - w / 2 + (i % 2 ? 4 : 0), y - 13 + i * 4.4]), back = Array.from({ length: 7 }, (_, i) => [x + w / 2 - (i % 2 ? 4 : 0), y + 13 - i * 4.4]); return turn(deg, x, y, cut("#ffdc78", poly(...teeth, ...back))); };
  return scene("day", ground(C.teal), clock(200, 112, 94, 0, 0, { hands: false }), at(9, turn(-52, 200, 112, strip("M200 124V60", 9, C.navy))), at(12, turn(52, 200, 112, strip("M200 126V46", 6, C.navy))), at(14, cut(C.coral, disc(200, 112, 8))),
    { z: 20, veil: 0.86, art: tape(-10, 276, 74, 88) }, { z: 20, veil: 0.86, art: tape(14, 124, 82, 88) });
};

/* ---------- Events of the year ---------- */

pictures["ramadan"] = () => {
  const gold = "#d9962b", body = poly([92, 88], [148, 88], [162, 154], [78, 154]);
  const domes = "M-20 240V196H20V176C20 158 44 152 48 140C52 152 76 158 76 176V196H176V188H184V120L190 108L196 120V188H214V172C214 146 246 138 252 120C258 138 290 146 290 172V188H308V120L314 108L320 120V188H328V196H420V240z";
  return { ...scene("evening", ground("#4b3a7c"), at(2, cut("#5e4a92", disc(306, 74, 92))), at(7, cut("#ffe0a0", "M296 26a50 50 0 1 0 52 62a41 41 0 0 1 -52 -62z")), at(5, cut("#3a2c68", domes)),
    { z: 11, glow: 1.25, art: cut("#ffce6b", body) }, at(13, strip("M120 -10V34", 2.4, gold) + `<circle cx="120" cy="42" r="8" fill="none" stroke="${gold}" stroke-width="3.4"/>`),
    at(16, cut(gold, "M88 82C90 62 112 60 120 48C128 60 150 62 152 82z") + cut(gold, slab(84, 81, 72, 9, 3) + slab(70, 152, 100, 10, 3)) + cut(gold, poly([82, 162], [158, 162], [144, 178], [96, 178])) + strip("M92 88L78 154M148 88L162 154M111 88L106 154M129 88L134 154", 3.2, gold) + strip("M85 122H155", 3, gold))),
    lamps: [{ x: 120, y: 122, z: 60, color: "#ffbe5e", power: 0.7, size: 40 }] };
};

const heart = (x, y, s) => `M${x} ${y + 0.92 * s}C${x - 1.5 * s} ${y - 0.05 * s} ${x - 0.82 * s} ${y - 1.12 * s} ${x} ${y - 0.36 * s}C${x + 0.82 * s} ${y - 1.12 * s} ${x + 1.5 * s} ${y - 0.05 * s} ${x} ${y + 0.92 * s}z`;
pictures["love-letter"] = () => { const t = (art) => turn(-5, 200, 118, art); return scene("day", ground(C.rose), at(2, [[40, 46, 16], [364, 60, 20], [30, 180, 20], [120, 22, 10]].map(([x, y, s]) => cut("#ee9aa6", heart(x, y, s))).join("")),
  at(8, t(cut("#f3e4da", slab(66, 42, 268, 160, 8)))), at(12, t(cut(C.white, "M66 58L190 138C196 142 204 142 210 138L334 58V194a8 8 0 0 1 -8 8H74a8 8 0 0 1 -8 -8z"))), at(16, t(cut("#fff8f2", "M72 42H328C336 42 336 52 330 56L208 146C203 150 197 150 192 146L70 56C64 52 64 42 72 42z"))), at(25, t(cut(C.red, heart(200, 140, 34))))); };

pictures["super-bowl"] = () => {
  const ball = "M112 104C146 48 254 48 288 104C254 160 146 160 112 104z", t = (art) => turn(-24, 200, 104, art);
  const field = Array.from({ length: 9 }, (_, i) => cut(i % 2 ? "#3f8f5a" : "#4da169", poly([200 + (i - 4.5) * 44, 150], [200 + (i - 3.5) * 44, 150], [200 + (i - 3.5) * 92, 240], [200 + (i - 4.5) * 92, 240]))).join("") + Array.from({ length: 8 }, (_, i) => strip(`M${200 + (i - 3.5) * 44} 150L${200 + (i - 3.5) * 92} 240`, 2.6, "#eef7ee", "butt")).join("");
  const lights = (x) => Array.from({ length: 8 }, (_, i) => cut("#fff6d8", disc(x + (i % 4) * 17, 24 + Math.floor(i / 4) * 17, 6))).join("");
  return { ...scene("night", ground("#24306f"), at(4, field), at(6, cut("#0f1740", slab(12, 12, 76, 42, 5) + slab(312, 12, 76, 42, 5)) + strip("M50 54V150M350 54V150", 5, "#0f1740")), { z: 8, glow: 1.35, art: lights(24) + lights(324) },
    at(26, t(cut("#a4562f", ball) + inside("fb", ball, strip("M144 40V170M256 40V170", 9, "#fdfcf8", "butt")))), at(29, t(strip("M170 92H230", 4, C.white) + [176, 188, 200, 212, 224].map((x) => strip(`M${x} 84V100`, 4, C.white)).join("")))),
    lamps: [{ x: 60, y: 40, z: 120, color: "#fff2d0", power: 1.5, size: 30 }, { x: 340, y: 40, z: 120, color: "#fff2d0", power: 1.5, size: 30 }] };
};

const egg = (x, y, r) => `M${x} ${y - 1.34 * r}C${x + 0.6 * r} ${y - 1.34 * r} ${x + r} ${y - 0.4 * r} ${x + r} ${y + 0.12 * r}C${x + r} ${y + 0.68 * r} ${x + 0.58 * r} ${y + r} ${x} ${y + r}C${x - 0.58 * r} ${y + r} ${x - r} ${y + 0.68 * r} ${x - r} ${y + 0.12 * r}C${x - r} ${y - 0.4 * r} ${x - 0.6 * r} ${y - 1.34 * r} ${x} ${y - 1.34 * r}z`;
pictures["easter-eggs"] = () => {
  const zigzag = (y, w, color) => strip(`M0 ${y}${Array.from({ length: 24 }, (_, i) => `L${(i + 1) * 17} ${y + (i % 2 ? 0 : 15)}`).join("")}`, w, color, "butt");
  const grass = (y, seed, color) => { const roll = dice(seed); return cut(color, `M-10 240V${y}${Array.from({ length: 48 }, (_, i) => `L${-6 + i * 9} ${y - 12 - roll() * 24}L${-1 + i * 9} ${y + 4}`).join("")}V240z`); };
  const dots = Array.from({ length: 60 }, (_, i) => cut(C.white, disc((i % 10) * 17 + (Math.floor(i / 10) % 2) * 8.5 + 240, Math.floor(i / 10) * 21 + 48, 4.4))).join("");
  return scene("dawn", ground("#ffe6bf"), at(4, grass(170, 3, "#7fbf8f")), at(11, turn(-13, 104, 128, cut(C.lilac, egg(104, 122, 52)) + inside("e1", egg(104, 122, 52), zigzag(84, 8, C.violet) + zigzag(124, 8, C.white)))), at(11, turn(11, 300, 128, cut("#f58b72", egg(300, 124, 52)) + inside("e2", egg(300, 124, 52), dots))),
    at(18, cut(C.sun, egg(202, 116, 62)) + inside("e3", egg(202, 116, 62), cut(C.coral, slab(130, 82, 150, 13)) + cut(C.white, slab(130, 95, 150, 34)) + cut(C.teal, slab(130, 129, 150, 13)) + Array.from({ length: 7 }, (_, i) => cut(C.teal, disc(148 + i * 18, 112, 5))).join(""))), at(25, grass(196, 8, C.leaf)), at(31, grass(218, 5, C.green)));
};

const flower = (x, y, r, petals, color, heartColor) => Array.from({ length: petals }, (_, i) => turn((i * 360) / petals, x, y, cut(color, disc(x, y - r * 0.6, r * 0.36, r * 0.48)))).join("") + cut(heartColor, disc(x, y, r * 0.3));
pictures["bouquet"] = () => scene("day", ground("#fbd3cf"), at(2, cut("#f7bfbd", disc(200, 108, 118))),
  at(6, [[-46, 116, 66], [46, 284, 66], [-20, 162, 34], [22, 242, 34]].map(([a, x, y]) => turn(a, x, y + 24, cut(C.green, `M${x} ${y + 62}C${x - 20} ${y + 30} ${x - 14} ${y - 6} ${x} ${y - 24}C${x + 14} ${y - 6} ${x + 20} ${y + 30} ${x} ${y + 62}z`))).join("")),
  at(9, cut("#e3b588", poly([106, 104], [150, 84], [200, 98], [250, 84], [294, 104], [226, 236], [174, 236]))), at(13, flower(146, 72, 36, 8, C.white, C.sun) + flower(254, 70, 36, 8, C.lilac, C.sun)), at(19, flower(200, 58, 42, 9, C.coral, "#8f2436")), at(24, flower(168, 106, 30, 7, C.sun, C.coral) + flower(234, 106, 30, 7, C.rose, C.sun)),
  at(31, cut(C.kraft, poly([98, 120], [196, 178], [214, 240], [172, 240]))), at(36, cut("#dcae7c", poly([302, 120], [184, 176], [186, 240], [228, 240]))), at(42, cut(C.red, slab(168, 186, 64, 13, 3)) + cut(C.red, "M200 192C176 168 158 178 164 192C158 206 176 216 200 194C224 216 242 206 236 192C242 178 224 168 200 192z")));

pictures["curtain"] = () => { // the envelope, please
  const fold = (x, i, side) => { const w = 27; return at(10 + (i % 2) * 6, cut(i % 2 ? "#c9342f" : "#a92629", `M${x} -10H${x + w}C${x + w} 90 ${x + w + side * (6 - i) * 5} 150 ${x + w + side * (6 - i) * 3} 240H${x + side * (6 - i) * 3}C${x + side * (6 - i) * 5} 150 ${x} 90 ${x} -10z`)); };
  const bows = Array.from({ length: 6 }, (_, i) => cut(i % 2 ? "#b52b2b" : "#cf3b33", `M${-20 + i * 74} -10H${54 + i * 74}V20C${46 + i * 74} 50 ${-12 + i * 74} 50 ${-20 + i * 74} 20z`)).join("");
  return scene("evening", ground("#241b4d"), { z: 2, glow: 0.34, art: cut("#c9b7ff", poly([186, -10], [214, -10], [292, 200], [108, 200])) }, at(4, cut("#7a4a2c", slab(-20, 186, 480, 60))), { z: 5, glow: 0.8, art: cut("#ffe7b0", disc(200, 200, 82, 13)) },
    Array.from({ length: 5 }, (_, i) => fold(-26 + i * 26, 5 - i, -1)), Array.from({ length: 5 }, (_, i) => fold(295 + i * 26, i + 1, 1)), at(24, bows), at(27, strip(`M-20 22${Array.from({ length: 6 }, (_, i) => `C${-12 + i * 74} 52 ${46 + i * 74} 52 ${54 + i * 74} 22`).join("")}`, 4, C.sun)),
    at(13, turn(-7, 200, 140, cut(C.sun, slab(148, 104, 104, 72, 5)))), at(18, turn(-7, 200, 140, cut("#ffd76e", "M150 104H250C254 104 254 108 251 111L206 146C202 149 198 149 194 146L149 111C146 108 146 104 150 104z"))), at(23, turn(-7, 200, 140, cut(C.red, disc(200, 144, 10)))));
};

pictures["four-seasons"] = () => {
  const panel = (i, sky, floor) => at(0 + i * 3, cut(sky, slab(i * 100, -20, 440 - i * 100, 280)) + cut(floor, slab(i * 100, 178, 440 - i * 100, 80)));
  const trunk = (i) => { const x = 50 + i * 100; return cut("#80502f", `M${x - 7} 196C${x - 4} 160 ${x - 4} 130 ${x - 3} 104H${x + 3}C${x + 4} 130 ${x + 4} 160 ${x + 7} 196z`) + strip(`M${x} 138L${x - 20} 108M${x} 124L${x + 18} 94`, 4, "#80502f"); };
  const crown = (i, a, b) => { const x = 50 + i * 100; return [at(8 + i * 3, trunk(i)), at(13 + i * 3, glue(a, disc(x - 18, 104, 22), disc(x + 19, 100, 22), disc(x, 82, 27))), at(18 + i * 3, glue(b, disc(x - 8, 98, 15), disc(x + 13, 84, 13), disc(x - 9, 72, 11)))]; };
  const petals = [[22, 176], [38, 152], [78, 164], [66, 186], [14, 142]].map(([x, y]) => cut("#f29bb0", disc(x, y, 3, 2.2))).join(""), leaves = [[222, 186], [238, 150], [274, 168], [284, 190], [262, 196]].map(([x, y]) => turn(x, x, y, cut("#d9552f", disc(x, y, 4.4, 2.6)))).join("");
  const x = 350, snow = [[318, 40], [338, 26], [372, 44], [388, 82], [314, 120], [386, 134], [330, 152]].map(([a, b]) => cut(C.white, disc(a, b, 2.8))).join("");
  return scene("day", panel(0, "#cfe7f7", "#a9d8a5"), panel(1, "#86c5f4", "#63b06f"), panel(2, "#ffdba3", "#d99a4e"), panel(3, "#a9bfe2", "#f3f7fd"), crown(0, "#f7b3c2", "#fccdd6"), crown(1, "#3f9a61", "#6cbd7e"), crown(2, "#ec7a35", "#f7a94c"), at(6, petals), at(12, leaves),
    at(17, trunk(3) + strip(`M${x} 108V72M${x - 20} 108L${x - 30} 86M${x - 11} 122L${x - 13} 92M${x + 18} 94L${x + 28} 74M${x + 9} 110L${x + 31} 100M${x} 96L${x - 12} 78M${x} 92L${x + 11} 76`, 3, "#80502f")), at(20, snow));
};

pictures["shirt-tie"] = () => {
  const blade = "M188 74H212L236 208L200 246L164 208z", knot = "M178 40H222L212 76H188z", stripe = (n0) => Array.from({ length: n0 }, (_, i) => strip(`M140 ${96 + i * 34}L262 ${52 + i * 34}`, 9, C.sun, "butt")).join("");
  return scene("day", ground("#8dbbe9"), at(4, cut("#9cc6ef", slab(184, 30, 32, 220))), at(5, [120, 170].map((y) => cut("#f4f8fd", disc(200, y, 4))).join("")), at(6, cut("#7fb0e2", slab(278, 128, 82, 110, 6))), at(9, cut("#9cc6ef", slab(278, 128, 82, 20, 6))), at(8, cut(C.navy, slab(298, 98, 9, 44, 3)) + cut(C.coral, slab(318, 104, 9, 38, 3))), at(10, cut(C.steel, slab(300, 122, 3, 20, 1))),
    at(12, cut("#6f4b2d", poly([148, -10], [252, -10], [200, 46]))), at(17, cut(C.red, blade) + inside("tb", blade, stripe(6))), at(22, cut("#b83426", knot)), at(27, cut("#cfe3f7", poly([146, -20], [92, 6], [118, 86], [192, 44]))), at(27, cut("#cfe3f7", poly([254, -20], [308, 6], [282, 86], [208, 44]))));
};

pictures["football-sunrise"] = () => { // for the Philippines the matches are at dawn
  const x = 200, y = 150, r = 74, ring = (n0, q, a0) => Array.from({ length: n0 }, (_, i) => { const a = ((a0 + (i * 360) / n0) * Math.PI) / 180; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; });
  const centre = ring(5, 25, -90), seams = ring(5, 48, -90), outer = ring(5, 82, -54);
  const dark = cut(C.navy, poly(...centre)) + ring(5, 78, -90).map(([a, b], i) => cut(C.navy, poly(...Array.from({ length: 5 }, (_, k) => { const q = ((-90 + i * 72 + 180 + k * 72) * Math.PI) / 180; return [a + Math.cos(q) * 27, b + Math.sin(q) * 27]; })))).join("");
  const lines = centre.map(([a, b], i) => strip(`M${a} ${b}L${seams[i][0]} ${seams[i][1]}`, 2.6, C.navy)).join("");
  const rays = Array.from({ length: 13 }, (_, i) => turn(-90 + i * 15, x, y, cut(i % 2 ? "#ffb36b" : "#ffd07a", poly([x - 11, y - 88], [x + 11, y - 88], [x + 22, y - 260], [x - 22, y - 260])))).join("");
  return scene("dawn", ground("#ffcaa0"), at(2, rays), { z: 12, art: cut(C.white, disc(x, y, r)) + inside("so", disc(x, y, r), dark + lines) }, at(20, hills("#3d8f6b", [168, 172, 166, 171, 168])), at(26, hills("#2c7a5a", [194, 188, 196, 189, 194])), at(27, strip("M-20 206C100 200 300 200 420 206", 4, C.white)));
};

pictures["eclipse"] = () => { // over the Nile at Luxor, two minutes past one
  const x = 214, y = 84, spikes = Array.from({ length: 18 }, (_, i) => turn(i * 20, x, y, cut("#ffe2a6", poly([x - 7, y - 50], [x + 7, y - 50], [x, y - (i % 3 ? 74 : 96)])))).join("");
  const sail = (a, b, k) => cut("#d8d3ea", `M${a} ${b}C${a + 4 * k} ${b - 40 * k} ${a + 22 * k} ${b - 74 * k} ${a + 40 * k} ${b - 92 * k}C${a + 42 * k} ${b - 56 * k} ${a + 40 * k} ${b - 24 * k} ${a + 34 * k} ${b - 2 * k}z`) + cut("#0c1030", `M${a - 16 * k} ${b}H${a + 50 * k}C${a + 44 * k} ${b + 12 * k} ${a - 8 * k} ${b + 12 * k} ${a - 16 * k} ${b}z`);
  const palm = (a, b, k) => strip(`M${a} ${b}C${a + 4 * k} ${b - 30 * k} ${a - 2 * k} ${b - 50 * k} ${a + 6 * k} ${b - 74 * k}`, 5 * k, "#0c1030") + [-150, -110, -60, -20, 20].map((d) => turn(d + 65, a + 6 * k, b - 74 * k, cut("#0c1030", `M${a + 6 * k} ${b - 74 * k}C${a + 20 * k} ${b - 92 * k} ${a + 38 * k} ${b - 88 * k} ${a + 46 * k} ${b - 74 * k}C${a + 32 * k} ${b - 80 * k} ${a + 20 * k} ${b - 78 * k} ${a + 6 * k} ${b - 74 * k}z`))).join("");
  return scene("night", ground("#1d2660"), at(3, cut("#2b3680", disc(x, y, 128))), at(6, cut("#3f4a9a", disc(x, y, 92))), { z: 10, glow: 0.9, art: spikes }, { z: 13, glow: 1.4, art: cut("#fff3d2", disc(x, y, 56)) }, at(20, cut("#080a1c", disc(x, y, 49))), at(9, hills("#3a2f5e", [170, 158, 168, 152, 166])), at(14, hills("#1a2050", [190, 188, 191, 188, 190])), at(18, palm(54, 194, 1.05) + palm(92, 196, 0.72)), at(20, sail(306, 200, 0.82)), at(24, hills("#141a45", [212, 209, 213, 210, 212])));
};

pictures["star-lantern"] = () => { // a parol, the Christmas star of the Philippines
  const x = 200, y = 100, tip = (i, q) => { const a = ((-90 + i * 36) * Math.PI) / 180; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; };
  const colors = [["#ff6a4d", "#e5432f"], ["#ffd257", "#f4b023"], ["#57c489", "#2f9f68"], ["#ffd257", "#f4b023"], ["#ff6a4d", "#e5432f"]];
  const arms = colors.map(([a, b], i) => cut(a, poly([x, y], tip(i * 2, 82), tip(i * 2 - 1, 36))) + cut(b, poly([x, y], tip(i * 2, 82), tip(i * 2 + 1, 36)))).join("");
  const tail = (i, color) => { const [a, b] = tip(i * 2, 82); return Array.from({ length: 7 }, (_, k) => strip(`M${a} ${b}C${a + (k - 3) * 2} ${b + 18} ${a + (k - 3) * 4} ${b + 26} ${a + (k - 3) * 4.4} ${b + 44 + (k % 2) * 6}`, 3, k % 2 ? color : "#fff1cf")).join(""); };
  const lamps = Array.from({ length: 11 }, (_, i) => { const a = i * 40, b = 22 + Math.sin((i / 10) * Math.PI) * 14; return [a, b, ["#ffcf5a", "#ff7d5e", "#7fd6a4"][i % 3]]; });
  return { ...scene("night", ground("#1a255f"), at(2, cut("#25327a", disc(x, y, 118))), at(6, strip("M-10 20C110 46 290 46 410 20", 2.4, "#0e1438")), { z: 9, glow: 1.2, art: lamps.filter(([a]) => Math.abs(a - 200) > 50).map(([a, b, color]) => cut(color, disc(a, b + 5, 6, 8))).join("") },
    at(8, strip(`M${x} -10V22`, 2.4, C.sun)), at(12, `<circle cx="${x}" cy="${y}" r="66" fill="none" stroke="#ffd257" stroke-width="5"/>`), { z: 11, glow: 1.0, art: tail(2, "#ff6a4d") + tail(3, "#57c489") }, { z: 17, glow: 1.15, art: arms }, { z: 24, glow: 1.3, art: cut("#fff1cf", disc(x, y, 17)) }, at(27, cut("#e5432f", disc(x, y, 8)))),
    lamps: [{ x, y, z: 60, color: "#ffc46b", power: 0.8, size: 60 }] };
};

pictures["pumpkin"] = () => {
  const x = 200, y = 132, lobes = [[-62, 34, "#d9641f"], [62, 34, "#d9641f"], [-36, 42, "#ea7a2a"], [36, 42, "#ea7a2a"], [0, 40, "#f58f3a"]];
  const eyes = [poly([152, 128], [186, 128], [172, 100]), poly([214, 128], [248, 128], [228, 100]), poly([192, 144], [208, 144], [200, 131])], mouth = "M138 148C160 168 240 168 262 148C258 182 232 196 200 196C168 196 142 182 138 148z";
  const teeth = [poly([170, 158], [188, 160], [186, 172], [172, 170]), poly([214, 160], [232, 157], [230, 170], [216, 172]), poly([190, 196], [210, 196], [209, 183], [191, 183])];
  const bat = (a, b, k) => cut("#120b2a", `M${a} ${b}C${a - 8 * k} ${b - 12 * k} ${a - 24 * k} ${b - 14 * k} ${a - 36 * k} ${b - 4 * k}C${a - 26 * k} ${b - 4 * k} ${a - 22 * k} ${b + 2 * k} ${a - 20 * k} ${b + 8 * k}C${a - 14 * k} ${b + 2 * k} ${a - 8 * k} ${b + 4 * k} ${a} ${b + 12 * k}C${a + 8 * k} ${b + 4 * k} ${a + 14 * k} ${b + 2 * k} ${a + 20 * k} ${b + 8 * k}C${a + 22 * k} ${b + 2 * k} ${a + 26 * k} ${b - 4 * k} ${a + 36 * k} ${b - 4 * k}C${a + 24 * k} ${b - 14 * k} ${a + 8 * k} ${b - 12 * k} ${a} ${b}z`);
  return scene("evening", ground("#4a3180"), at(3, cut("#8a74c4", disc(304, 62, 46))), at(9, bat(292, 60, 1) + bat(84, 46, 0.8) + bat(128, 84, 0.5)), at(5, cut("#2c1c55", slab(-20, 186, 480, 60))), { z: 8, glow: 1.3, art: cut("#ffcf52", slab(140, 94, 120, 96, 20)) },
    at(14, `<mask id="p" maskUnits="userSpaceOnUse" x="0" y="0" width="400" height="225"><rect width="400" height="225" fill="#fff"/><path fill="#000" d="${eyes.join("")}"/><path fill="#000" d="${mouth}"/>${glue("#fff", ...teeth)}</mask><g mask="url(#p)">${lobes.map(([dx, rx, color]) => cut(color, disc(x + dx, y + 8, rx, 66 - Math.abs(dx) * 0.16))).join("")}</g>`), at(19, cut(C.green, "M190 76C192 58 186 46 176 38L192 34C204 44 210 60 212 76z")));
};

pictures["oil-lamps"] = () => {
  const lamp = (x, y, k) => [at(16, cut("#a5482b", `M${x - 58 * k} ${y}C${x - 40 * k} ${y + 8 * k} ${x + 30 * k} ${y + 8 * k} ${x + 62 * k} ${y - 10 * k}C${x + 54 * k} ${y + 30 * k} ${x + 28 * k} ${y + 42 * k} ${x} ${y + 42 * k}C${x - 30 * k} ${y + 42 * k} ${x - 52 * k} ${y + 28 * k} ${x - 58 * k} ${y}z`) + Array.from({ length: 6 }, (_, i) => cut(C.sun, disc(x - 36 * k + i * 15 * k, y + 19 * k, 3.4 * k))).join("")),
    { z: 12, glow: 1.0, art: cut("#ff9f35", `M${x + 42 * k} ${y - 4 * k}C${x + 14 * k} ${y - 26 * k} ${x + 36 * k} ${y - 52 * k} ${x + 44 * k} ${y - 82 * k}C${x + 56 * k} ${y - 54 * k} ${x + 74 * k} ${y - 26 * k} ${x + 42 * k} ${y - 4 * k}z`) }, { z: 15, glow: 1.4, art: cut("#fff0b8", `M${x + 43 * k} ${y - 5 * k}C${x + 28 * k} ${y - 20 * k} ${x + 38 * k} ${y - 36 * k} ${x + 44 * k} ${y - 54 * k}C${x + 52 * k} ${y - 36 * k} ${x + 60 * k} ${y - 20 * k} ${x + 43 * k} ${y - 5 * k}z`) }];
  const ringOf = (r, count, color, size) => Array.from({ length: count }, (_, i) => turn((i * 360) / count, 200, 210, cut(color, disc(200, 210 - r, size * 0.62, size)))).join("");
  const flowers = Array.from({ length: 19 }, (_, i) => { const a = -4 + i * 23, b = 6 + Math.abs(Math.sin((i / 6) * Math.PI)) * 20; return cut(i % 2 ? "#ffb52e" : "#f47a2a", disc(a, b, 11)) + cut(i % 2 ? "#ffd36b" : "#ff9f4a", disc(a, b, 5)); }).join("");
  return { ...scene("night", ground("#4d2475"), at(3, ringOf(142, 26, "#7a3a9a", 20) + ringOf(106, 20, "#c2488a", 18) + ringOf(74, 14, "#e88a3c", 16)), at(9, flowers), lamp(92, 154, 0.74), lamp(300, 154, 0.74), lamp(190, 164, 1.12)), lamps: [{ x: 238, y: 118, z: 70, color: "#ffb65c", power: 1.3, size: 50 }, { x: 124, y: 122, z: 50, color: "#ffb65c", power: 0.6, size: 40 }, { x: 332, y: 122, z: 50, color: "#ffb65c", power: 0.6, size: 40 }] };
};

pictures["pie-and-tag"] = () => {
  const x = 148, y = 118, edge = Array.from({ length: 26 }, (_, i) => { const a = (i / 26) * Math.PI * 2; return disc(x + Math.cos(a) * 88, y + Math.sin(a) * 88, 13); });
  const lattice = [-52, -26, 0, 26, 52].map((d) => strip(`M${x - 90} ${y + d}H${x + 90}`, 11, "#e6b06a", "butt")).join(""), second = [-52, -26, 0, 26, 52].map((d) => strip(`M${x + d} ${y - 90}V${y + 90}`, 11, "#f0c080", "butt")).join("");
  const t = (art) => turn(16, 304, 116, art);
  return scene("day", ground("#c9563b"), at(3, cut("#fdf3e2", disc(x, y, 112))), at(9, glue("#e0a35a", disc(x, y, 90), ...edge)), at(7, ""), at(12, turn(20, x, y, inside("pi", disc(x, y, 76), cut("#b84a1f", disc(x, y, 76)) + lattice))), at(15, turn(20, x, y, inside("pj", disc(x, y, 76), second))),
    at(24, t(cut(C.ink, "M254 64L304 30L354 64V196a10 10 0 0 1 -10 10H264a10 10 0 0 1 -10 -10z", disc(304, 58, 8)) + words("%", 304, 166, 78, C.sun))), at(20, strip("M318 60C330 20 372 10 420 24", 3.4, C.cream)));
};

/* ---------- Countries ---------- */

pictures["kites"] = () => {
  const kite = (x, y, r, deg, a, b, spot) => { const d = r * 0.86; return [at(14, turn(deg, x, y, cut(a, poly([x, y - r], [x + d, y], [x - d, y])) + cut(b, poly([x - d, y], [x + d, y], [x, y + r])) + cut(spot, disc(x, y, r * 0.24)) + cut(a, poly([x, y + r * 0.86], [x + r * 0.26, y + r * 1.3], [x - r * 0.26, y + r * 1.3])))), at(17, turn(deg, x, y, strip(`M${x} ${y - r}V${y + r}M${x - d} ${y}C${x - d * 0.4} ${y - r * 0.42} ${x + d * 0.4} ${y - r * 0.42} ${x + d} ${y}`, 1.8, "#7a4a2c")))]; };
  const roofs = "M-20 240V196H30V182C30 166 48 162 54 152C60 162 78 166 78 182V196H128V206H190V190H262V204H300V178C300 158 324 152 332 138C340 152 364 158 364 178V204H420V240z";
  return scene("day", ground("#8fcdf7"), at(3, cloud("long", 150, 130, "#c4e4fb", 0.5)), at(2, strip("M110 74C96 120 90 150 86 196M216 112C206 150 214 176 220 192M312 62C322 110 318 150 330 184M52 134C56 156 60 170 58 188", 1.4, C.white)), kite(110, 66, 44, 18, C.orange, C.green, C.white), kite(216, 112, 32, -14, C.coral, C.sun, C.violet), kite(314, 58, 40, 12, C.violet, C.rose, C.sun), kite(44, 112, 22, -20, C.sun, C.teal, C.coral), at(22, cut("#a8543a", roofs)), at(24, cut("#7d3b2a", slab(48, 184, 12, 14, 6) + slab(326, 182, 13, 22, 6) + slab(212, 200, 10, 14) + slab(232, 200, 10, 14))));
};

pictures["maple-leaf"] = () => {
  const half = [[0, -104], [11, -78], [26, -84], [22, -52], [29, -40], [49, -63], [55, -47], [84, -52], [77, -29], [93, -15], [57, 9], [60, 27], [27, 20], [0, 28]], t = (art) => move(200, 116, turn(13, 0, 0, art), 0.98), roll = dice(11);
  const snow = Array.from({ length: 34 }, () => cut(C.white, disc(roll() * 400, roll() * 190, 1.8 + roll() * 2.6))).join("");
  return scene("day", ground("#bcd7ef"), at(3, hills("#d4e5f5", [150, 134, 152, 138, 146])), at(7, hills("#e6f0fa", [186, 192, 180, 190, 184])), at(5, snow), at(17, t(strip("M0 20C2 50 -2 70 -8 92", 7, "#a52c22") + cut("#e0452f", poly(...half)))), at(19, t(cut("#c93526", poly(...half.map(([x, y]) => [-x, y]))))), at(22, t(strip("M0 26V-70M0 18L62 -34M0 18L-62 -34M0 22L42 16M0 22L-42 16", 2.6, "#a52c22"))), at(28, hills("#fbfdff", [216, 206, 214, 204, 214])));
};

pictures["desert-skyline"] = () => {
  const towers = [[52, 20, 128], [80, 26, 104], [116, 16, 84], [138, 30, 118], [246, 22, 110], [276, 30, 92], [314, 18, 122], [338, 26, 106]], spire = "M196 176V118H200V84H203V52L206 22L209 52V84H212V118H216V176z";
  return scene("evening", ground("#7b4a86"), at(2, cut("#965a90", disc(206, 128, 118))), at(6, cut("#ffd98f", "M318 24a26 26 0 1 0 27 32a21 21 0 0 1 -27 -32z")), at(7, cut("#4c2f6e", towers.map(([x, w, y]) => slab(x, y, w, 120, 2)).join("")) + cut("#4c2f6e", spire)), { z: 8, glow: 0.95, art: litWindows(towers, 21, 0.34) }, at(13, hills("#d9793f", [168, 158, 172, 150, 166])), at(20, hills("#f0a052", [196, 176, 186, 200, 178])), at(28, hills("#f7bd72", [204, 216, 196, 206, 220])));
};

pictures["red-rock"] = () => scene("evening", ground("#f29a6b"), at(2, cut("#f7b27a", disc(270, 92, 92))), at(5, cut("#ffd36b", disc(270, 92, 54))), at(11, cut("#b5402a", "M-6 184C10 142 40 116 92 108C150 98 226 98 280 108C318 114 342 142 356 184z")), at(13, cut("#9c3322", "M62 184C66 154 74 134 88 120C80 146 78 164 80 184zM132 184C132 152 136 128 146 112C144 138 146 164 150 184zM206 184C206 152 204 130 196 110C214 130 222 158 224 184zM280 184C278 160 270 138 258 118C282 136 296 160 300 184z")), at(17, hills("#d96a35", [182, 178, 184, 180, 182])), at(23, hills("#c4552b", [206, 200, 208, 202, 206])), at(25, [[40, 206], [92, 214], [170, 208], [250, 214], [322, 206], [372, 212]].map(([x, y]) => [-40, -20, 0, 20, 40].map((a) => turn(a, x, y, strip(`M${x} ${y}V${y - 15}`, 2.6, "#e3c26a"))).join("")).join("")));

pictures["supertrees"] = () => {
  const tree = (x, top, spread, color, z, base = 232) => [at(z, Array.from({ length: 9 }, (_, i) => { const k = (i - 4) / 4; return strip(`M${x + k * 6} ${base}C${x + k * 5} ${top + 70} ${x + k * 9} ${top + 34} ${x + k * spread} ${top}`, 3.4, "#7b4d9c"); }).join("")), { z: z + 3, glow: 0.95, art: Array.from({ length: 9 }, (_, i) => { const k = (i - 4) / 4; return cut(color, disc(x + k * spread, top - (1 - k * k) * 5, 4.6)); }).join("") + strip(`M${x - spread} ${top}C${x - spread * 0.5} ${top - 9} ${x + spread * 0.5} ${top - 9} ${x + spread} ${top}`, 2.6, color) }, { z: z + 1, glow: 0.75, art: cut(color, slab(x - 7, top + 62, 14, 3, 1.5) + slab(x - 6.5, top + 84, 13, 3, 1.5) + slab(x - 6.5, top + 106, 13, 3, 1.5)) }];
  return scene("night", ground("#1b2565"), at(2, cut("#273384", disc(200, 118, 116))), at(5, cut("#141b4c", slab(20, 150, 40, 90) + slab(66, 168, 30, 70) + slab(306, 158, 34, 80) + slab(346, 144, 40, 90))), tree(92, 88, 50, "#ff8bd0", 9), tree(312, 96, 48, "#7fe0c0", 9), tree(202, 52, 66, "#ffb0e0", 15), at(20, strip("M96 142C150 152 250 152 306 146", 4, "#cfd6f2")), at(24, hills("#1f6b58", [206, 198, 210, 200, 206])), at(29, hills("#174f45", [220, 214, 222, 212, 220])));
};

pictures["carp-streamers"] = () => {
  const carp = (x, y, k, color, dark, z) => { const body = `M0 0C40 -6 90 6 140 -4L176 -14C170 -2 170 6 178 18L140 24C96 34 40 30 0 28z`, scales = Array.from({ length: 12 }, (_, i) => strip(`M${46 + Math.floor(i / 3) * 24} ${-2 + (i % 3) * 11}a7 7 0 0 0 0 11`, 3, "#fff6e4")).join(""); return at(z, move(x, y, inside(`c${z}`, body, cut(color, slab(-10, -30, 200, 80)) + cut(dark, slab(-10, 14, 200, 40)) + scales + cut("#fff6e4", slab(-4, -10, 9, 50))) + cut("#fff6e4", disc(23, 11, 8)) + cut(C.ink, disc(23, 11, 4)), k)); };
  return scene("day", ground("#a5d5f7"), at(4, cut("#6f8fc9", "M150 200C196 150 226 116 252 92C262 86 278 86 288 92C314 116 346 152 400 200z")), at(6, cut(C.white, "M226 116L252 92C262 86 278 86 288 92L314 117L300 112L290 124L276 112L264 126L250 113L240 122z")), at(8, cloud("long", 206, 142, C.white, 0.42)), at(12, hills("#5fae7c", [196, 190, 198, 188, 196])), at(15, strip("M44 -10V240", 6, "#e6e9f2")), carp(48, 26, 1.12, "#27345f", "#1a2348", 20), carp(48, 82, 0.98, "#e5532f", "#bf3c20", 23), carp(48, 134, 0.8, "#2f8fae", "#226f8c", 26));
};

pictures["bridge-day"] = () => { // one day off taken in the middle makes four
  const arch = `<mask id="br" maskUnits="userSpaceOnUse" x="0" y="0" width="400" height="260"><rect width="400" height="260" fill="#000"/><path fill="#fff" d="${slab(-10, 132, 420, 120)}"/>${[84, 200, 316].map((x) => `<path fill="#000" d="M${x - 46} 260V204a46 46 0 0 1 92 0V260z"/>`).join("")}</mask>`;
  return scene("day", ground("#bfe0f7"), at(3, cloud("loaf", 20, 14, C.white, 0.42)), at(4, hills("#93c79a", [150, 134, 152, 136, 148])), at(7, hills("#4f8fd0", [206, 204, 207, 203, 206])), at(13, `${arch}<g mask="url(#br)">${cut("#c98f5c", slab(-10, 132, 420, 120))}${[146, 160, 174, 188, 202, 216].map((y, i) => strip(`M-10 ${y}H410`, 1.4, "#ad7443") + Array.from({ length: 14 }, (_, k) => strip(`M${(i % 2) * 15 + k * 30} ${y}v14`, 1.4, "#ad7443")).join("")).join("")}</g>`), at(18, cut("#dfab78", slab(-10, 126, 420, 12))),
    leaf(34, 40, 84, 88, 6, { title: "THU", z: 20, head: C.coral, size: 46 }), leaf(158, 28, 84, 98, 7, { title: "FRI", z: 24, head: C.navy, paper: "#ffe08a", size: 50 }), leaf(282, 40, 84, 88, 8, { title: "SAT", z: 20, head: C.coral, size: 46 }));
};

/* ---------- For articles without a picture of their own ---------- */

pictures["suitcase"] = () => { const t = (art) => turn(-6, 200, 124, art), body = slab(92, 62, 216, 142, 18); return scene("day", ground(C.sun), at(6, t(strip("M164 64V44a12 12 0 0 1 12 -12H224a12 12 0 0 1 12 12V64", 9, C.brown))), at(10, t(cut(C.coral, body))), at(13, t(inside("su", body, cut("#c9502f", slab(120, 40, 20, 200) + slab(260, 40, 20, 200)) + cut("#c9502f", slab(80, 126, 240, 5))))), at(17, t(cut(C.sand, slab(117, 116, 26, 18, 3) + slab(257, 116, 26, 18, 3)))),
  at(15, t(turn(12, 178, 96, cut(C.white, disc(178, 96, 21)) + cut(C.teal, disc(178, 96, 17)) + strip("M178 96V84M178 96L187 101", 3, C.white)) + turn(-9, 222, 166, cut(C.white, slab(196, 150, 52, 32, 4)) + cut(C.blue, slab(199, 153, 46, 26, 3)) + cut(C.sun, disc(222, 166, 8))) + cut(C.mint, "M166 176L178 152L190 176z")))); };

pictures["balloons"] = () => {
  const balloon = (x, y, r, color, z) => at(z, cut(color, `M${x} ${y + r * 1.16}C${x - r * 0.62} ${y + r * 0.92} ${x - r} ${y + r * 0.4} ${x - r} ${y - r * 0.06}C${x - r} ${y - r * 0.68} ${x - r * 0.56} ${y - r * 1.12} ${x} ${y - r * 1.12}C${x + r * 0.56} ${y - r * 1.12} ${x + r} ${y - r * 0.68} ${x + r} ${y - r * 0.06}C${x + r} ${y + r * 0.4} ${x + r * 0.62} ${y + r * 0.92} ${x} ${y + r * 1.16}zM${x} ${y + r * 1.12}L${x + r * 0.14} ${y + r * 1.32}H${x - r * 0.14}z`), strip(`M${x - r * 0.62} ${y - r * 0.2}C${x - r * 0.6} ${y - r * 0.56} ${x - r * 0.4} ${y - r * 0.78} ${x - r * 0.18} ${y - r * 0.84}`, r * 0.1, "#ffffff"));
  return scene("day", ground(C.sky), at(3, cloud("long", -40, 120, "#cfe6fd", 0.6) + cloud("heap", 270, 26, "#cfe6fd", 0.5)), at(5, strip("M136 128C150 170 184 190 200 240M202 104C206 160 200 190 200 240M270 136C254 176 214 192 200 240", 2, C.white)), balloon(132, 92, 40, C.sun, 12), balloon(272, 98, 42, C.violet, 14), balloon(202, 66, 46, C.coral, 20));
};
