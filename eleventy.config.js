import { createHash } from "node:crypto";
import { readFileSync, rmSync } from "node:fs";
import esbuild from "esbuild";
import { categories, fitsNow, isPublished, loadPosts, matchCategory, pictureNames, places, site, slugify, toDateStr, todayStr, withoutWaitingLinks } from "./scripts/lib/posts.mjs";
import { wallToEpoch, zonedParts, clockTime, shortDate, pad2, hourKind, WEEKDAY_LONG } from "./src/assets/js/lib/time.js";
import { pairView, officeRows } from "./src/assets/js/lib/pair.js";
import { midnights } from "./src/assets/js/lib/new-year.js";
import { hoursText } from "./src/assets/js/lib/hours.js";
import { lengthWords } from "./src/assets/js/lib/duration.js";
import { readEvents, builtView, calendarEntry } from "./src/assets/js/lib/until.js";
import { googleEvent } from "./src/assets/js/lib/share.js";

const OUT = "_site";
const manifest = {};

/* ---------- Small inline script in <head>: theme, old-link redirects, analytics ---------- */
const REGIONS = JSON.stringify("AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO GB CH".split(" "));
const headSource = (live) => `
(function(d,w,l){
  try{var t=localStorage.getItem("dca_theme_v1");if(t==="light"||t==="dark")d.documentElement.dataset.theme=t}catch(e){}
  if(l.pathname==="/"&&/[?&]z=/.test(l.search))return l.replace("/time-zone-converter/"+l.search);
  if(l.pathname==="/"&&l.hash.length>1){
    var h=l.hash.slice(1).toLowerCase().split("/"),m={converter:"/time-zone-converter/",clock:"/digital-clock/",timer:"/stopwatch/",alarm:"/alarm-clock/",countdown:"/countdown-timer/",blog:"/blog/",about:"/about/",contact:"/contact/",privacy:"/privacy/",terms:"/terms/"};
    if(m.hasOwnProperty(h[0]))l.replace(h[0]==="blog"&&/^[a-z0-9-]+$/.test(h[1]||"")?"/blog/"+h[1]+"/":m[h[0]]);
  }
  ${live ? `w.dataLayer=w.dataLayer||[];w.gtag=function(){w.dataLayer.push(arguments)};
  var no={ad_storage:"denied",ad_user_data:"denied",ad_personalization:"denied",analytics_storage:"denied"},yes={};for(var k in no)yes[k]="granted";
  no.region=${REGIONS};no.wait_for_update=500;
  gtag("consent","default",yes);gtag("consent","default",no);
  gtag("js",new Date());gtag("config","${site.analyticsId}");` : ""}
})(document,window,location);`;

function buildCsp(allowAds, inlineHash) {
  const ga = "https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com";
  const rules = allowAds
    ? [ // Google AdSense loads from many changing domains, so pages with ads allow any HTTPS script.
        "default-src 'self' https: data: blob:",
        "script-src 'self' 'unsafe-inline' 'unsafe-eval' https: blob:",
        "style-src 'self' 'unsafe-inline' https:",
        "form-action 'self'"
      ]
    : [
        "default-src 'none'",
        `script-src 'self' 'sha256-${inlineHash}' https://www.googletagmanager.com`,
        "style-src 'self'",
        "font-src 'self'",
        "manifest-src 'self'",
        `img-src 'self' data: https://cdn-b.saashub.com ${ga}`, // SaaSHub: the badge in the home page footer,
        `connect-src 'self' https://api.web3forms.com ${ga}`,
        "form-action 'self' https://api.web3forms.com"
      ];
  return [...rules, "object-src 'none'", "base-uri 'self'"].join("; ");
}

// Dates, times and short amounts never break over two lines: "March 14", "9:00 am", "3.5 hours", "next day".
const TOGETHER = [/\b(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|June?|July?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?) (\d{1,2})\b/g, /(\d) (am|pm|hours?|minutes?)\b/g, /\b(next) (day)\b/g];
const keepTogether = (text) => TOGETHER.reduce((t, pattern) => t.replace(pattern, "$1\u00a0$2"), text);
const goesOnline = (data) => isPublished(data) || Boolean(process.env.PREVIEW_SCHEDULED);

