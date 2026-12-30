// The three explainers on the home page, drawn on a 480 by 360 stage. Colors are fixed so they look the same in dark mode.
import { s, ease, line, mix, during, place, picture, pointer, clamp } from "./player.js";
import { hourKind } from "./time.js";

const INK = "#151b33", SOFT = "#5a6280", BLUE = "#3547c9", NAVY = "#1e2658", RED = "#c93315", GREEN = "#0d7350", SUN = "#ffc24b";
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
/* The paper sky: clouds along the edges, a sun or moon whose disc has radius r (the rest of its picture is its two rings). */
const clouds = (name) => picture(`/assets/sky/scene-${name}.webp`, -20, 0, 520, 360);
const orb = (name, r, x = 0, y = 0) => picture(`/assets/sky/${name}.webp`, x - r / 0.477, y - r / 0.477, (2 * r) / 0.477, (2 * r) / 0.477);
const stage = (label, ...children) => s("svg", { viewBox: "0 0 480 360", preserveAspectRatio: "xMidYMid slice", role: "img", "aria-label": label }, ...children);

/* ---------- 1. Whose 3 pm? ---------- */
export function zonesScene() {
  const night = s("g", {}, sky("sky-n", "#0c1233", "#2b3777"), stars(), orb("moon-14", 28, 410, 52), clouds("night"));
  const day = s("g", {}, sky("sky-d", "#9fcdfa", "#dff0ff"), orb("sun-day", 32, 406, 54), clouds("day"));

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

/* ---------- 2. How many hours? ---------- */
const WEEK = [["Mon", "9:10 am", "5:40 pm", "45 min", 465], ["Tue", "8:55 am", "6:05 pm", "30 min", 520], ["Wed", "9:00 am", "6:00 pm", "30 min", 510], ["Thu", "8:30 am", "6:05 pm", "45 min", 530], ["Fri", "9:00 am", "6:15 pm", "30 min", 525]];
const hoursText = (min) => `${Math.floor(Math.round(min) / 60)}h ${String(Math.round(min) % 60).padStart(2, "0")}m`;

export function hoursScene() {
  const noon = s("g", {}, sky("sky-h", "#9fcdfa", "#dff0ff"));
  const dusk = s("g", {}, sky("sky-k", "#2a2160", "#7d3f7c"), stars(), clouds("evening"));
  const sun = orb("sun-day", 34), drift = clouds("day");

  // By hand: a paper card and a sum that goes wrong
  const slip = s("g", {}, box(-104, -118, 212, 250, 10, "#0c1233", { opacity: 0.16 }), box(-106, -126, 212, 250, 10, "#fff"), s("circle", { cx: 0, cy: -106, r: 7, fill: "#aed5fb" }), text("Monday", -84, -62, 24, { "font-weight": 750 }),
    [["In", "9:10 am"], ["Out", "5:40 pm"], ["Lunch", "45 min"]].map(([k, v], i) => [text(k, -84, -14 + i * 46, 19, { fill: SOFT }), text(v, 84, -14 + i * 46, 21, { ...right, "font-weight": 600 }), box(-84, 2 + i * 46, 168, 1, 0, "#dde1ec")]));
  const strike = box(6, 24, 0, 4, 2, RED);
  const good = text("7.75", 6, 66, 27, { fill: GREEN, "font-weight": 750 });
  const note = s("g", {}, box(-84, -78, 172, 172, 4, "#0c1233", { opacity: 0.18 }), box(-86, -84, 172, 172, 4, "#ffe48a"), text("7h 45m", -66, -28, 27, { "font-weight": 700 }), text("so that is", -66, 4, 19), text("7.45 ?", 6, 35, 27, { "font-weight": 700 }), strike, good);
  const short = s("g", {}, box(-92, -22, 184, 44, 22, RED), text("18 minutes lost", 0, 7, 20, { ...middle, fill: "#fff", "font-weight": 700 }));

  // The calculator
  const TOP = 92, ROW = 38, COL = [82, 184, 286], WIDE = [94, 94, 78];
  const rows = WEEK.map(([day, ...cells], r) => {
    const y = TOP + r * ROW;
    const values = COL.map((x) => text("", x + 10, y + 21, 17, { "font-variant-numeric": "tabular-nums" }));
    const sum = text("", 448, y + 21, 18, { ...right, "font-weight": 700 });
    return { values, sum, cells, el: s("g", {}, text(day, 34, y + 21, 18, { "font-weight": 650 }), COL.map((x, i) => box(x, y, WIDE[i], 30, 7, "#fff", { stroke: "#b9c0d3", "stroke-width": 1.4 })), values, sum) };
  });
  const focus = box(0, TOP - 1, 10, 32, 8, "none", { stroke: BLUE, "stroke-width": 3 });
  const caret = box(0, TOP + 7, 2, 17, 0, BLUE);
  const totalText = text("", 446, 317, 27, { ...right, fill: "#fff", "font-weight": 750, "font-variant-numeric": "tabular-nums" });
  const total = s("g", {}, box(16, 286, 448, 42, 0, NAVY), box(16, 306, 448, 42, 20, NAVY), text("Total", 34, 317, 20, { fill: "#fff", "font-weight": 650 }), totalText);
  const sheet = s("g", {}, card(16, 44, 448, 304, 20), ["Time in", "Time out", "Break"].map((v, i) => text(v, COL[i] + 2, 76, 16, { fill: SOFT, "font-weight": 600 })), text("Hours", 448, 76, 16, { ...right, fill: SOFT, "font-weight": 600 }), rows.map((r) => r.el), total, focus, caret);

  // The week as columns, with the last hours in another color
  const BASE = 288, H = 18 / 60, bar = (i) => 44 + i * 76;
  const bars = WEEK.map(([day, , , , min], i) => ({ min, fill: box(bar(i), BASE, 52, 0, 7, BLUE), tag: text(hoursText(min), bar(i) + 26, BASE - min * H - 9, 16, { ...middle, "font-weight": 650 }), day: text(day, bar(i) + 26, BASE + 24, 18, { ...middle, fill: SOFT, "font-weight": 600 }) }));
  const EXTRA = 150, last = bars[4], cut = BASE - (last.min - EXTRA) * H;
  const extra = box(bar(4), cut, 52, 0, 7, SUN), mark = box(bar(4) - 8, cut - 1.5, 66, 3, 1.5, RED), markText = text("40 h", bar(4) + 63, cut + 6, 17, { fill: RED, "font-weight": 700 });
  const run = text("", 40, 96, 30, { "font-weight": 750, "font-variant-numeric": "tabular-nums" });
  const pill = s("g", {}, box(-93, -20, 186, 40, 20, SUN), text("2h 30m overtime", 0, 6, 18, { ...middle, "font-weight": 700 }));
  const chart = s("g", {}, card(16, 24, 448, 312, 20), text("This week", 40, 62, 20, { fill: SOFT, "font-weight": 650 }), run, box(34, BASE, 412, 1.5, 0, "#b9c0d3"), bars.map((b) => [b.fill, b.tag, b.day]), extra, mark, markText, pill);

  // The pay slip rolls out of a slot
  const teeth = `M0 0H260V236${Array.from({ length: 13 }, (_, i) => `l-10 ${i % 2 ? -9 : 9}l-10 ${i % 2 ? 9 : -9}`).join("")}Z`;
  const paid = [["Regular", "40 h \u00d7 $20", "$800.00"], ["Overtime", "2.5 h \u00d7 $30", "$75.00"]];
  const slipOut = s("g", {}, s("path", { d: teeth, fill: "#fff" }), text("Time card", 22, 52, 23, { "font-weight": 750 }), text("42h 30m", 238, 52, 19, { ...right, fill: SOFT, "font-weight": 600 }),
    paid.map(([k, how, v], i) => [text(k, 22, 90 + i * 50, 18, { "font-weight": 650 }), text(how, 22, 110 + i * 50, 16, { fill: SOFT }), text(v, 238, 98 + i * 50, 20, { ...right, "font-weight": 600 }), box(22, 120 + i * 50, 216, 1, 0, "#dde1ec")]),
    text("Total", 22, 208, 21, { "font-weight": 750 }), text("$875.00", 238, 210, 31, { ...right, "font-weight": 750 }));
  const slot = box(92, 38, 296, 22, 11, "#120d33");
  const printer = s("g", {}, s("defs", {}, s("clipPath", { id: "slot-clip" }, s("rect", { x: 0, y: 49, width: 480, height: 311 }))), slot, s("g", { "clip-path": "url(#slot-clip)" }, slipOut));
  const exact = s("g", {}, box(-112, -22, 224, 44, 22, GREEN), s("path", { d: "m-92 0 6 6 11-13", fill: "none", stroke: "#fff", "stroke-width": 3, "stroke-linecap": "round", "stroke-linejoin": "round" }), text("Right to the minute", 12, 6, 18, { ...middle, fill: "#fff", "font-weight": 650 }));

  // Monday is typed key by key, the other days follow
  const KEYS = [["910", 5, "9:10 am"], ["540", 5.9, "5:40 pm"], ["45", 6.8, "45 min"]];
  const done = (r) => (r ? 7.5 + r * 0.36 : 7.3);
  return {
    el: stage("Animation: a day from 9:10 to 5:40 minus lunch is added up by hand and written as 7.45 hours, which loses 18 minutes. In the calculator the times are typed in, the week comes to 42 hours 30 minutes, the time past 40 hours becomes overtime, and the pay is 875 dollars.", noon, sun, drift, dusk, slip, note, short, sheet, chart, printer, exact),
    duration: 18, starts: [0, 4.4, 9.7, 13.6], poster: 9.5,
    draw(t) {
      dusk.setAttribute("opacity", ease(t, 13.4, 1.4).toFixed(3));
      place(drift, { x: t - 9 }); // the clouds move on with the day
      place(sun, { x: mix(90, 420, t / 16), y: 74 - 40 * Math.sin((t / 16) * Math.PI) + 60 * ease(t, 12.6, 2) });

      const leave = ease(t, 4.1, 0.4);
      place(slip, { x: 146 - 40 * leave, y: mix(214, 184, ease(t, 0.2)), turn: -4 * ease(t, 0.2), show: ease(t, 0.2, 0.4) * (1 - leave) });
      place(note, { x: 350 + 40 * leave, y: mix(130, 162, ease(t, 1.2)), turn: 4 * ease(t, 1.2), show: ease(t, 1.2, 0.4) * (1 - leave) });
      strike.setAttribute("width", (58 * ease(t, 2.4, 0.3)).toFixed(1));
      good.setAttribute("opacity", ease(t, 2.7, 0.3).toFixed(3));
      place(short, { x: 360, y: 298, scale: mix(0.6, 1, ease(t, 3.1, 0.35)), show: ease(t, 3.1, 0.25) * (1 - leave) });

      const away = ease(t, 9.7, 0.5);
      place(sheet, { y: mix(60, 0, ease(t, 4.5, 0.6)) - 60 * away, show: ease(t, 4.5, 0.5) * (1 - away) });
      rows.forEach(({ values, sum, cells }, r) => {
        const at = done(r);
        values.forEach((v, i) => {
          if (r) return setText(v, t >= at + i * 0.07 ? cells[i] : "");
          const [keys, from, read] = KEYS[i];
          setText(v, t >= from + 0.7 ? read : keys.slice(0, Math.max(0, Math.floor((t - from) / 0.16) + 1)));
        });
        setText(sum, t >= at + 0.2 ? hoursText(cells[3]) : "");
      });
      const box3 = KEYS.reduce((n, k, i) => (t >= k[1] - 0.2 ? i : n), 0);
      const typing = t >= 4.8 && t < 7.4;
      focus.setAttribute("x", String(COL[box3] - 1));
      focus.setAttribute("width", String(WIDE[box3] + 2));
      const typed = rows[0].values[box3].textContent;
      caret.setAttribute("x", String(COL[box3] + 11 + typed.length * 9.6));
      focus.setAttribute("opacity", typing ? "1" : "0");
      caret.setAttribute("opacity", typing && typed.length < 4 && t % 0.8 < 0.55 ? "1" : "0");
      setText(totalText, hoursText(WEEK.reduce((n, d, r) => n + d[4] * ease(t, done(r) + 0.2, 0.3), 0)));

      const out = ease(t, 13.6, 0.5);
      place(chart, { y: mix(60, 0, ease(t, 9.9, 0.6)) - 60 * out, show: ease(t, 9.9, 0.5) * (1 - out) });
      let sum = 0;
      bars.forEach((b, i) => {
        const p = ease(t, 10.3 + i * 0.28, 0.45);
        const min = (i === 4 ? b.min - EXTRA : b.min) * p;
        sum += min;
        b.fill.setAttribute("y", (BASE - min * H).toFixed(2));
        b.fill.setAttribute("height", (min * H).toFixed(2));
        b.tag.setAttribute("opacity", ease(t, i === 4 ? 12.4 : 10.6 + i * 0.28, 0.3).toFixed(3));
      });
      const over = ease(t, 12.2, 0.5);
      extra.setAttribute("y", (cut - EXTRA * H * over).toFixed(2));
      extra.setAttribute("height", (EXTRA * H * over).toFixed(2));
      const line40 = ease(t, 11.8, 0.3).toFixed(3);
      mark.setAttribute("opacity", line40);
      markText.setAttribute("opacity", line40);
      setText(run, hoursText(sum + EXTRA * over));
      place(pill, { x: 356, y: 78, scale: mix(0.6, 1, ease(t, 12.5, 0.35)), show: ease(t, 12.5, 0.25) });

      place(printer, { y: mix(-40, 0, ease(t, 13.8, 0.4)), show: ease(t, 13.8, 0.3) });
      place(slipOut, { x: 110, y: mix(-200, 48, line(t, 14.2, 1.5)) });
      place(exact, { x: 240, y: 322, scale: mix(0.6, 1, ease(t, 15.9, 0.4)), show: ease(t, 15.9, 0.25) });
    }
  };
}

/* ---------- 3. Hours you can invoice ---------- */
export function trackerScene() {
  const dusk = s("g", {}, sky("sky-e", "#2a2160", "#7d3f7c"), stars().slice(0, 6), clouds("evening"));
  const dawn = s("g", {}, sky("sky-w", "#ffc39b", "#ffecd6"), orb("sun-dawn", 32, 74, 64), clouds("dawn"));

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
