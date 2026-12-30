# digitalclockapp.com

Static site: Eleventy (`src` to `_site`), esbuild for scripts, GitHub Pages through `.github/workflows/deploy.yml`. No framework and no runtime dependencies. The owner is not a developer: explain in plain language and give exact clicks.

## Commands

- `npm start` previews, `npm run check` runs everything CI runs. Run the check before every commit.
- `npm run pictures` draws the pictures that are missing. `-- pictures/hourglass` redraws one, `-- sky` (or `pictures`, `places`, `brand`) a whole folder.
- `npm run icons` rebuilds the icons and the share image. Run it after redrawing the logo (`npm run pictures -- brand`).

## Rules

- **Never write the contact inbox address in this repository or on the site.** It is public. Messages go through Web3Forms; the access key in `src/_data/site.json` is public by design.
- **Do not rename `localStorage` keys (`dca_*_v1`).** They hold visitors' cities, alarms and time logs. Change formats only with code that still reads the old one.
- Published addresses stay the same. If one must change, leave a redirect.
- Blog posts: use the `new-post` skill.
- Put visitor text on the page with `h()` or `textContent`, never `innerHTML`.
- Scripts and styles come from this site only, apart from Google's ads and analytics.

## Where things are

- `eleventy.config.js`: security policy, analytics consent, ads, scheduling, script bundling.
- `src/_data/site.json`: keys and IDs. `nav.json`: menus. `categories.json`: blog topics, repeated in `.github/ISSUE_TEMPLATE/new-blog-post.yml`.
- `src/pages/`: one file per page. `script:` in the front matter names the file in `src/assets/js/pages/`. `guides:` lists posts to show beside a tool; only live ones appear, four at most, and event posts only in the ten weeks before their next date. Set `updated:` to today when a tool page changes: it goes into the sitemap and out through IndexNow.
- `nav.json`: a tool with a `group` is in the More Tools menu, on the home page and in the tool lists. One without is in the bar itself, which is full. With `season` (first and last day, MM-DD) a tool is in those places only in that part of the year. The page itself stays online.
- `scripts/pictures/`: draws every picture on the site as layers of cut paper with real shadows. `pictures.mjs` has the article thumbnails, `places.mjs` the landmarks, `sky.mjs` the clouds, sun and moon, `logo.mjs` the logo. `kit.mjs` has the shapes, `paper.mjs` the light.
- `src/assets/js/lib/sky.js`: decides what the sky shows at a given moment. The build puts the same function into `<head>`.
- `src/_data/places.json`: places a post can name in `convert: ["New York", "India"]` to get a live converter above the text (`_includes/pair.njk`, `lib/pair.js`, `lib/pair-box.js`). `convert: "minutes"` gives the minutes to decimal one. A new place needs a landmark in `scripts/pictures/places.mjs`.
- `countdown:` in a post gives the "days until" box (`_includes/until.njk`, `lib/until.js`). The form is in the `new-post` skill.
- `scripts/indexnow.mjs`: after each publish, tells Bing and others which addresses changed today. Its key in `site.json` is public by design.
- `src/assets/js/core.js`: on every page (theme, 12/24 hour, ringing alarms and countdowns, header chips).
- `src/assets/js/lib/tracker-core.js`, `hours.js` (work hours calculator), `duration.js` (time calculators), `new-year.js`, `pair.js`, `share.js`, `time.js` and `until.js`: pure logic, covered by `tests/`. Add a test when changing them.
- `src/assets/js/lib/scenes.js`: the three animated explainers on the home page, in page order (converter, work hours calculator, time tracker). `player.js` plays them. Each scene draws any moment from a time in seconds, so check changes by moving the slider. Their paper clouds come from `sceneSheet` in `scripts/pictures/sky.mjs`.
- `.claude/skills/design-taste-frontend/`: design skill by another author (MIT license), the light package of version 2.6.0. Use it for design work, do not edit it. The rules in this file come first: keep the sky look, the site's own fonts, and plain HTML, CSS and scripts. Its page checker writes to `.taste-skill/`, which stays out of git.

## Decisions worth knowing

- The look is the sky at the visitor's own hour, cut from paper. `data-sky` (dawn, day, evening, night), `data-weather` and `data-moon` are set in `<head>` before the first paint and updated by `core.js`. Text on every sky must keep a contrast of 4.5 or more, so clouds, sun and moon stay out of the way of the headings: on computers clouds start at 50% + 84px. On phones the tool pages have no room beside the heading, so sun, moon and clouds rise from behind the tool card (`div.sky-head.is-deep` in `site.css`).
- The weather is made up from the date, the same for everybody that day. The moon has its real phase, in 16 steps. Real weather would need an outside service, so ask the owner first.
- No stock photos and no AI-made images. New pictures are drawn in the same paper style, and show what the page is about.
- Article thumbnails: `picture:` in the front matter. Posts with two places in `convert` show those two cities at their real hours instead. A post with neither gets a spare picture of its topic (`sparePictures` in `scripts/lib/posts.mjs`).
- The logo is an alarm clock, half day and half night. `logo-bar.webp` (menu bar) and `favicon.svg` (browser tab) are simpler drawings of it for small sizes.
- Motion must explain or confirm something. It switches off for visitors who ask their device for less motion.
- The home page has no ads (`ads` is not set in `src/pages/index.njk`). The tools and articles do.
- The New Year countdown moves on to the next year by itself on January 3. `src/_data/midnights.json` is its list of places. Western Canada and Morocco are left out because older devices still have their old clock rules.
- Shared links keep the city's name, not only its zone (`lib/share.js`). Links from the old site must keep working.
- Shared links open the same page at a second address: `/meet/` for the converter, `/midnight/` for the countdown (`addresses` in the page file). That copy has no canonical address and stays out of search. Facebook and phones pass on the canonical address when there is one, and the time and city in the link would be lost.
- Space for anything a script fills in later is reserved in the CSS, so the page does not jump while loading.
- Posts about yearly events (Easter, Super Bowl, Christmas) keep one address for all years, without the year in it. When an event is over, update its post for the next year: title, description, dates, tables, `countdown:` and `updated:`. They go live on Saturdays, on top of the Tuesday and Thursday posts.
- A link to a post that is not live yet is shown as plain text until that post goes live (`withoutWaitingLinks`). So `holidays-2027` already links to all event posts.
- The converter used to be the home page. Old shared links (`/?z=...`) are forwarded in the head script. Keep that.
- The About page is the owner's own story. Do not add facts to it that they did not give.
- Pages with ads have a loose security policy because AdSense loads from changing domains and a static host cannot send per-visit codes. Pages without ads (`contact`, `privacy`, `terms`, `about`, blog index, 404) have a strict one. Do not add a domain list to the ad pages: that broke ads and analytics on the old site.
- Timers store timestamps, not counts, so they survive refreshes and sleeping tabs.
- Timesheets count whole minutes, so hours times rate always equals the amount shown.
- The work hours calculator keeps every time as minutes after midnight. A time out earlier than the time in is the next morning. Overtime is per week, never averaged over weeks (US law). Analytics must never carry what a visitor typed.
- The time calculator is one tool on three pages, joined by `_includes/calc-tabs.njk`: add and subtract, between two times, hours from now. Each has its own address because people search for them in different words. Its list is kept in `sessionStorage`, until the tab is closed.
- The hours calculator is for times people already have. The time tracker records while they work. Visitors mix them up, so keep that difference clear in the text.
- All data stays in the browser. When sign-in is added, sync the state in `src/assets/js/lib/store.js`. Tracker items have `id` and `updatedAt`, and `mergeStates` in `tracker-core.js` combines two copies.
