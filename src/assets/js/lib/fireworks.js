// Fireworks for the New Year countdown. Nothing moves for visitors who ask their device for less motion.
const COLORS = ["#ffd98a", "#ff9d7a", "#ff7a9c", "#8fd0ff", "#b9a8ff", "#ffffff"];

export function fireworks(canvas, ms) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const ctx = canvas.getContext("2d");
  const end = performance.now() + ms;
  let last = performance.now(), next = 0, sparks = [], w = 0, h = 0;
  canvas.hidden = false;

  const fit = () => {
    if (canvas.clientWidth === w && canvas.clientHeight === h) return;
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = w * scale;
    canvas.height = h * scale;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
  };
  const burst = () => {
    const x = w * (0.1 + Math.random() * 0.8), y = h * (0.12 + Math.random() * 0.45);
    const reach = Math.min(w, h) * (0.5 + Math.random() * 0.5);
    const color = COLORS[Math.floor(Math.random() * COLORS.length)];
    for (let i = 0; i < 64; i += 1) {
      const angle = Math.random() * Math.PI * 2, speed = reach * (0.35 + Math.random() * 0.65);
      sparks.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, age: 0, life: 1 + Math.random() * 0.9, color });
    }
  };
  requestAnimationFrame(function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    fit();
    if (now < end && now >= next) { burst(); next = now + 300 + Math.random() * 450; }
    ctx.clearRect(0, 0, w, h);
    for (const s of sparks) {
      s.age += dt;
      s.vx *= 1 - 1.6 * dt;
      s.vy = s.vy * (1 - 1.6 * dt) + 70 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      ctx.globalAlpha = Math.max(0, 1 - s.age / s.life);
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 2.2, 0, 7);
      ctx.fill();
    }
    sparks = sparks.filter((s) => s.age < s.life);
    if (now < end || sparks.length) requestAnimationFrame(frame);
    else canvas.hidden = true;
  });
}
