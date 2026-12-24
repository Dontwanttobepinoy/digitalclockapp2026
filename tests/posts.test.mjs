import test from "node:test";
import assert from "node:assert/strict";
import matter from "gray-matter";
import { deadLinks, fitsNow, isPublished, slugify, todayStr, toDateStr, validatePost, withoutWaitingLinks } from "../scripts/lib/posts.mjs";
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
test("links to missing articles and drafts are caught, links to later ones are fine", () => {
  const post = (slug, date, body = "", extra = {}) => ({ slug, body, data: { date, ...extra } });
  const all = [post("later", "2027-02-02"), post("hidden", "2027-01-01", "", { draft: true })];
  const links = (body) => deadLinks(post("new", "2027-01-12", body), all);
  assert.deepEqual(links("See [this](/blog/later/) and [tool](/time-tracker/)."), []);
  assert.match(links("[x](/blog/nope/#part)")[0], /does not exist/);
  assert.match(links("[x](/blog/hidden/)")[0], /draft/);
});
test("a link to an article that is not online yet is plain text", () => {
  const line = (href) => [{ type: "text", content: "See " }, { type: "link_open", attrs: [["href", href]] }, { type: "text", content: "Easter" }, { type: "link_close" }, { type: "text", content: "." }];
  const left = (href) => withoutWaitingLinks(line(href), new Set(["when-is-easter"])).map((t) => t.content || t.type).join("|");
  for (const href of ["/blog/when-is-easter/", "/blog/when-is-easter", "/blog/when-is-easter/#dates"]) assert.equal(left(href), "See |Easter|.");
  for (const href of ["/blog/when-is-easter-monday/", "/time-tracker/", "https://example.com/blog/when-is-easter/"]) assert.equal(left(href), "See |link_open|Easter|link_close|.");
});
test("an event article is beside a tool only in the ten weeks before its next date", () => {
  const countdown = { "2027-03-28": "Easter Sunday", "2028-04-16": "Easter Sunday" };
  const on = (day) => fitsNow({ countdown }, Date.parse(`${day}T04:00:00Z`));
  assert.deepEqual(["2027-01-16", "2027-01-17", "2027-03-28", "2027-03-29", "2028-02-06"].map(on), [false, true, true, false, true]);
  assert.equal(fitsNow({ countdown: { "2027-08-02": "the eclipse" } }, Date.parse("2027-08-03T04:00:00Z")), false);
  assert.equal(fitsNow({}), true);
});
test("the countdown in a post's settings is checked", () => {
  const check = (data) => validatePost({ slug: "x", body: "word ".repeat(400), data: { title: "T", description: "d".repeat(130), date: "2027-01-05", category: "Holidays", ...data } });
  assert.deepEqual(check({ countdown: { "2099-12-25": "Christmas Day" } }), { errors: [], warnings: [] });
  assert.match(check({ countdown: { "25 December": "Christmas Day" } }).errors[0], /cannot be read/);
  assert.match(check({ countdown: { "2099-12-25": "Christmas Day" }, convert: "minutes" }).errors[0], /Use one of them/);
  assert.match(check({ countdown: { "2020-12-25": "Christmas Day" } }).warnings[0], /has passed/);
});
test("an event article asks for an update once its year is over", () => {
  const post = { slug: "when-is-easter", body: "word ".repeat(400), data: { title: "When Is Easter 2027?", description: "d".repeat(130), date: "2027-01-23", category: "Holidays", countdown: { "2027-03-28": "Easter Sunday", "2028-04-16": "Easter Sunday" } } };
  assert.deepEqual(validatePost(post, Date.parse("2027-03-28T04:00:00Z")).warnings, []);
  assert.deepEqual(validatePost(post, Date.parse("2027-03-29T04:00:00Z")).warnings, ["The next date is in 2028, but the title or description says 2027. Update the article for 2028."]);
});
