# digitalclockapp.com

The website and its blog. This page is the owner's guide. No coding needed.

## One-time setup

Do these in order.

1. **Let GitHub build the site.** Done. On GitHub, Settings, Pages, Source must stay on **GitHub Actions**, with the custom domain `digitalclockapp.com`. If it is changed back to a branch, the site stops working.
2. **Turn on the contact form.** Done. Messages go to the inbox you gave [Web3Forms](https://web3forms.com). The free plan allows 250 messages a month. To use another inbox, get a new access key there and replace the one after `web3formsAccessKey` in [`src/_data/site.json`](src/_data/site.json). The key is meant to be public and does not reveal your address.
3. **Turn on ads.** In AdSense, turn on Auto ads for the site, and publish the European consent message under Privacy & messaging.
4. **Tell Google about the pages.** Done. The site is verified in Search Console and the page list `https://digitalclockapp.com/sitemap.xml` is submitted. Google comes back to it by itself. Bing and other search engines get a message after every publish, also by itself.

Never write your real email address in any file here. This repository is public, so spam bots can read it. The site check fails if an address ends up in a page.

## Add or schedule a blog post

### Way 1: paste it into a form

1. On GitHub, open **Issues**, **New issue**, **New blog post**.
2. Fill in the boxes. To schedule it, type a date such as `2027-01-15`. Leave the date empty to publish now.
3. Press the button. A reply with the link, or with what to fix, appears in a minute or two.

To change that article later, edit the same issue. Only the repository owner can publish this way.

### Way 2: ask Claude Code

Open this repository in Claude Code and say what you want:

> Write a blog post about tracking billable hours for virtual assistants. Schedule it for January 15.

> Plan 8 posts for freelancers, one every Tuesday starting January 5. Show me the titles first.

Claude follows the rules in `.claude/skills/new-post`. Posts go live only after the work is merged into `main`.

### Good to know

- The New Year countdown needs no work. It counts to the next year by itself and appears on the home page from November 15 to January 2.
- Scheduled posts go live shortly after midnight, Philippine time. GitHub can run late, so a second run follows at about 6 am.
- This repository is public, so a scheduled article can be read here before its date.
- To unpublish, delete the file in `src/posts/`, or add `draft: true` under its title.
- Read what AI writes before it goes out. Google rewards useful, original pages, not many thin ones.

## Change the logo

The logo is `src/assets/brand/logo.svg`. `favicon.svg` next to it is a simpler drawing for browser tabs. To change the logo, replace `logo.svg` and delete `favicon.svg` (or replace it too). A square `logo.png` of at least 512 px also works if you delete `logo.svg`. Then ask Claude Code to "make the icons from the new logo", which runs `npm run icons`. The site takes its colors from the sky at the visitor's own time of day. All colors are at the top of `src/assets/css/site.css`.

## If something looks wrong

Open the **Actions** tab. A red cross means the last change was not published, and the live site stayed as it was. Click it to see why, or ask Claude Code to look.

## For developers

Needs Node 20 or newer.

```bash
npm ci
npm start        # preview at http://localhost:8080
npm run check    # checks posts, runs tests, builds, checks every page
```

Preview scheduled posts with `PREVIEW_SCHEDULED=1 npm start`. Technical notes are in [CLAUDE.md](CLAUDE.md).
