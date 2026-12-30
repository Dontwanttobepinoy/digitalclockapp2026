// Makes the site's pictures from paper: the sky behind the headings, the thumbnails of the articles and the cities.
//   npm run pictures                   every picture that is missing
//   npm run pictures -- lanterns sky   these again ("sky", "pictures" and "places" are whole folders, "all" is everything)
import { fork } from "node:child_process";
import { existsSync, mkdirSync, statSync, writeFileSync } from "node:fs";
import { cpus } from "node:os";
import { fileURLToPath } from "node:url";
import { lightPaper } from "./paper.mjs";
import { skyFiles, skySheet, sunPicture, moonPicture } from "./sky.mjs";
import { pictures } from "./pictures.mjs";
import { hours, placeFile, placeNames, placePicture } from "./places.mjs";

const root = fileURLToPath(new URL("../../src/assets/", import.meta.url));
const jobs = {};
for (const name of skyFiles) jobs[`sky/clouds-${name}`] = () => skySheet(name);
for (const name of ["dawn", "day"]) jobs[`sky/sun-${name}`] = () => sunPicture(name);
for (let phase = 0; phase < 8; phase += 1) jobs[`sky/moon-${phase}`] = () => moonPicture(phase);
for (const [name, draw] of Object.entries(pictures)) jobs[`pictures/${name}`] = () => lightPaper({ w: 400, h: 225, scale: 2, rays: 12, ...draw() });
for (const name of placeNames) for (const hour of hours) jobs[`places/${placeFile(name, hour)}`] = () => lightPaper({ scale: 2, rays: 12, ...placePicture(name, hour) });

const file = (name) => `${root}${name}.webp`;
async function make(name) {
  const picture = await jobs[name]();
  const sky = name.startsWith("sky/");
  const data = await (sky ? picture : picture.flatten({ background: "#ffffff" })).webp({ quality: sky ? 72 : 76, alphaQuality: 90, effort: 6, smartSubsample: true }).toBuffer();
  writeFileSync(file(name), data);
}

if (process.argv[2] === "--part") {
  for (const name of process.argv.slice(3)) await make(name);
} else {
  const wanted = process.argv.slice(2);
  const names = Object.keys(jobs).filter((name) => wanted.length
    ? wanted.some((w) => w === "all" || name === w || name.startsWith(`${w}/`) || name.endsWith(`/${w}`))
    : !existsSync(file(name)));
  for (const dir of ["sky", "pictures", "places"]) mkdirSync(root + dir, { recursive: true });
  const parts = Math.min(names.length, Math.max(1, Math.min(4, cpus().length)));
  const done = await Promise.all(Array.from({ length: parts }, (_, i) => new Promise((resolve) => {
    fork(fileURLToPath(import.meta.url), ["--part", ...names.filter((_, n) => n % parts === i)]).on("exit", resolve);
  })));
  for (const name of names) if (existsSync(file(name))) console.log(`${name}.webp  ${(statSync(file(name)).size / 1024).toFixed(0)} KB`);
  if (done.some((code) => code !== 0)) { console.error("Some pictures could not be made."); process.exit(1); }
}
