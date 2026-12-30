---
name: new-post
description: Write, add, edit or schedule a blog post for digitalclockapp.com. Use when the user asks for a blog post, article, SEO content, a content calendar, or pastes an article to publish.
---

# Add a blog post

Posts are Markdown files in `src/posts/`. The file name is the web address: `src/posts/track-billable-hours.md` becomes `/blog/track-billable-hours/`.

## Steps

1. Read the titles and descriptions already in `src/posts/` so the new post does not compete with an existing one for the same search. If it would, suggest improving the old one.
2. Settle one main search phrase and what the reader wants from it. If the user gave a topic only, choose the phrase yourself and say which one you used.
3. Write the file:

```markdown
---
title: "Under 60 characters, with the search phrase near the front"
description: "120 to 160 characters. Says what the reader gets."
date: 2027-01-15
category: "Freelancing"
picture: "invoice-paid"
ctaLabel: "Start the time tracker"
ctaUrl: "/time-tracker/"
---

Article text. Start with the answer, no H1.
```

- `date` in the future schedules the post. It goes live just after midnight, Philippine time. No other step is needed.
- `category` must be one of the names in `src/_data/categories.json`. A new one goes there and in `.github/ISSUE_TEMPLATE/new-blog-post.yml`.
- `convert: ["New York", "India"]` puts a live converter above a time conversion post. The names come from `src/_data/places.json`; add a place there if it is missing. `convert: "minutes"` is for posts about decimal hours.
- `countdown:` puts a live "days until" box above a post about an event. One line per date, in quotes: the date first, then a name that fits "45 days until ...". List a few years ahead, so the box goes on by itself.

```yaml
countdown:
  "2027-02-06": "Chinese New Year"                       # a whole day, wherever the reader is
  "2027-02-14 18:30 America/New_York": "the Super Bowl"  # one moment, shown in the reader's own time
```

- `picture` is the thumbnail. Every article has its own, about its problem. Draw one in `scripts/pictures/pictures.mjs` with the shapes the others use (one clear object or scene, readable at 360 pixels wide, few words or none), run `npm run pictures`, look at the result in `src/assets/pictures/`, and correct it until it is clear without the title. Leave `picture` out when `convert` names two places: the two cities are shown by themselves. Without a picture the article gets a spare one of its topic.
- `updated: 2027-03-01` is for real rewrites only. `draft: true` keeps a post hidden. `ctaLabel`/`ctaUrl` are optional.
- Images go in `src/assets/images/` (WebP, under 200 KB, at most 1600px wide) and are used as `![what it shows](/assets/images/name.webp)`.

4. Run `npm run check`. Fix every ERROR. Treat notes as advice.
5. Show the user the title, address, date and the search phrase, then commit. Follow the session's rules on branches: posts go live only once they are on `main`.

## Writing rules

- Answer the question in the first two sentences. 400 to 800 words is plenty. Longer only when the topic needs it.
- `##` for sections, `###` below. Use the words people search for where they fit naturally. Never stuff keywords.
- Link to at least one tool on this site and one related post, using descriptive link text. A link to a post that is not live yet shows as plain text and turns into a link the day that post goes live, so the sentence must read well without it. The tools are listed in `src/_data/nav.json`; pick the one that does what the post is about, such as the overtime calculator for pay or the Philippine time converter for Manila.
- Write from facts. Check dates, time zone rules, laws, prices and statistics, and link the source. Never invent numbers, quotes, reviews or personal experience.
- Plain English. Many readers are freelancers working in a second language.
- If the user pastes an article, keep their words. Fix structure and typos, and list any claims you could not verify.

## Strategy (set by the owner)

- Two posts a week, on Tuesday and Thursday. Posts about yearly events come on top of these, on a Saturday four to eight weeks before the event.
- An event post keeps one address for all years, so the year goes in the title and never in the file name: `when-is-easter`. After the event, update that post for the next year (title, description, dates, tables, `countdown:`, `updated:`) instead of writing a new one. Only a one-off event, such as an eclipse, has its year in the address.
- An event post needs more than the date, because Google shows dates itself: times by city, who is off work, what it means for people with clients abroad.
- Each post answers a search people already make, solves a problem or tells a true story. Cover what, why, when and how, with headings written as questions where natural.
- Mix: time conversions ("EST to IST"), holiday calendars by country, freelancer time problems, everyday time questions. Keep conversions to about a third, each with its own useful angle. Google treats a page for every variation as spam.
- Link out to good sources and to other tools, including competitors such as World Time Buddy and time-time.net, where it helps the reader. Comparisons must say that we make one of the tools, be fair, and state only what can be checked.
- Write for the season the post goes live in. If its date moves, check words like "now", "this week" and "in summer", and which column of a table comes first.
- Work out time tables with code, never by hand. Say when a holiday depends on the moon or is not confirmed.
- Examples and made-up people must be called examples.

## Several scheduled posts

One file per post, each with its own future `date`. One or two a week is better than a burst. Finish by listing dates and titles from `npm run check`.
