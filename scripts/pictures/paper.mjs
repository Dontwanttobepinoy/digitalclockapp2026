// Lights a stack of paper sheets the way the sun or a lamp would, with real soft shadows.
// A sheet is flat artwork (SVG markup, see kit.mjs) at a height above the table. No photos, no generated images.
import sharp from "sharp";

const LINEAR = Float32Array.from({ length: 256 }, (_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
const toSrgb = (x) => Math.round(255 * (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055));
const shoulder = (x) => (x < 0.82 ? x : 0.82 + 0.18 * (1 - Math.exp((0.82 - x) / 0.18))); // bright parts roll off instead of clipping
const faint = (a) => Math.min(1, Math.max(0, (a - 0.045) / 0.955)); // the last breath of a shadow only costs file size
const hex = (color) => [1, 3, 5].map((i) => LINEAR[parseInt(color.slice(i, i + 2), 16)]);

/** The light at the four parts of the day. `from`: how far a shadow falls per pixel of height, seen from the sheet towards the light. */
export const LIGHTS = {
  dawn: { sun: [0.62, 0.46, 0.3], sky: [0.44, 0.4, 0.44], from: [-1.2, -0.6], soft: 0.4 },
  day: { sun: [0.5, 0.48, 0.44], sky: [0.5, 0.52, 0.56], from: [-0.55, -0.85], soft: 0.36 },
  evening: { sun: [0.52, 0.3, 0.24], sky: [0.34, 0.29, 0.46], from: [1.25, -0.55], soft: 0.42 },
  night: { sun: [0.22, 0.27, 0.42], sky: [0.16, 0.19, 0.33], from: [0.6, -0.9], soft: 0.4 }
};

/** Repeatable random numbers, so a picture comes out the same every time. */
export function dice(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

async function raster(art, W, H, w, h) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${w} ${h}">${art}</svg>`;
  const { data, info } = await sharp(Buffer.from(svg), { limitInputPixels: false, unlimited: true }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  if (info.width !== W || info.height !== H) throw new Error(`Sheet is ${info.width} by ${info.height}, not ${W} by ${H}`);
  return data;
}

/** Smooths the light inside each sheet, never across its edge. */
function smooth(light, top, W, H, reach) {
  const C = light.length / (W * H), line = new Float32Array(Math.max(W, H) * C + C);
  const run = (first, step, count) => {
    let a = 0;
    while (a < count) {
      const id = top[first + a * step];
      let b = a + 1;
      while (b < count && top[first + b * step] === id) b += 1;
      for (let c = 0; c < C; c += 1) {
        let sum = 0;
        for (let k = a; k < b; k += 1) { sum += light[(first + k * step) * C + c]; line[k + 1 - a] = sum; }
        line[0] = 0;
        for (let k = a; k < b; k += 1) { const lo = Math.max(a, k - reach), hi = Math.min(b, k + reach + 1); light[(first + k * step) * C + c] = (line[hi - a] - line[lo - a]) / (hi - lo); }
      }
      a = b;
    }
  };
  for (let pass = 0; pass < 2; pass += 1) { for (let y = 0; y < H; y += 1) run(y * W, 1, W); for (let x = 0; x < W; x += 1) run(x, W, H); }
}

/**
 * sheets: [{ art, z, lift, liftBy, glow, sheer, veil }], in any order. z is the height in pixels.
 *   lift: artwork in greys, white is `liftBy` pixels higher (a curled corner)
 *   glow: the sheet shines by itself (a window at night) and lights what is around it
 *   sheer: how much of the glow behind it shows through
 *   veil: 0 to 1, see-through like tracing paper
 * lamps: [{ x, y, z, color, power, size }], a desk lamp or a candle.
 * Where no sheet covers the frame the picture is see-through and carries only the shadow, in the colour `shade`.
 */
export async function lightPaper({ w, h, light = "day", sheets, lamps = [], scale = 1, detail = 2, rays = 12, shade = "#000000" }) {
  const S = scale * detail, ow = Math.round(w * scale), oh = Math.round(h * scale), W = ow * detail, H = oh * detail, N = W * H;
  const L = typeof light === "string" ? LIGHTS[light] : light;
  const list = await Promise.all([...sheets].sort((a, b) => a.z - b.z).map(async (sheet) => ({
    ...sheet, h: sheet.z * S, rgba: await raster(sheet.art, W, H, w, h),
    bump: sheet.lift ? await raster(sheet.lift, W, H, w, h) : null, high: (sheet.liftBy || 0) * S
  })));
  const K = list.length;
  const solid = list.map(({ rgba }) => { const a = new Uint8Array(N); for (let i = 0; i < N; i += 1) a[i] = rgba[i * 4 + 3] > 127 ? 1 : 0; return a; });
  const heightOf = (k, i) => list[k].h + (list[k].bump ? (list[k].bump[i * 4] / 255) * list[k].high : 0);
  const top = new Int8Array(N).fill(-1);
  for (let k = 0; k < K; k += 1) { const a = solid[k]; for (let i = 0; i < N; i += 1) if (a[i]) top[i] = k; }

  // Which parts of the frame have anything above them within reach, in tiles, so open areas cost nothing.
  const T = 24, tw = Math.ceil(W / T), th = Math.ceil(H / T), STEEP = 3.4;
  const tiles = solid.map((a) => { const t = new Uint8Array(tw * th); for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) if (a[y * W + x]) t[((y / T) | 0) * tw + ((x / T) | 0)] = 1; return t; });
  const crowded = Array.from({ length: K + 1 }, (_, id) => {
    const out = new Uint8Array(tw * th), z0 = id ? list[id - 1].h : 0;
    for (let k = id; k < K; k += 1) {
      const reach = Math.ceil(((list[k].h + list[k].high - z0) * STEEP) / T) + 1;
      for (let y = 0; y < th; y += 1) for (let x = 0; x < tw; x += 1) if (tiles[k][y * tw + x])
        for (let j = Math.max(0, y - reach); j <= Math.min(th - 1, y + reach); j += 1) out.fill(1, j * tw + Math.max(0, x - reach), j * tw + Math.min(tw - 1, x + reach) + 1);
    }
    return out;
  });

  // Two fixed sets of directions: across the disc of the sun, and over the whole sky.
  const MANY = 1021, sunX = new Float32Array(MANY), sunY = new Float32Array(MANY), skyX = new Float32Array(MANY), skyY = new Float32Array(MANY), skyW = new Float32Array(MANY);
  let total = 0;
  for (let i = 0; i < MANY; i += 1) {
    const r = Math.sqrt((i + 0.5) / MANY), t = i * 2.399963;
    sunX[i] = L.from[0] + Math.cos(t) * r * L.soft; sunY[i] = L.from[1] + Math.sin(t) * r * L.soft;
    const u = ((i * 0.754877666) % 1) * 0.92, q = Math.sqrt(u), z = Math.sqrt(1 - u), p = ((i * 0.569840291) % 1) * Math.PI * 2;
    skyX[i] = (Math.cos(p) * q) / z; skyY[i] = (Math.sin(p) * q) / z;
    skyW[i] = 1 - 0.35 * Math.sin(p) * q; total += skyW[i]; // a little brighter from above
  }
  for (let i = 0; i < MANY; i += 1) skyW[i] *= MANY / total;

  const flat = [0, 1, 2].map((c) => L.sun[c] + L.sky[c]);
  const roll = dice(11), C = 7; // sun, sky red green blue, lamps red green blue
  const got = new Float32Array(N * C);
  const glowing = list.some((s) => s.glow);
  const bulbs = lamps.map((lamp) => ({ ...lamp, rgb: hex(lamp.color), x: lamp.x * S, y: lamp.y * S, z: lamp.z * S, size: (lamp.size || 10) * S }));
  for (let y = 0, i = 0; y < H; y += 1) for (let x = 0; x < W; x += 1, i += 1) {
    const id = top[i], o = i * C;
    if (id >= 0 && list[id].glow) continue;
    const z0 = id < 0 ? 0 : heightOf(id, i);
    if (!crowded[id + 1][((y / T) | 0) * tw + ((x / T) | 0)]) { got[o] = 1; got[o + 1] = L.sky[0]; got[o + 2] = L.sky[1]; got[o + 3] = L.sky[2]; } else {
      const start = (roll() * MANY) | 0;
      let lit = 0, sr = 0, sg = 0, sb = 0;
      for (let n = 0; n < rays; n += 1) {
        const m = (start + n * 397) % MANY, f = (start + n * 631) % MANY;
        let open = 1, hit = -1, at = 0;
        for (let k = id + 1; k < K; k += 1) {
          const dz = list[k].h - z0, qx = (x + dz * sunX[m]) | 0, qy = (y + dz * sunY[m]) | 0;
          if (solid[k][(qy < 0 ? 0 : qy >= H ? H - 1 : qy) * W + (qx < 0 ? 0 : qx >= W ? W - 1 : qx)]) { open = 0; break; }
        }
        lit += open;
        for (let k = id + 1; k < K; k += 1) {
          const dz = list[k].h - z0, qx = (x + dz * skyX[f]) | 0, qy = (y + dz * skyY[f]) | 0;
          at = (qy < 0 ? 0 : qy >= H ? H - 1 : qy) * W + (qx < 0 ? 0 : qx >= W ? W - 1 : qx);
          if (solid[k][at]) { hit = k; break; }
        }
        if (hit < 0) { sr += L.sky[0] * skyW[f]; sg += L.sky[1] * skyW[f]; sb += L.sky[2] * skyW[f]; } else {
          const c = list[hit].rgba, j = at * 4, back = list[hit].glow;
          if (back) { sr += LINEAR[c[j]] * back; sg += LINEAR[c[j + 1]] * back; sb += LINEAR[c[j + 2]] * back; } else { sr += LINEAR[c[j]] * 0.27 * flat[0]; sg += LINEAR[c[j + 1]] * 0.27 * flat[1]; sb += LINEAR[c[j + 2]] * 0.27 * flat[2]; }
        }
      }
      got[o] = lit / rays; got[o + 1] = sr / rays; got[o + 2] = sg / rays; got[o + 3] = sb / rays;
    }
    for (const lamp of bulbs) {
      const lz = lamp.z - z0;
      if (lz <= 0) continue;
      let seen = 0;
      const tries = Math.max(4, rays >> 1);
      for (let n = 0; n < tries; n += 1) {
        const t = roll() * Math.PI * 2, q = Math.sqrt(roll()) * lamp.size, dx = lamp.x + Math.cos(t) * q - x, dy = lamp.y + Math.sin(t) * q - y;
        let open = 1;
        for (let k = id + 1; k < K; k += 1) {
          const dz = list[k].h - z0;
          if (dz >= lz || list[k].glow) continue;
          const qx = (x + (dx * dz) / lz) | 0, qy = (y + (dy * dz) / lz) | 0;
          if (solid[k][(qy < 0 ? 0 : qy >= H ? H - 1 : qy) * W + (qx < 0 ? 0 : qx >= W ? W - 1 : qx)]) { open = 0; break; }
        }
        if (open) { const d2 = (dx * dx + dy * dy) / (lz * lz) + 1; seen += 1 / (d2 * Math.sqrt(d2)); }
      }
      const e = (seen / tries) * lamp.power;
      got[o + 4] += lamp.rgb[0] * e; got[o + 5] += lamp.rgb[1] * e; got[o + 6] += lamp.rgb[2] * e;
    }
    if (glowing && id >= 0 && list[id].sheer) for (let k = 0; k < id; k += 1) if (list[k].glow) {
      const reach = (z0 - list[k].h) * 1.8 + 2 * S, tries = 10, c = list[k].rgba;
      for (let n = 0; n < tries; n += 1) {
        const t = roll() * Math.PI * 2, q = Math.sqrt(roll()) * reach, qx = (x + Math.cos(t) * q) | 0, qy = (y + Math.sin(t) * q) | 0;
        const at = (qy < 0 ? 0 : qy >= H ? H - 1 : qy) * W + (qx < 0 ? 0 : qx >= W ? W - 1 : qx);
        if (solid[k][at]) { const m = (list[id].sheer * list[k].glow) / tries; got[o + 4] += LINEAR[c[at * 4]] * m; got[o + 5] += LINEAR[c[at * 4 + 1]] * m; got[o + 6] += LINEAR[c[at * 4 + 2]] * m; }
      }
    }
  }
  smooth(got, top, W, H, Math.max(2, Math.round(S * 1.5)));

  const acc = new Float32Array(ow * oh * 4), dark = hex(shade), edge = Math.max(1, Math.round(S * 0.55));
  for (let y = 0, i = 0; y < H; y += 1) for (let x = 0; x < W; x += 1, i += 1) {
    const id = top[i], o = (((y / detail) | 0) * ow + ((x / detail) | 0)) * 4, g = i * C;
    if (id < 0) {
      const a = faint(1 - (L.sun[0] * got[g] + got[g + 1] + L.sun[1] * got[g] + got[g + 2] + L.sun[2] * got[g] + got[g + 3]) / (flat[0] + flat[1] + flat[2]));
      acc[o] += dark[0] * a; acc[o + 1] += dark[1] * a; acc[o + 2] += dark[2] * a; acc[o + 3] += a;
      continue;
    }
    const sheet = list[id], c = sheet.rgba, r = LINEAR[c[i * 4]], gr = LINEAR[c[i * 4 + 1]], b = LINEAR[c[i * 4 + 2]];
    if (sheet.glow) { const m = Math.min(1.15, sheet.glow); acc[o] += shoulder(r * m); acc[o + 1] += shoulder(gr * m); acc[o + 2] += shoulder(b * m); acc[o + 3] += 1; continue; }
    // The cut edge catches the light on one side and loses it on the other. A lifted corner turns towards it or away.
    const a = solid[id], xl = x < edge ? 0 : x - edge, xr = x + edge >= W ? W - 1 : x + edge, yu = y < edge ? 0 : y - edge, yd = y + edge >= H ? H - 1 : y + edge;
    let tx = (a[y * W + xl] - a[y * W + xr]) * 0.26, ty = (a[yu * W + x] - a[yd * W + x]) * 0.26;
    if (sheet.bump) {
      const s = Math.round(S * 2), x0 = x < s ? 0 : x - s, x1 = x + s >= W ? W - 1 : x + s, y0 = y < s ? 0 : y - s, y1 = y + s >= H ? H - 1 : y + s;
      tx += (heightOf(id, y * W + x0) - heightOf(id, y * W + x1)) / (x1 - x0); ty += (heightOf(id, y0 * W + x) - heightOf(id, y1 * W + x)) / (y1 - y0);
    }
    const sun = got[g] * Math.max(0, 1 + tx * L.from[0] + ty * L.from[1]);
    const er = L.sun[0] * sun + got[g + 1] + got[g + 4], eg = L.sun[1] * sun + got[g + 2] + got[g + 5], eb = L.sun[2] * sun + got[g + 3] + got[g + 6];
    const veil = sheet.veil ?? 1;
    if (veil === 1) { acc[o] += shoulder(r * er); acc[o + 1] += shoulder(gr * eg); acc[o + 2] += shoulder(b * eb); acc[o + 3] += 1; } else {
      const f = (1 - veil) * faint(1 - (er + eg + eb) / (flat[0] + flat[1] + flat[2]));
      acc[o] += shoulder(r * er) * veil + dark[0] * f; acc[o + 1] += shoulder(gr * eg) * veil + dark[1] * f; acc[o + 2] += shoulder(b * eb) * veil + dark[2] * f; acc[o + 3] += veil + f;
    }
  }
  const out = Buffer.alloc(ow * oh * 4), area = detail * detail;
  for (let o = 0; o < acc.length; o += 4) {
    const a = acc[o + 3];
    if (a <= 0) { out[o] = toSrgb(dark[0]); out[o + 1] = toSrgb(dark[1]); out[o + 2] = toSrgb(dark[2]); continue; }
    out[o] = toSrgb(Math.min(1, acc[o] / a)); out[o + 1] = toSrgb(Math.min(1, acc[o + 1] / a)); out[o + 2] = toSrgb(Math.min(1, acc[o + 2] / a));
    out[o + 3] = Math.round((255 * a) / area);
  }
  return sharp(out, { raw: { width: ow, height: oh, channels: 4 } });
}
