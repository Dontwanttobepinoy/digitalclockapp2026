import test from "node:test";
import assert from "node:assert/strict";
import { changedToday, message } from "../scripts/indexnow.mjs";

test("only addresses changed today are sent", () => {
  const map = "<url><loc>https://x.com/</loc></url><url><loc>https://x.com/a/</loc><lastmod>2027-01-05</lastmod></url>\n<url><loc>https://x.com/b/</loc><lastmod>2027-01-04</lastmod></url><url><loc>https://x.com/c/</loc><lastmod>2027-01-05</lastmod></url>";
  assert.deepEqual(changedToday(map, "2027-01-05"), ["https://x.com/a/", "https://x.com/c/"]);
  assert.deepEqual(changedToday(map, "2027-01-06"), []);
});

test("the message has what IndexNow asks for", () => {
  const m = message(["https://digitalclockapp.com/"]);
  assert.equal(m.host, "digitalclockapp.com");
  assert.match(m.key, /^[a-zA-Z0-9-]{8,128}$/);
  assert.equal(m.keyLocation, `https://digitalclockapp.com/${m.key}.txt`);
  assert.deepEqual(m.urlList, ["https://digitalclockapp.com/"]);
});
