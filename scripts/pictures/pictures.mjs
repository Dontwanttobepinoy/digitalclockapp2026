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
  clock(56, 112, 64, 12, 0), clock(200, 112, 64, 5, 30, { extra: cut(C.sun, wedge(200, 112, 55, 0, 6)) }), clock(344, 112, 64, 5, 45, { extra: cut(C.sun, wedge(344, 112, 55, 0, 9)) }));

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
  return scene("night", ground("#18215a"), at(4, `<circle cx="236" cy="82" r="66" fill="#232d6e"/>`), { z: 9, glow: 1.0, art: cut("#ffcb55", disc(236, 82, 52)) + `<circle cx="236" cy="82" r="43" fill="none" stroke="#e39b22" stroke-width="3"/>` + words("+10%", 236, 95, 36, "#8a5a0c") },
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
  const half = (id, x) => `<clipPath id="${id}"><rect x="${x}" y="0" width="200" height="225"/></clipPath>`, stars = [[238, 66], [262, 92], [246, 130], [226, 160], [270, 118]];
  return scene("day", ground(C.sky), at(4, cut(C.navy, slab(200, -20, 240, 280))), { z: 8, art: half("a", 0) + half("b", 200) + `<g clip-path="url(#a)">${cut("#fff6dc", disc(200, 112, 88))}</g><g clip-path="url(#b)">${cut("#2b3777", disc(200, 112, 88))}${stars.map(([x, y]) => cut("#e8ecff", disc(x, y, 1.8))).join("")}</g>` },
    at(16, cut(C.white, disc(200, 112, 98), disc(200, 112, 86))), at(12, cut(C.sun, disc(158, 118, 20)) + Array.from({ length: 10 }, (_, i) => turn(i * 36, 158, 118, strip("M158 91V85", 4, C.sun))).join("") + cut("#fdf3d8", "M244 98a22 22 0 1 0 19 32a18 18 0 0 1 -19 -32z")),
    at(18, strip("M200 124V56", 7, C.coral)), at(21, words("12", 200, 47, 30, C.navy) + cut(C.coral, disc(200, 112, 8))));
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
    at(24, turn(6, 320, 118, cut(C.ink, slab(278, 34, 84, 162, 13)))), at(27, turn(6, 320, 118, cut(C.white, slab(284, 42, 72, 146, 7)) + cut(C.coral, "M284 66V49a7 7 0 0 1 7 -7H349a7 7 0 0 1 7 7V66z") + words("10:00", 320, 120, 26, C.navy) + lines(298, 138, [44, 30], 11, C.grey, 4))));

pictures["envelope"] = () => {
  const t = (art) => turn(-4, 200, 112, art), teeth = [];
  for (let i = 0; i < 9; i += 1) teeth.push(disc(268 + i * 9.5, 46, 2.9), disc(268 + i * 9.5, 128, 2.9));
  for (let i = 1; i < 9; i += 1) teeth.push(disc(266, 46 + i * 9.1, 2.9), disc(346, 46 + i * 9.1, 2.9));
  const waves = Array.from({ length: 5 }, (_, i) => strip(`M150 ${56 + i * 12}q12 -8 24 0t24 0t24 0t24 0t24 0`, 2.6, "#8d96b5")).join("");
  return scene("day", ground("#e27a5c"), at(6, t(cut(C.white, slab(34, 26, 332, 176, 6)))), at(7, t(waves + `<circle cx="160" cy="80" r="30" fill="none" stroke="#8d96b5" stroke-width="2.6"/>` + words("3 pm", 62, 160, 26, C.navy, "start") + words("Manila time", 62, 184, 18, "#616986", "start"))),
    at(10, t(cut(C.sky, slab(266, 46, 80, 82)) + glue("#ffffff", ...teeth))), clock(306, 80, 29, 3, 0, { z: 13 }));
};
