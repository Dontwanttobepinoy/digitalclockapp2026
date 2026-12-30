// Small animation player for the explainers on the home page.
// A scene is a function that draws any moment, so play, pause, chapters and the slider all share one path.
const NS = "http://www.w3.org/2000/svg";

/** Makes an SVG element. Text goes in as text, never as HTML. */
export function s(tag, attrs = {}, ...children) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  el.append(...children.flat(Infinity));
  return el;
}
/** A picture inside a scene. It loads when the visitor comes near the player, not with the page. */
export const picture = (src, x, y, width, height) => s("image", { "data-src": src, x, y, width, height });
export const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
/** 0 before `from`, 1 after `from + length`, slowing down at the end. */
export const ease = (t, from, length = 0.5) => 1 - (1 - clamp((t - from) / length)) ** 3;
export const line = (t, from, length) => clamp((t - from) / length);
export const mix = (a, b, p) => a + (b - a) * p;
/** Shown between `from` and `to`, with a short fade at each end. */
export const during = (t, from, to, fade = 0.35) => Math.min(ease(t, from, fade), 1 - ease(t, to, fade));

export function place(el, { x = 0, y = 0, scale = 1, turn = 0, show = 1 }) {
  el.setAttribute("transform", `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${turn}) scale(${scale.toFixed(3)})`);
  el.setAttribute("opacity", show.toFixed(3));
}

/** A pointer that glides between [time, x, y] stops and shows a ring at each click time. */
export function pointer(stops, clicks) {
  const ring = s("circle", { r: 14, fill: "none", stroke: "#3547c9", "stroke-width": 3 });
  const arrow = s("path", { d: "M0 0v21l5.6-5 3.6 8.4 4-1.7-3.6-8.2 7.6-.6z", fill: "#151b33", stroke: "#fff", "stroke-width": 1.8, "stroke-linejoin": "round" });
  const el = s("g", {}, ring, arrow);
  return {
    el,
    draw(t, show) {
      let i = stops.findIndex((p) => p[0] > t);
      if (i < 0) i = stops.length;
      const a = stops[Math.max(0, i - 1)], b = stops[Math.min(stops.length - 1, i)];
      const p = a === b ? 0 : clamp((t - a[0]) / (b[0] - a[0]));
      const q = p * p * (3 - 2 * p);
      place(el, { x: mix(a[1], b[1], q), y: mix(a[2], b[2], q), show });
      const last = clicks.filter((c) => t >= c).pop();
      const k = last === undefined ? 1 : clamp((t - last) / 0.45);
      ring.setAttribute("r", String(4 + 18 * k));
      ring.setAttribute("opacity", String(1 - k));
      arrow.setAttribute("transform", `scale(${k < 0.3 ? 0.86 : 1})`);
    }
  };
}

const clock = (sec) => `0:${String(Math.round(sec)).padStart(2, "0")}`;
let stopCurrent = null; // pauses the player that is running, so two never move at once

export function createPlayer(root, scene, onPlay) {
  const button = root.querySelector(".player-play");
  const slider = root.querySelector(".player-seek");
  const time = root.querySelector(".player-time");
  const chapters = [...root.querySelectorAll(".chapter")];
  const { el, draw, duration, starts, poster } = scene;
  root.querySelector(".player-stage").append(el);
  slider.max = String(duration);
  let t = 0, playing = false, last = 0, touched = false, frame = 0;

  function paint() {
    draw(t);
    slider.value = String(t);
    slider.style.setProperty("--done", `${(t / duration) * 100}%`);
    slider.setAttribute("aria-valuetext", `${clock(t)} of ${clock(duration)}`);
    time.textContent = `${clock(t)} / ${clock(duration)}`;
    chapters.forEach((c, i) => {
      const from = starts[i], to = starts[i + 1] ?? duration;
      const active = t >= from && (t < to || i === chapters.length - 1);
      c.classList.toggle("is-active", active);
      c.style.setProperty("--done", String(clamp((t - from) / (to - from))));
    });
  }
  function paintButton() {
    const state = playing ? "pause" : t >= duration ? "replay" : "play";
    button.dataset.state = state;
    button.setAttribute("aria-label", { pause: "Pause", replay: "Play again", play: "Play" }[state]);
  }
  function tick(now) {
    if (!playing) return;
    t = Math.min(duration, t + Math.min(0.1, (now - last) / 1000));
    last = now;
    paint();
    if (t >= duration) return pause();
    frame = requestAnimationFrame(tick);
  }
  function play() {
    if (stopCurrent !== pause) stopCurrent?.();
    stopCurrent = pause;
    if (t >= duration) t = 0;
    playing = true;
    last = performance.now();
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(tick);
    paintButton();
  }
  function pause() {
    if (stopCurrent === pause) stopCurrent = null;
    playing = false;
    cancelAnimationFrame(frame);
    paintButton();
  }
  const userPlay = () => { touched = true; play(); onPlay(); };
  button.addEventListener("click", () => { touched = true; if (playing) pause(); else userPlay(); });
  root.querySelector(".player-stage").addEventListener("click", () => button.click());
  slider.addEventListener("input", () => { touched = true; pause(); t = Number(slider.value); paint(); paintButton(); });
  chapters.forEach((c, i) => c.addEventListener("click", () => { t = starts[i]; userPlay(); }));

  // Until it plays, show a telling moment instead of an empty stage.
  t = poster;
  paint();
  paintButton();

  const stage = root.querySelector(".player-stage");
  new IntersectionObserver((entries, watcher) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    watcher.disconnect();
    for (const image of el.querySelectorAll("[data-src]")) image.setAttribute("href", image.dataset.src);
  }, { rootMargin: "500px" }).observe(stage);

  // Plays once when most of it is in view, unless the visitor prefers less motion or has used the controls.
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  let started = false, resume = false;
  new IntersectionObserver((entries) => {
    const seen = entries.at(-1).intersectionRatio;
    if (seen >= 0.6) {
      if (!started && !touched) { started = true; t = 0; play(); } else if (resume) play();
      resume = false;
    } else if (playing && seen < 0.2) { resume = true; pause(); }
  }, { threshold: [0, 0.2, 0.6] }).observe(stage);
}
