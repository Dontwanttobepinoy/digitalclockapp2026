// Turns the "New blog post" form on GitHub into a file in src/posts/.
// Reads ISSUE_BODY and ISSUE_NUMBER. Writes "slug" and "message" to GITHUB_OUTPUT.
import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import matter from "gray-matter";
import { POSTS_DIR, slugify, matchCategory, toDateStr, todayStr, validatePost, site } from "./lib/posts.mjs";

const FIELDS = ["Article title", "Google description", "Topic", "Publish date", "Web address", "Article text"];

/** GitHub writes each box as "### Label" followed by the answer. The article is last, so its own headings are safe. */
export function parseIssue(body) {
  let rest = `\n${String(body).replace(/\r\n/g, "\n")}`;
  const out = {};
  FIELDS.forEach((label, i) => {
    const head = `\n### ${label}\n`;
    const at = rest.indexOf(head);
    if (at < 0) return;
    rest = rest.slice(at + head.length - 1);
    const next = i + 1 < FIELDS.length ? rest.indexOf(`\n### ${FIELDS[i + 1]}\n`) : -1;
    const value = (next < 0 ? rest : rest.slice(0, next)).trim();
    out[label] = value === "_No response_" ? "" : value;
  });
  return out;
}

export function buildPost(body, issue, today = todayStr()) {
  const f = parseIssue(body);
  let text = f["Article text"] || "";
  const fence = text.match(/^```(?:markdown|md)?\n([\s\S]*?)\n```$/); // pasted straight from an AI chat
  if (fence) text = fence[1].trim();
  text = text.replace(/^---\n[\s\S]*?\n---\n/, "").trim();
  text = text.replace(/^#\s+.*\n+/, ""); // the title is already on the page
  const title = (f["Article title"] || "").replace(/\s+/g, " ").trim();
  const rawDate = f["Publish date"] || "";
  const data = {
    title,
    description: (f["Google description"] || "").replace(/\s+/g, " ").trim(),
    date: rawDate ? toDateStr(rawDate) : today,
    category: matchCategory(f.Topic),
    issue
  };
  const slug = slugify(f["Web address"] || title);
  return { slug, data, body: text, ...validatePost({ slug, data, body: text }) };
}

/** JSON strings are valid YAML, so quotes and colons in a title can never break the file. */
export const toFile = ({ data, body }) => `---\n${Object.entries(data).filter(([, v]) => v !== undefined && v !== "").map(([k, v]) => `${k}: ${k === "date" || k === "issue" ? v : JSON.stringify(v)}`).join("\n")}\n---\n\n${body}\n`;

function output(name, value) {
  if (!process.env.GITHUB_OUTPUT) return console.log(`${name}: ${value}`);
  const mark = randomUUID();
  appendFileSync(process.env.GITHUB_OUTPUT, `${name}<<${mark}\n${value}\n${mark}\n`);
}

if (process.argv[1] && import.meta.url.endsWith("/issue-to-post.mjs") && process.argv[1].endsWith("issue-to-post.mjs")) {
  const issue = Number(process.env.ISSUE_NUMBER) || undefined;
  const post = buildPost(process.env.ISSUE_BODY || "", issue);
  const file = post.slug && new URL(`${post.slug}.md`, POSTS_DIR);
  if (file && existsSync(file) && !(issue && matter(readFileSync(file, "utf8")).data.issue === issue)) {
    post.errors.push(`An article already uses the address /blog/${post.slug}/. Change the title or fill in "Web address".`);
  }
  if (post.errors.length) {
    output("ok", "false");
    output("message", `This article was not published yet. Please fix the points below by editing this issue (the "..." menu, then Edit). It will try again by itself.\n\n${post.errors.map((e) => `- ${e}`).join("\n")}`);
  } else {
    writeFileSync(file, toFile(post));
    const due = post.data.date <= todayStr();
    const url = `${site.url}/blog/${post.slug}/`;
    output("ok", "true");
    output("slug", post.slug);
    output("message", `${due ? `Publishing now. It will be live in a few minutes at ${url}` : `Scheduled for ${post.data.date}. It will appear at ${url}`}\n\nTo change it later, edit this issue.${post.warnings.length ? `\n\nTips:\n${post.warnings.map((w) => `- ${w}`).join("\n")}` : ""}`);
  }
}
