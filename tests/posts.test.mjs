import test from "node:test";
import assert from "node:assert/strict";
import matter from "gray-matter";
import { earlyLinks, isPublished, slugify, todayStr, toDateStr } from "../scripts/lib/posts.mjs";
import { buildPost, toFile } from "../scripts/issue-to-post.mjs";

const form = (o = {}) => {
  const f = { "Article title": 'How to: "Bill" by the Hour', "Google description": "A clear guide to billing by the hour, with examples you can copy into your next invoice today.", Topic: "Freelancing", "Publish date": "2027-01-15", "Web address": "_No response_", "Article text": "# How to\n\nIntro.\n\n### Topic\n\nMore text.", ...o };
  return Object.entries(f).map(([k, v]) => `### ${k}\n\n${v}`).join("\n\n").replace(/\n/g, "\r\n");
};

test("posts wait for their date in Philippine time", () => {
  assert.equal(isPublished({ date: "2027-01-15" }, "2027-01-14"), false);
  assert.equal(isPublished({ date: new Date("2027-01-15") }, "2027-01-15"), true);
  assert.equal(isPublished({ date: "2020-01-01", draft: true }), false);
  assert.equal(todayStr(new Date("2027-01-14T16:07:00Z")), "2027-01-15");
  assert.equal(toDateStr("2027-02-30"), "");
});
test("form becomes a post file that reads back correctly", () => {
  const p = buildPost(form(), 7);
  assert.deepEqual(p.errors, []);
  assert.equal(p.slug, "how-to-bill-by-the-hour");
  const { data, content } = matter(toFile(p));
  assert.equal(data.title, 'How to: "Bill" by the Hour');
  assert.equal(toDateStr(data.date), "2027-01-15");
  assert.equal(data.issue, 7);
  assert.ok(content.trim().startsWith("Intro."), "the repeated title is removed");
  assert.match(content, /### Topic/, "headings inside the article survive");
});
test("empty date means today; mistakes give plain messages", () => {
  assert.equal(buildPost(form({ "Publish date": "_No response_" }), 1, "2027-02-02").data.date, "2027-02-02");
  assert.match(buildPost(form({ "Publish date": "Jan 15" }), 1).errors[0], /2027-01-15/);
  assert.match(buildPost(form({ "Article text": "_No response_" }), 1).errors.join(), /empty/);
});
test("AI chat code fences are removed and addresses are safe", () => {
  assert.equal(buildPost(form({ "Article text": "```markdown\n# T\n\nHello\n```" }), 1).body, "Hello");
  assert.equal(slugify("../../Évil & Co's Post!"), "evil-and-cos-post");
  assert.equal(buildPost(form({ "Web address": "../../x" }), 1).slug, "x");
});
test("a post may only link to articles that are already out on its day", () => {
  const post = (slug, date, body = "", extra = {}) => ({ slug, body, data: { date, ...extra } });
  const old = post("old", "2027-01-05");
  const later = post("later", "2027-02-02");
  const all = [old, later, post("hidden", "2027-01-01", "", { draft: true })];
  const links = (body, today = "2027-01-01") => earlyLinks(post("new", "2027-01-12", body), all, today);
  assert.deepEqual(links("See [this](/blog/old/) and [tool](/time-tracker/)."), []);
  assert.match(links("[x](/blog/later/)")[0], /2027-02-02/);
  assert.match(links("[x](/blog/nope/#part)")[0], /does not exist/);
  assert.match(links("[x](/blog/hidden/)")[0], /draft/);
  // Once the post is live, what counts is today, so an old post can be updated with links to newer ones.
  assert.match(links("[x](/blog/later/)", "2027-02-01")[0], /2027-02-02/);
  assert.deepEqual(links("[x](/blog/later/)", "2027-02-02"), []);
});
