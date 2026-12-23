// Checks the built site in _site: broken links, SEO basics and things that must never be published.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = "_site";
const walk = (dir) => readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const errors = [];
const titles = new Map();
// Copies of a tool for shared links. If they named a main address, Facebook and phones would pass that on, without the time and the city.
const COPIES = ["/meet/", "/midnight/"];
for (const copy of COPIES) if (!existsSync(join(ROOT, copy, "index.html"))) errors.push(`${copy} is missing, so links people have shared would stop working`);
const files = walk(ROOT);
const decode = (s) => s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'");

for (const file of files.filter((f) => f.endsWith(".html"))) {
  const page = `/${relative(ROOT, file)}`.replace(/index\.html$/, "");
  const html = readFileSync(file, "utf8");
  const bad = (m) => errors.push(`${page}: ${m}`);
  const title = decode((html.match(/<title>([^<]*)<\/title>/) || [])[1] || "");
  const desc = decode((html.match(/<meta name="description" content="([^"]*)"/) || [])[1] || "");
  if (!title) bad("no title");
  if (titles.has(title)) bad(`same title as ${titles.get(title)}`);
  titles.set(title, page);
  if (desc.length < 50) bad("description is missing or too short");
  const h1 = (html.match(/<h1[\s>]/g) || []).length;
  if (h1 !== 1) bad(`has ${h1} main headings (H1), should be 1`);
  if (!COPIES.includes(page)) { if (!/<link rel="canonical"/.test(html)) bad("no canonical link"); }
  else if (/rel="canonical"|property="og:url"|content="index/.test(html)) bad("is for shared links, so it must not name a main address or show up in search");
  if (/<img(?![^>]*\salt=)/.test(html)) bad("an image has no alt text");
  for (const [, block] of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try { JSON.parse(block); } catch { bad("search engine data (JSON-LD) is broken"); }
  }
  for (const [, raw] of html.matchAll(/(?:href|src)="(\/[^"#?]*)/g)) {
    if (raw.startsWith("//")) continue;
    const target = join(ROOT, decodeURI(raw));
    const ok = raw.endsWith("/") ? existsSync(join(target, "index.html")) : existsSync(target) && statSync(target).isFile();
    if (!ok) bad(`links to ${raw}, which does not exist`);
  }
}
// Spam bots collect addresses from pages, so none may appear anywhere in the built site.
for (const file of files.filter((f) => /\.(html|js|xml|txt|json|webmanifest)$/.test(f))) {
  const text = readFileSync(file, "utf8");
  if (/mailto:/i.test(text) || /[a-z0-9._%+-]+@digitalclockapp\.com/i.test(text.replace(/\}@digitalclockapp\.com/g, ""))) errors.push(`/${relative(ROOT, file)}: contains an email address`);
}
const site = JSON.parse(readFileSync("src/_data/site.json", "utf8"));
if (!site.contact.web3formsAccessKey) console.log("note    The contact form is off until contact.web3formsAccessKey is filled in (src/_data/site.json).");
else if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(site.contact.web3formsAccessKey)) errors.push("site.json: the Web3Forms access key does not look right. It should look like 1a2b3c4d-1234-1234-1234-1a2b3c4d5e6f.");

if (!existsSync(join(ROOT, `${site.indexNowKey}.txt`)) || readFileSync(join(ROOT, `${site.indexNowKey}.txt`), "utf8").trim() !== site.indexNowKey) errors.push("The IndexNow key file is missing, so search engines would ignore our messages.");

if (errors.length) {
  errors.forEach((e) => console.error(`ERROR   ${e}`));
  process.exit(1);
}
console.log(`Site check passed: ${titles.size} pages.`);
