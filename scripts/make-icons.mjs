// Makes every icon from src/assets/brand/logo.svg or logo.png. Run after changing the logo: npm run icons
// The logo itself is drawn by scripts/pictures/logo.mjs (npm run pictures -- brand).
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const dir = fileURLToPath(new URL("../src/assets/brand/", import.meta.url));
const logo = [`${dir}logo.svg`, `${dir}logo.png`].find(existsSync);
if (!logo) throw new Error("Put logo.svg or logo.png in src/assets/brand/ first.");
const BACKGROUND = "#9fcdfa"; // behind the logo on phone home screens

// Small sizes use a simpler drawing when there is one: favicon.svg in browser tabs, logo-small.png in the menu bar.
const pick = (name) => (existsSync(dir + name) ? dir + name : logo);
const small = pick("favicon.svg");

const png = (size, file = logo, palette = true) => sharp(file, { density: 600 }).resize(size, size, { fit: "contain", background: "#0000" }).png(palette ? { palette, quality: 95, effort: 10 } : { compressionLevel: 9 }).toBuffer();
const padded = async (size, share) => {
  const inner = await png(Math.round(size * share));
  return sharp({ create: { width: size, height: size, channels: 4, background: BACKGROUND } }).composite([{ input: inner }]).png({ palette: true, quality: 95, effort: 10 }).toBuffer();
};
/** A .ico file can simply wrap a PNG, but not one with a palette: some programs then show a square behind the clock. */
const ico = (data, size) => {
  const head = Buffer.alloc(22);
  head.writeUInt16LE(1, 2); head.writeUInt16LE(1, 4);
  head.writeUInt8(size, 6); head.writeUInt8(size, 7);
  head.writeUInt16LE(1, 10); head.writeUInt16LE(32, 12);
  head.writeUInt32LE(data.length, 14); head.writeUInt32LE(22, 18);
  return Buffer.concat([head, data]);
};

writeFileSync(`${dir}favicon.ico`, ico(await png(32, small, false), 32));
writeFileSync(`${dir}logo-bar.webp`, await sharp(await png(126, pick("logo-small.png"), false)).webp({ quality: 90, alphaQuality: 95, effort: 6 }).toBuffer());
writeFileSync(`${dir}icon-192.png`, await png(192));
writeFileSync(`${dir}icon-512.png`, await png(512));
writeFileSync(`${dir}apple-touch-icon.png`, await padded(180, 0.86));
writeFileSync(`${dir}icon-maskable.png`, await padded(512, 0.72));
console.log("Icons updated.");

// The 1200x630 share images carry the logo too. They need a browser to draw text, so they are skipped when Playwright is not installed.
try {
  const { createRequire } = await import("node:module");
  const { chromium } = createRequire(import.meta.url)("playwright");
  const data = (file, type) => `data:${type};base64,${readFileSync(file).toString("base64")}`;
  const font = data(fileURLToPath(new URL("../src/assets/fonts/archivo.woff2", import.meta.url)), "font/woff2");
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  for (const [template, target] of [["og-image", "brand/og-image"], ["og-new-year", "images/new-year-countdown"]]) {
    await page.setContent(readFileSync(new URL(`./${template}.html`, import.meta.url), "utf8")
      .replace("{{font}}", font).replaceAll("{{logo}}", data(logo, logo.endsWith("svg") ? "image/svg+xml" : "image/png")));
    await page.evaluate(() => document.fonts.ready);
    writeFileSync(`${dir}../${target}.png`, await sharp(await page.screenshot()).png({ palette: true, quality: 90 }).toBuffer());
  }
  await browser.close();
  console.log("Share images updated.");
} catch (err) {
  console.log(`Share images not updated (${String(err.message).split("\n")[0]}).`);
}
