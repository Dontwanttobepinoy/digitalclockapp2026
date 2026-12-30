import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, statSync, readdirSync } from "node:fs";
import { categories, loadPosts, pictureNames, places, validatePost } from "../scripts/lib/posts.mjs";

const file = (name) => `src/assets/${name}.webp`;

test("every article has a thumbnail: its own picture, a spare one, or two cities", () => {
  const posts = loadPosts(), names = pictureNames(posts);
  for (const { slug, data } of posts) {
    if (names.has(slug)) assert.ok(existsSync(file(`pictures/${names.get(slug)}`)), slug);
    else assert.equal(data.convert.length, 2, slug);
  }
});
test("an article without a picture gets a spare one for its topic, and they take turns", () => {
  for (const category of categories) {
    const names = [...pictureNames([..."abcdefgh"].map((slug) => ({ slug, data: { category } }))).values()];
    names.forEach((name, i) => { assert.ok(existsSync(file(`pictures/${name}`)), name); assert.notEqual(name, names[i - 1], category); });
  }
});
test("a picture that does not exist is an error", () => {
  const post = { title: "A title", description: "A description", date: "2027-01-15", category: categories[0] };
  const wrong = (data) => validatePost({ slug: "a-title", data, body: "Text" }).errors.filter((e) => e.includes("picture"));
  assert.equal(wrong({ ...post, picture: "no-such-picture" }).length, 1);
  assert.equal(wrong({ ...post, picture: "hourglass" }).length, 0);
});
test("every place has its landmark at dawn, by day, in the evening and at night", () => {
  for (const name of Object.keys(places)) for (const hour of ["dawn", "day", "evening", "night"]) assert.ok(existsSync(file(`places/${name.toLowerCase().replaceAll(" ", "-")}-${hour}`)), `${name} ${hour}`);
});
test("pictures stay light", () => {
  for (const folder of ["pictures", "places"]) for (const name of readdirSync(`src/assets/${folder}`)) assert.ok(statSync(`src/assets/${folder}/${name}`).size < 40_000, name);
});
