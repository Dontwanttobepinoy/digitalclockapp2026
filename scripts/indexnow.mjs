// Prints the message for IndexNow: the addresses that are new or changed today, read from the built page list (sitemap).
// Bing and the search engines it shares with visit them sooner. Google does not take part. More: https://www.indexnow.org/faq
// The key is public by design. The site serves it at /<key>.txt, so a search engine can see that the message is ours.
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { site, todayStr } from "./lib/posts.mjs";

/** Addresses whose last change is today, in the time zone the site publishes on. */
export function changedToday(sitemap, today = todayStr()) {
  return [...sitemap.matchAll(/<loc>([^<]+)<\/loc><lastmod>([^<]+)<\/lastmod>/g)].filter((m) => m[2] === today).map((m) => m[1]);
}

export function message(urlList) {
  return { host: new URL(site.url).host, key: site.indexNowKey, keyLocation: `${site.url}/${site.indexNowKey}.txt`, urlList };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const urls = changedToday(readFileSync("_site/sitemap.xml", "utf8"));
  if (urls.length) console.log(JSON.stringify(message(urls)));
}
