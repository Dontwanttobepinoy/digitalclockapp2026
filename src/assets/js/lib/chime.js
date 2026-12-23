let ctx = null;
let loop = 0;

export function chime() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    ctx = ctx || new Ctx();
    if (ctx.state === "suspended") ctx.resume();
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = ctx.currentTime + i * 0.14;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.22, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.42);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.45);
    });
  } catch { /* sound is blocked or unavailable */ }
}

/** Repeats the chime until stopped, for at most maxMs. */
export function startRinging(maxMs) {
  stopRinging();
  const until = Date.now() + maxMs;
  chime();
  loop = setInterval(() => (Date.now() < until ? chime() : stopRinging()), 2000);
}
export function stopRinging() {
  clearInterval(loop);
  loop = 0;
}

/** Browsers only allow sound after a click, so get the audio ready on the first one. */
export function unlockAudioOnFirstClick() {
  const unlock = () => {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx && !ctx) ctx = new Ctx();
      if (ctx && ctx.state === "suspended") ctx.resume();
    } catch { /* not supported */ }
  };
  document.addEventListener("pointerdown", unlock, { once: true });
  document.addEventListener("keydown", unlock, { once: true });
}
