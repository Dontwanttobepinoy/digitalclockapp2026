// The two explainers on the home page, drawn on a 480 by 360 stage. Colors are fixed so they look the same in dark mode.
import { s, ease, line, mix, during, place, pointer, clamp } from "./player.js";
import { hourKind } from "./time.js";

const INK = "#151b33", SOFT = "#5a6280", BLUE = "#3547c9", NAVY = "#1e2658", RED = "#cf3517", GREEN = "#0d7350", SUN = "#ffc24b";
const TILE = { night: ["#262e64", "#cdd4fa"], dawn: ["#ffdcc7", "#7d3510"], day: ["#fff4cc", "#574300"], evening: ["#d8d1f4", "#40327f"] };

const text = (value, x, y, size, o = {}) => s("text", { x, y, "font-size": size, fill: INK, "font-weight": 500, ...o }, value);
const box = (x, y, width, height, rx, fill, o = {}) => s("rect", { x, y, width, height, rx, fill, ...o });
const card = (x, y, w, h, r) => [box(x, y + 6, w, h, r, "#0c1233", { opacity: 0.13 }), box(x, y, w, h, r, "#fff")];
const right = { "text-anchor": "end" }, middle = { "text-anchor": "middle" };
const setText = (el, value) => { if (el.textContent !== value) el.textContent = value; };

