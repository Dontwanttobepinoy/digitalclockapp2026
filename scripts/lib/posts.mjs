// Shared rules for blog posts. Used by the site build, the checker and the "New blog post" form.
import { readFileSync, readdirSync } from "node:fs";
import matter from "gray-matter";
import { readEvents, untilView } from "../../src/assets/js/lib/until.js";

const read = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), "utf8"));
export const site = read("../../src/_data/site.json");
export const categories = read("../../src/_data/categories.json");
export const places = read("../../src/_data/places.json");
export const POSTS_DIR = new URL("../../src/posts/", import.meta.url);
const pictureFiles = readdirSync(new URL("../../src/assets/pictures/", import.meta.url)).map((f) => f.replace(/\.webp$/, ""));

/** Thumbnails for articles that do not name one, by topic. They take turns. */
export const sparePictures = {
  "Timezones & DST": ["half-hour-clocks", "noon-midnight", "split-flap"],
  "Remote Work": ["overlap", "two-screens", "end-of-day"],
  "Productivity": ["time-box", "tape-measure", "interruptions"],
  "Freelancing": ["hourglass", "invoice-paid", "hourly-rate"],
  "Holidays": ["suitcase", "balloons"]
};

/** Today's date (YYYY-MM-DD) in the time zone the site publishes on. */
export function todayStr(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: site.publishTimeZone, year: "numeric", month: "2-digit", day: "2-digit"
  }).format(now);
}

/** Accepts a YAML date or a string and returns YYYY-MM-DD, or "" when it is not a real date. */
export function toDateStr(value) {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? "" : value.toISOString().slice(0, 10);
  const s = String(value ?? "").trim().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return "";
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s ? s : "";
}

export function isPublished(data, today = todayStr()) {
  if (data.draft) return false;
  const date = toDateStr(data.date);
  return Boolean(date) && date <= today;
}

export function slugify(text) {
  return String(text).normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/['’]/g, "").replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")
    .slice(0, 70).replace(/-+$/g, "");
}

export function matchCategory(value) {
  const v = String(value ?? "").trim().toLowerCase();
  return categories.find((c) => c.toLowerCase() === v) || "";
}

/** Returns { errors, warnings } in plain language. */
export function validatePost({ slug, data, body }, now = Date.now()) {
  const errors = [];
  const warnings = [];
  if (!data.title || !String(data.title).trim()) errors.push("The title is missing.");
  else if (String(data.title).length > 70) warnings.push(`The title is ${String(data.title).length} characters. Google usually cuts titles off after about 60.`);
  if (!data.description || !String(data.description).trim()) errors.push("The description is missing. It is the text people see under the link in Google.");
  else {
    const n = String(data.description).length;
    if (n > 165) warnings.push(`The description is ${n} characters. Keep it under 160.`);
    if (n < 70) warnings.push(`The description is only ${n} characters. Aim for 120 to 160.`);
  }
  if (!toDateStr(data.date)) errors.push('The date is missing or wrong. Write it like 2027-01-15.');
  if (data.updated && !toDateStr(data.updated)) errors.push('The "updated" date is wrong. Write it like 2027-01-15.');
  if (!matchCategory(data.category)) errors.push(`The category must be one of: ${categories.join(", ")}.`);
  if (data.convert !== undefined && data.convert !== "minutes" && !(Array.isArray(data.convert) && data.convert.length === 2 && data.convert.every((n) => Object.hasOwn(places, n)))) {
    errors.push(`"convert" must be "minutes" or two of these places: ${Object.keys(places).join(", ")}. Example: ["New York", "India"].`);
  }
  if (data.picture !== undefined && !pictureFiles.includes(data.picture)) errors.push(`There is no picture called "${data.picture}" in src/assets/pictures/.`);
  if (data.countdown !== undefined) {
    if (data.convert !== undefined) errors.push('"convert" and "countdown" both fill the box at the top. Use one of them.');
    try {
      const { left, when } = untilView(readEvents(data.countdown), now, site.publishTimeZone);
      const next = when.match(/\b20\d\d\b/)[0];
      const says = `${data.title} ${data.description}`.match(/\b20\d\d\b/)?.[0];
      if (left < 0) warnings.push('Every date in "countdown" has passed. Add the next ones, and check the year in the title.');
      else if (says && says < next) warnings.push(`The next date is in ${next}, but the title or description says ${says}. Update the article for ${next}.`);
    } catch (err) { errors.push(err.message); }
  }
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) errors.push(`The file name "${slug}" can only use lowercase letters, numbers and dashes.`);
  const words = String(body || "").split(/\s+/).filter(Boolean).length;
  if (words === 0) errors.push("The article text is empty.");
  else if (words < 300) warnings.push(`The article is only ${words} words. Very short posts rarely rank; aim for 400 or more.`);
  if (/!\[\s*\]\(/.test(body || "")) warnings.push("An image has no description (alt text).");
  return { errors, warnings };
}

/** The thumbnail of every article: the one it names, or the next spare one of its topic. Articles with two places in "convert" show those two cities instead. */
export function pictureNames(posts) {
  const names = new Map(), used = {};
  for (const { slug, data } of [...posts].sort((a, b) => toDateStr(a.data.date).localeCompare(toDateStr(b.data.date)) || a.slug.localeCompare(b.slug))) {
    if (Array.isArray(data.convert) && !data.picture) continue;
    const topic = matchCategory(data.category) || categories[0], spare = sparePictures[topic];
    names.set(slug, data.picture || spare[(used[topic] = (used[topic] ?? -1) + 1) % spare.length]);
  }
  return names;
}

/** Whether an article belongs beside a tool today. One about an event is there in the ten weeks before its next date, so the list never shows an event that is over. */
export function fitsNow({ countdown }, now = Date.now()) {
  if (!countdown) return true;
  const { left } = untilView(readEvents(countdown), now, site.publishTimeZone);
  return left >= 0 && left <= 70;
}

/** Links that would never work. A link to a later article is fine, see withoutWaitingLinks. */
export function deadLinks(post, posts) {
  const slugs = [...String(post.body || "").matchAll(/\]\(\/blog\/([a-z0-9-]+)\/?(?:#[^)]*)?\)/g)].map((m) => m[1]);
  return [...new Set(slugs)].flatMap((slug) => {
    const target = posts.find((p) => p.slug === slug);
    if (!target) return [`It links to /blog/${slug}/, which does not exist.`];
    return target.data.draft ? [`It links to /blog/${slug}/, which is a draft.`] : [];
  });
}

/** A link to an article that is not online yet becomes plain text. The site is built every night, so the link comes back the day that article goes live. */
export function withoutWaitingLinks(tokens, waiting) {
  let off = false;
  return tokens.filter(({ type, attrs }) => {
    if (type === "link_open") off = waiting.has(attrs.find(([name]) => name === "href")[1].match(/^\/blog\/([a-z0-9-]+)\/?(?:#|$)/)?.[1]);
    return !(off && type.startsWith("link_"));
  });
}

export function loadPosts() {
  return readdirSync(POSTS_DIR).filter((f) => f.endsWith(".md")).sort().map((file) => {
    const slug = file.replace(/\.md$/, "");
    try {
      const { data, content } = matter(readFileSync(new URL(file, POSTS_DIR), "utf8"));
      return { file, slug, data, body: content };
    } catch (err) {
      return { file, slug, data: {}, body: "", parseError: `The settings between the --- lines could not be read (${err.reason || err.message}). Put the title and description inside "double quotes".` };
    }
  });
}
