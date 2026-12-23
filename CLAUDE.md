# digitalclockapp.com

Static site: Eleventy (`src` to `_site`), esbuild for scripts, GitHub Pages through `.github/workflows/deploy.yml`. No framework and no runtime dependencies. The owner is not a developer: explain in plain language and give exact clicks.

## Commands

- `npm start` previews, `npm run check` runs everything CI runs. Run the check before every commit.
- `npm run icons` rebuilds icons from `src/assets/brand/logo.svg` or `.png`.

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
- `src/pages/`: one file per page. `script:` in the front matter names the file in `src/assets/js/pages/`.
- `src/assets/js/core.js`: on every page (theme, 12/24 hour, ringing alarms and countdowns, header chips).
- `src/assets/js/lib/tracker-core.js` and `time.js`: pure logic, covered by `tests/`. Add a test when changing them.

## Decisions worth knowing

- Pages with ads have a loose security policy because AdSense loads from changing domains and a static host cannot send per-visit codes. Pages without ads (`contact`, `privacy`, `terms`, `about`, blog index, 404) have a strict one. Do not add a domain list to the ad pages: that broke ads and analytics on the old site.
- Timers store timestamps, not counts, so they survive refreshes and sleeping tabs.
- Timesheets count whole minutes, so hours times rate always equals the amount shown.
- All data stays in the browser. When sign-in is added, sync the state in `src/assets/js/lib/store.js`. Tracker items have `id` and `updatedAt`, and `mergeStates` in `tracker-core.js` combines two copies.
- The root `index.html` is the old site. It is not part of the build. Delete it once the new site is live.
