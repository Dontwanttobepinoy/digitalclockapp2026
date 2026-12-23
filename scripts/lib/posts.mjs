// Shared rules for blog posts. Used by the site build, the checker and the "New blog post" form.
import { readFileSync, readdirSync } from "node:fs";
import matter from "gray-matter";

const read = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), "utf8"));
export const site = read("../../src/_data/site.json");
export const categories = read("../../src/_data/categories.json");
export const places = read("../../src/_data/places.json");
export const POSTS_DIR = new URL("../../src/posts/", import.meta.url);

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
export function validatePost({ slug, data, body }) {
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
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) errors.push(`The file name "${slug}" can only use lowercase letters, numbers and dashes.`);
  const words = String(body || "").split(/\s+/).filter(Boolean).length;
  if (words === 0) errors.push("The article text is empty.");
  else if (words < 300) warnings.push(`The article is only ${words} words. Very short posts rarely rank; aim for 400 or more.`);
  if (/!\[\s*\]\(/.test(body || "")) warnings.push("An image has no description (alt text).");
  return { errors, warnings };
}

/** Links to articles that will not be online yet on the day this post goes live. They would stop that day's publish. A post that is already live may link to anything that is live today. */
export function earlyLinks(post, posts, today = todayStr()) {
  const date = toDateStr(post.data.date);
  const day = date > today ? date : today;
  const slugs = [...String(post.body || "").matchAll(/\]\(\/blog\/([a-z0-9-]+)\/?(?:#[^)]*)?\)/g)].map((m) => m[1]);
  return [...new Set(slugs)].flatMap((slug) => {
    const target = posts.find((p) => p.slug === slug);
    if (!target) return [`It links to /blog/${slug}/, which does not exist.`];
    if (target.data.draft) return [`It links to /blog/${slug}/, which is a draft.`];
    const live = toDateStr(target.data.date);
    return live > day ? [`It links to /blog/${slug}/, which only goes live on ${live}. Link to an earlier article instead.`] : [];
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