export default function (config) {
  let live = true;
  let waiting = new Set(); // articles that are not online yet
  let pictures = new Map(); // the thumbnail of each article

  config.on("eleventy.before", async ({ runMode }) => {
    live = runMode === "build";
    const posts = loadPosts();
    waiting = new Set(posts.filter((p) => !goesOnline(p.data)).map((p) => p.slug));
    pictures = pictureNames(posts);
    rmSync(`${OUT}/assets/build`, { recursive: true, force: true });
    const result = await esbuild.build({
      entryPoints: ["src/assets/js/core.js", "src/assets/js/pages/*.js", "src/assets/css/site.css"],
      bundle: true, minify: true, splitting: true, format: "esm", target: ["es2020", "safari15.4"],
      outdir: `${OUT}/assets/build`, outbase: "src/assets",
      entryNames: "[name]-[hash]", chunkNames: "chunk-[hash]",
      external: ["/assets/*"], metafile: true, logLevel: "warning"
    });
    for (const [file, info] of Object.entries(result.metafile.outputs)) {
      if (!info.entryPoint) continue;
      const url = file.replace(OUT, "");
      manifest[info.entryPoint.replace("src/assets/", "")] = {
        url,
        imports: info.imports.filter((i) => i.kind === "import-statement").map((i) => i.path.replace(OUT, ""))
      };
    }
  });
  config.addWatchTarget("src/assets/");

  config.addPassthroughCopy({ "src/assets/fonts": "assets/fonts", "src/assets/brand": "assets/brand", "src/assets/images": "assets/images", "src/assets/sky": "assets/sky", "src/assets/pictures": "assets/pictures", "src/assets/places": "assets/places", CNAME: "CNAME" });
  config.addPassthroughCopy({ "src/assets/brand/favicon.ico": "favicon.ico" });
  // Adds a version to a picture's address that changes with the picture. Browsers and Facebook keep old logos for weeks otherwise.
  config.addFilter("versioned", (url) => {
    const file = url === "/favicon.ico" ? "/assets/brand/favicon.ico" : url;
    return `${url}?v=${createHash("sha256").update(readFileSync(`src${file}`)).digest("hex").slice(0, 8)}`;
  });

  /* ---------- Assets and head ---------- */
  const asset = (name) => {
    if (!manifest[name]) throw new Error(`Unknown asset: ${name}`);
    return manifest[name];
  };
  config.addFilter("asset", (name) => asset(name).url);
  config.addShortcode("scripts", (page) => {
    const names = ["js/core.js", ...(page ? [`js/pages/${page}.js`] : [])];
    const preloads = new Set(names.flatMap((n) => asset(n).imports));
    return [...preloads].map((u) => `<link rel="modulepreload" href="${u}">`)
      .concat(names.map((n) => `<script type="module" src="${asset(n).url}"></script>`)).join("\n  ");
  });
  config.addShortcode("headScripts", (allowAds) => {
    const inline = esbuild.transformSync(headSource(live), { minify: true }).code.trim();
    const hash = createHash("sha256").update(inline).digest("base64");
    const tags = [`<meta http-equiv="Content-Security-Policy" content="${buildCsp(allowAds, hash)}">`, `<script>${inline}</script>`];
    if (live) {
      tags.push(`<script async src="https://www.googletagmanager.com/gtag/js?id=${site.analyticsId}"></script>`);
      if (allowAds) tags.push(`<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${site.adsense.client}" crossorigin="anonymous"></script>`);
    }
    return tags.join("\n  ");
  });
  // Shows a manual ad unit once its slot ID is filled in src/_data/site.json. Auto ads need nothing here.
  config.addShortcode("ad", (name) => {
    const slot = site.adsense.slots[name];
    if (!slot) return "";
    return `<aside class="ad" aria-label="Advertisement"><p class="ad-label">Advertisement</p><ins class="adsbygoogle" data-ad-client="${site.adsense.client}" data-ad-slot="${slot}" data-ad-format="auto" data-full-width-responsive="true"></ins></aside>`;
  });

  /* ---------- Blog ---------- */
  config.addPreprocessor("schedule", "md", (data) => {
    if (!data.page.inputPath.includes("/src/posts/")) return;
    if (!goesOnline(data)) return false; // not due yet: leave it out of the site
  });
  config.addCollection("posts", (api) => api.getFilteredByGlob("src/posts/*.md").sort((a, b) =>
    toDateStr(b.data.date).localeCompare(toDateStr(a.data.date)) || a.fileSlug.localeCompare(b.fileSlug)));
  config.addFilter("isoDate", toDateStr);
  config.addFilter("niceDate", (v) => new Date(`${toDateStr(v)}T00:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", year: "numeric", month: "long", day: "numeric" }));
  config.addFilter("rfcDate", (v) => new Date(`${toDateStr(v)}T00:00:00Z`).toUTCString());
  config.addFilter("category", (v) => matchCategory(v));
  config.addFilter("keepTogether", keepTogether);
  config.addFilter("readTime", (html) => `${Math.max(1, Math.round(String(html).replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length / 220))} min read`);
  config.addFilter("related", (posts, url, category) => {
    const others = posts.filter((p) => p.url !== url);
    const same = others.filter((p) => matchCategory(p.data.category) === category);
    return [...same, ...others.filter((p) => !same.includes(p))].slice(0, 3);
  });
  config.addFilter("json", (v) => JSON.stringify(v).replace(/</g, "\\u003c"));
  config.addFilter("limit", (arr, n) => arr.slice(0, n));
  config.addFilter("fixed", (n) => Number(n).toFixed(2));
  // The articles named in a page's "guides" that are already online, in that order. Later ones join by themselves, and event articles only when their event is near.
  config.addFilter("pick", (posts, slugs = []) => slugs.map((slug) => posts.find((p) => p.fileSlug === slug)).filter((p) => p && fitsNow(p.data)));

  // The day a tool page last changed, from "updated" in its front matter, for the sitemap.
  config.addFilter("lastmod", (pages, url) => { const day = toDateStr(pages.find((p) => p.url === url)?.data.updated); return day ? `<lastmod>${day}</lastmod>` : ""; });

  /* ---------- Live converter ---------- */
  // Two place names from places.json become everything _includes/pair.njk needs, worked out for 9:00 am today.
  const place = (name) => ({ name, ...places[name] });
  config.addFilter("pair", ([one, two]) => {
    const [a, b] = [place(one), place(two)];
    return { a, b, view: pairView(a, b, wallToEpoch(todayStr(), 540, a.zone)) };
  });
  // The thumbnail of an article: its picture, or the two cities it converts between, each at its own hour when it is 9:00 am in the first.
  config.addFilter("thumbnail", ({ fileSlug, data }) => {
    if (pictures.has(fileSlug)) return { picture: pictures.get(fileSlug) };
    const [a, b] = data.convert.map(place);
    const view = pairView(a, b, wallToEpoch(todayStr(), 540, a.zone));
    const half = ({ name }, { hour, minute, dateStr }) => ({ file: `${name.toLowerCase().replaceAll(" ", "-")}-${hourKind(hour)}`, dark: ["evening", "night"].includes(hourKind(hour)), time: clockTime(hour, minute, 12), name: dateStr > view.a.dateStr ? `${name}, next day` : dateStr < view.a.dateStr ? `${name}, day before` : name });
    return { halves: [half(a, view.a), half(b, view.b)] };
  });
  // Office hours in each place, as seen from another one. Places that change their clocks get two rows.
  config.addFilter("officeRows", (names, home) => names.flatMap((name) => officeRows(place(name), place(home), Number(todayStr().slice(0, 4)))));
  config.addFilter("clockValue", (p) => `${pad2(p.hour)}:${pad2(p.minute)}`);

  /* ---------- Days until an event ---------- */
  // "countdown" from an article's settings becomes everything _includes/until.njk needs. Built again every night, so the number is right without a script too.
  config.addFilter("until", (lines, url) => {
    const events = readEvents(lines);
    const view = builtView(events, Date.now(), site.publishTimeZone);
    return { events, view, google: googleEvent(calendarEntry(view.event, site.url + url)) };
  });

  /* ---------- Time calculators ---------- */
  config.addFilter("hoursText", hoursText); // 200 (minutes) is 3h 20m
  config.addFilter("minutesWords", (min) => lengthWords(min * 60000));
  // 17.5 is 5:30 pm, 30 is 6 am the next day
  config.addFilter("clockShort", (hours) => clockTime(Math.floor(hours) % 24, (hours % 1) * 60, 12).replace(":00", ""));

  /* ---------- New Year countdown ---------- */
  const midnightPlaces = JSON.parse(readFileSync("src/_data/midnights.json", "utf8"));
  config.addFilter("midnights", (year) => ({
    weekday: WEEKDAY_LONG[new Date(Date.UTC(year, 0, 1)).getUTCDay()],
    rows: midnights(midnightPlaces, year).map((row) => {
      const p = zonedParts(row.at, "America/New_York");
      return { ...row, clock: `${shortDate(p)}, ${clockTime(p.hour, p.minute, 12)}` };
    })
  }));
  // A tool with a "season" (first and last day, MM-DD) is on the home page and in the tool lists only then. The page itself stays online.
  config.addFilter("inSeason", (items) => {
    const day = todayStr().slice(5);
    return items.filter(({ season }) => !season || (season[0] <= season[1] ? day >= season[0] && day <= season[1] : day >= season[0] || day <= season[1]));
  });

  config.amendLibrary("md", (md) => {
    md.set({ html: false, linkify: true, typographer: true });
    md.linkify.set({ fuzzyLink: false, fuzzyEmail: false }); // only full https:// addresses become links
    md.core.ruler.push("dca_headings", (state) => {
      const used = new Set();
      state.tokens.forEach((t, i) => {
        if (t.type !== "heading_open" && t.type !== "heading_close") return;
        if (t.tag === "h1") t.tag = "h2"; // the page already has its own H1
        if (t.type === "heading_open") {
          const base = slugify(state.tokens[i + 1].content) || "section";
          let id = base;
          for (let n = 2; used.has(id); n += 1) id = `${base}-${n}`;
          used.add(id);
          t.attrSet("id", id);
        }
      });
    });
    md.core.ruler.push("dca_waiting", (state) => {
      for (const token of state.tokens) if (token.children) token.children = withoutWaitingLinks(token.children, waiting);
    });
    md.core.ruler.push("dca_together", (state) => {
      for (const { children } of state.tokens) for (const t of children || []) if (t.type === "text") {
        t.content = keepTogether(t.content);
        t.content = t.content.replace(/\b(UTC|GMT)-(?=\d)/g, "$1\u2212"); // a real minus sign
      }
    });
    md.renderer.rules.table_open = () => '<div class="table-scroll"><table>\n';
    md.renderer.rules.table_close = () => "</table></div>\n";
    const image = md.renderer.rules.image;
    md.renderer.rules.image = (tokens, idx, ...rest) => {
      tokens[idx].attrSet("loading", "lazy");
      tokens[idx].attrSet("decoding", "async");
      return image(tokens, idx, ...rest);
    };
    const link = md.renderer.rules.link_open || ((tokens, idx, o, e, self) => self.renderToken(tokens, idx, o));
    md.renderer.rules.link_open = (tokens, idx, ...rest) => {
      const href = tokens[idx].attrGet("href") || "";
      if (/^https?:/.test(href) && !href.startsWith(site.url)) tokens[idx].attrSet("rel", "noopener");
      return link(tokens, idx, ...rest);
    };
  });

  return {
    dir: { input: "src", output: OUT, includes: "_includes", data: "_data" },
    templateFormats: ["njk", "md"],
    markdownTemplateEngine: false,
    htmlTemplateEngine: "njk"
  };
}