function sky(id, from, to) {
  return [
    s("defs", {}, s("linearGradient", { id, x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": from }), s("stop", { offset: 1, "stop-color": to }))),
    box(0, 0, 480, 360, 0, `url(#${id})`)
  ];
}
const stars = () => [[40, 40], [118, 22], [210, 44], [300, 26], [418, 38], [450, 96], [26, 250], [70, 318], [440, 300], [360, 330], [250, 336]].map(([x, y], i) => s("circle", { cx: x, cy: y, r: i % 3 ? 1.2 : 1.9, fill: "#fff", opacity: 0.8 }));
const stage = (label, ...children) => s("svg", { viewBox: "0 0 480 360", preserveAspectRatio: "xMidYMid slice", role: "img", "aria-label": label }, ...children);

/* ---------- 1. Whose 3 pm? ---------- */
export function zonesScene() {
  const night = s("g", {}, sky("sky-n", "#0c1233", "#2b3777"), stars());
  const day = s("g", {}, sky("sky-d", "#9fcdfa", "#dff0ff"), s("circle", { cx: 404, cy: 52, r: 30, fill: SUN }));

  const three = s("tspan", { "font-weight": 750 }, "3 pm");
  const ask = s("g", {}, s("circle", { cx: 42, cy: 118, r: 21, fill: SUN }), text("NY", 42, 124, 16, { ...middle, "font-weight": 700 }),
    text("Client in New York", 80, 80, 15, { fill: "#cfd6fb" }), box(76, 90, 292, 56, 18, "#fff"), text("Can we talk Friday at ", 94, 125, 19));
  ask.lastChild.append(three);
  const reply = s("g", {}, text("You, in Manila", 440, 178, 15, { ...right, fill: "#cfd6fb" }), box(112, 188, 328, 56, 18, BLUE), text("Sure. 3 pm your time, or mine?", 130, 223, 19, { fill: "#fff" }));

  // Three cities, twelve hours of a Friday in January. New York starts at 7 am.
  const X = 152, W = 25, TOP = 48, ROW = 82;
  const cities = [["New York", 7], ["Manila", 20], ["London", 12]].map(([name, first], r) => {
    const y = TOP + r * ROW;
    const reading = text("", 32, y + 54, 16, { fill: SOFT, "font-stretch": "85%" });
    const tick = s("g", {}, s("circle", { r: 9, fill: GREEN }), s("path", { d: "m-4 .5 2.8 2.8 5.2-6", fill: "none", stroke: "#fff", "stroke-width": 2.2, "stroke-linecap": "round", "stroke-linejoin": "round" }));
    const tiles = Array.from({ length: 12 }, (_, i) => {
      const hour = (first + i) % 24;
      const [bg, fg] = TILE[hourKind(hour)];
      return s("g", {}, box(X + i * W, y + 10, W - 1, 54, 4, bg), text(String(hour % 12 || 12), X + i * W + W / 2 - 0.5, y + 43, 16, { ...middle, fill: fg, "font-weight": 650, "font-stretch": "78%" }));
    });
    return { first, y, reading, tick, el: s("g", {}, text(name, 32, y + 31, 19, { "font-weight": 700 }), reading, tick, tiles) };
  });
  const dimL = box(X, TOP + 4, 0, ROW * 3 - 16, 0, "#fff", { opacity: 0.7 }), dimR = box(X, TOP + 4, 0, ROW * 3 - 16, 0, "#fff", { opacity: 0.7 });
  const frame = box(X, TOP + 4, W, ROW * 3 - 14, 8, "none", { "stroke-width": 3.5 });
  const grid = s("g", {}, card(16, 40, 448, 262, 20), cities.map((c) => c.el), dimL, dimR, frame);
  const copy = s("g", {}, box(-72, -21, 144, 42, 12, NAVY), text("Copy times", 0, 6, 17, { ...middle, fill: "#fff", "font-weight": 650 }));
  const mouse = pointer([[8.3, 400, 330], [9.1, X + W, 180], [9.4, X + W, 180], [10.6, X + W * 3, 186], [11.9, X + W * 3, 186], [13, 262, 330], [14, 262, 330]], [9.2, 13.1]);

  const send = s("g", {}, box(76, 48, 372, 166, 20, BLUE), text("Friday works. In each city:", 98, 82, 19, { fill: "#fff", "font-weight": 700 }),
    [["New York", "8:00 to 10:00 am"], ["Manila", "9:00 to 11:00 pm"], ["London", "1:00 to 3:00 pm"]].map(([c, v], i) => [text(c, 98, 118 + i * 34, 19, { fill: "#dfe4ff" }), text(v, 426, 118 + i * 34, 19, { ...right, fill: "#fff", "font-weight": 650 })]));
  const thanks = s("g", {}, s("circle", { cx: 42, cy: 268, r: 21, fill: SUN }), text("NY", 42, 274, 16, { ...middle, "font-weight": 700 }), box(76, 240, 236, 56, 18, "#fff"), text("Perfect, 8 am for me.", 94, 275, 19));

  const label = (first, from, to) => {
    const h = (c) => (first + c) % 24;
    const half = (hr) => (hr >= 12 ? "pm" : "am");
    const n = (hr) => hr % 12 || 12;
    if (to === undefined) return `${n(h(from))}:00 ${half(h(from))}`;
    return `${n(h(from))} to ${n(h(to))} ${half(h(to))}`;
  };

  return {
    el: stage("Animation: a client in New York asks to talk at 3 pm. The converter shows that is 4 am in Manila, so a morning slot that suits New York, Manila and London is picked and sent.", night, day, ask, reply, grid, copy, send, thanks, mouse.el),
    duration: 18, starts: [0, 4.2, 8.2, 12.4], poster: 11.6,
    draw(t) {
      day.setAttribute("opacity", ease(t, 8.6, 1.2).toFixed(3));
      place(ask, { y: mix(18, 0, ease(t, 0.2)) - 40 * ease(t, 4), show: during(t, 0.2, 4) });
      place(reply, { y: mix(18, 0, ease(t, 1.5)) - 40 * ease(t, 4), show: during(t, 1.5, 4) });
      three.setAttribute("fill", t > 2.4 ? RED : INK);

      const out = ease(t, 13.4);
      place(grid, { y: mix(40, 0, ease(t, 4.3, 0.7)) - 60 * out, show: ease(t, 4.3, 0.5) * (1 - out) });
      cities.forEach((c, r) => place(c.el, { x: mix(50, 0, ease(t, 4.6 + r * 0.3, 0.7)), show: ease(t, 4.6 + r * 0.3, 0.5) }));

      // First the 3 pm column, then the dragged slot.
      const dragging = t >= 9.2;
      const span = dragging ? Math.max(1, Math.round(1 + line(t, 9.4, 1.2))) : 1;
      const from = dragging ? 1 : 8;
      const shown = dragging ? 1 : ease(t, 6, 0.4) * (1 - ease(t, 8.6, 0.4));
      frame.setAttribute("x", String(X + from * W - 1));
      frame.setAttribute("width", String(span * W + 1));
      frame.setAttribute("stroke", dragging ? BLUE : RED);
      frame.setAttribute("opacity", shown.toFixed(3));
      dimL.setAttribute("width", String(from * W));
      dimR.setAttribute("x", String(X + (from + span) * W));
      dimR.setAttribute("width", String((12 - from - span) * W));
      dimL.setAttribute("opacity", (0.68 * shown).toFixed(3));
      dimR.setAttribute("opacity", (0.68 * shown).toFixed(3));
      cities.forEach((c, r) => {
        setText(c.reading, dragging ? label(c.first, 1, 1 + span) : t >= 6 && t < 8.8 ? label(c.first, 8) : "Friday");
        c.reading.setAttribute("fill", !dragging && r === 1 && t >= 6 && t < 8.8 ? RED : SOFT);
        place(c.tick, { x: 132, y: c.y + 25, scale: ease(t, 10.9 + r * 0.15, 0.3), show: t > 10.9 ? 1 : 0 });
      });
      place(copy, { x: 240, y: mix(350, 330, ease(t, 12.2, 0.4)) - 60 * out, scale: t > 13.1 && t < 13.3 ? 0.95 : 1, show: ease(t, 12.2, 0.4) * (1 - out) });
      mouse.draw(t, during(t, 8.4, 13.5, 0.3));
      place(send, { y: mix(30, 0, ease(t, 13.8)), show: ease(t, 13.8) });
      place(thanks, { y: mix(24, 0, ease(t, 15.4)), show: ease(t, 15.4) });
    }
  };
}

/* ---------- 2. Hours you can invoice ---------- */
export function trackerScene() {
  const dusk = s("g", {}, sky("sky-e", "#2a2160", "#7d3f7c"), stars().slice(0, 6));
  const dawn = s("g", {}, sky("sky-w", "#ffc39b", "#ffecd6"));

  const note = (day, words, tint) => s("g", {}, box(-66, -50, 132, 104, 4, "#0c1233", { opacity: 0.18 }), box(-68, -56, 136, 108, 4, tint), text(day, -52, -22, 20, { "font-weight": 750 }), text(words, -52, 14, 20));
  const notes = [[note("Mon", "3 hours?", "#ffe48a"), 104, 104, -7], [note("Tue", "from 9-ish", "#ffd0b5"), 246, 88, 4], [note("Wed", "forgot...", "#cfe6ff"), 384, 112, -3]];
  const guess = s("g", {}, card(110, 206, 260, 104, 16), text("Invoice", 132, 242, 19, { "font-weight": 700 }), text("Total", 132, 284, 19, { fill: SOFT }), text("$ ???", 348, 286, 26, { ...right, fill: RED, "font-weight": 750 }));

  const digits = text("0:00:00", 240, 192, 70, { ...middle, "font-weight": 650, "font-variant-numeric": "tabular-nums", "letter-spacing": -2 });
  const status = text("", 394, 86, 16, { ...right, "font-weight": 650 });
  const mainBtn = box(84, 226, 182, 52, 13, NAVY), mainText = text("Time in", 175, 258, 19, { ...middle, fill: "#fff", "font-weight": 650 });
  const breakText = text("Start break", 336, 258, 17, { ...middle, "font-weight": 600 });
  const breakBtn = s("g", {}, box(276, 226, 120, 52, 13, "#fff", { stroke: "#b9c0d3", "stroke-width": 1.5 }), breakText);
  const edge = box(60, 46, 360, 256, 22, "none", { stroke: RED, "stroke-width": 3.5 });
  const punch = s("g", {}, card(60, 46, 360, 256, 22), edge, text("Acme website", 84, 86, 20, { "font-weight": 700 }), text("$20.00 an hour", 84, 111, 17, { fill: SOFT }), status, digits, mainBtn, mainText, breakBtn);

  const row = (y, day, what, hours, sum) => s("g", {}, text(day, 62, y, 18, { fill: SOFT }), text(what, 112, y, 18, { "font-weight": 600 }), text(hours, 334, y, 18, right), text(sum, 418, y, 18, right), box(60, y + 13, 360, 1, 0, "#dde1ec"));
  const glow = box(50, 156, 380, 40, 9, "#ffe9b8");
  const fresh = row(182, "Wed", "Contact form", "2h 30m", "$50.00");
  const hours = text("", 316, 230, 20, { ...right, "font-weight": 750 }), sum = text("", 418, 230, 20, { ...right, "font-weight": 750 });
  const csv = s("g", {}, box(60, 256, 132, 44, 12, "#fff", { stroke: "#b9c0d3", "stroke-width": 1.5 }), text("Export CSV", 126, 284, 17, { ...middle, "font-weight": 600 }));
  const pdf = s("g", {}, box(202, 256, 126, 44, 12, NAVY), text("Save PDF", 265, 284, 17, { ...middle, fill: "#fff", "font-weight": 650 }));
  const buttons = s("g", {}, csv, pdf);
  const sheet = s("g", {}, card(38, 36, 404, 284, 22), text("This week", 62, 74, 21, { "font-weight": 700 }), row(110, "Mon", "Homepage", "3h 00m", "$60.00"), row(146, "Tue", "Menu fixes", "2h 30m", "$50.00"), glow, fresh, text("Total", 62, 230, 20, { "font-weight": 750 }), hours, sum, buttons);

  const paper = s("g", {}, box(122, 34, 236, 300, 6, "#0c1233", { opacity: 0.2 }), box(120, 26, 240, 300, 6, "#fff", { stroke: "#dde1ec" }), text("Timesheet", 142, 64, 23, { "font-weight": 750 }), text("Acme website", 142, 88, 16, { fill: SOFT }),
    [["Mon", "$60.00"], ["Tue", "$50.00"], ["Wed", "$50.00"]].map(([d, v], i) => [text(d, 142, 126 + i * 32, 17, { fill: SOFT }), text(v, 338, 126 + i * 32, 17, right), box(142, 137 + i * 32, 196, 1, 0, "#dde1ec")]),
    text("8 hours", 142, 242, 18, { "font-weight": 650 }), text("$160.00", 338, 244, 25, { ...right, "font-weight": 750 }));
  const ready = s("g", {}, box(-88, -22, 176, 44, 22, GREEN), s("path", { d: "m-68 0 6 6 11-13", fill: "none", stroke: "#fff", "stroke-width": 3, "stroke-linecap": "round", "stroke-linejoin": "round" }), text("Ready to send", 14, 6, 17, { ...middle, fill: "#fff", "font-weight": 650 }));
  const mouse = pointer([[4.8, 420, 330], [5.6, 178, 256], [6.6, 178, 256], [7.4, 338, 258], [8.6, 338, 258], [9.6, 178, 256], [10.2, 178, 256], [12.9, 420, 330], [14, 268, 282], [15, 268, 282]], [5.7, 7.5, 8.5, 9.8, 14.1]);

  const worked = (t) => 90 * line(t, 5.7, 1.8) + 60 * line(t, 8.5, 1.2); // minutes
  return {
    el: stage("Animation: guessed hours on sticky notes become a tracked session with time in, a break and time out. The session joins the week's timesheet, which is saved as a PDF for 160 dollars.", dusk, dawn, notes.map((n) => n[0]), guess, punch, sheet, paper, ready, mouse.el),
    duration: 18, starts: [0, 4.4, 9.9, 13], poster: 12.95,
    draw(t) {
      dawn.setAttribute("opacity", ease(t, 4.2, 1).toFixed(3));
      notes.forEach(([el, x, y, turn], i) => {
        const p = ease(t, 0.2 + i * 0.6, 0.5), gone = ease(t, 4 + i * 0.08, 0.4);
        place(el, { x, y: mix(y - 50, y, p) + 60 * gone, turn: turn * p, show: p * (1 - gone) });
      });
      place(guess, { y: mix(30, 0, ease(t, 2.2)) + 40 * ease(t, 4), show: during(t, 2.2, 4) });

      const on = t >= 5.7 && t < 9.8, resting = t >= 7.5 && t < 8.5;
      const seconds = Math.floor(worked(t) * 60);
      setText(digits, `${Math.floor(seconds / 3600)}:${String(Math.floor(seconds / 60) % 60).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`);
      digits.setAttribute("fill", resting ? "#8c94ae" : INK);
      setText(status, on ? (resting ? "On a break" : "Timed in") : "");
      status.setAttribute("fill", resting ? SOFT : RED);
      edge.setAttribute("opacity", on ? "1" : "0");
      edge.setAttribute("stroke", resting ? "#b9c0d3" : RED);
      mainBtn.setAttribute("fill", on ? RED : NAVY);
      setText(mainText, on ? "Time out" : "Time in");
      setText(breakText, resting ? "End break" : "Start break");
      breakBtn.setAttribute("opacity", ease(t, 5.7, 0.3).toFixed(3));
      const leave = ease(t, 10, 0.5);
      place(punch, { y: mix(40, 0, ease(t, 4.5, 0.6)) - 50 * leave, show: ease(t, 4.5, 0.5) * (1 - leave) });

      place(sheet, { y: mix(50, 0, ease(t, 10.3, 0.6)), show: ease(t, 10.3, 0.5) * (1 - 0.8 * ease(t, 14.4, 0.5)) });
      place(fresh, { x: mix(40, 0, ease(t, 11, 0.5)), show: ease(t, 11, 0.4) });
      glow.setAttribute("opacity", (ease(t, 11, 0.3) * (1 - line(t, 11.8, 1.2))).toFixed(3));
      const p = ease(t, 11.4, 1);
      const minutes = Math.round(mix(330, 480, p));
      setText(hours, `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, "0")}m`);
      setText(sum, `$${mix(110, 160, p).toFixed(2)}`);
      buttons.setAttribute("opacity", ease(t, 12.6, 0.4).toFixed(3));
      place(paper, { y: mix(330, 0, ease(t, 14.4, 0.8)), show: t > 14.4 ? 1 : 0 });
      place(ready, { x: 240, y: 300, scale: mix(0.6, 1, ease(t, 15.5, 0.4)), show: ease(t, 15.5, 0.25) });
      mouse.draw(t, clamp(during(t, 4.9, 10.2, 0.3) + during(t, 13, 14.5, 0.3)));
    }
  };
}
