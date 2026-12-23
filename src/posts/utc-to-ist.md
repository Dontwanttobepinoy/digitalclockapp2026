---
title: "UTC to IST: Convert UTC or GMT to India Time"
description: "UTC to IST is plus 5 hours 30 minutes, all year, and GMT to IST is the same. See the 24-hour chart, how to read timestamps, and the one trap with UK time."
date: 2027-04-13
category: "Timezones & DST"
convert: ["UTC", "India"]
ctaLabel: "Compare UTC and India"
ctaUrl: "/time-zone-converter/"
---

**UTC to IST is +5 hours 30 minutes, and GMT to IST is the same.** When it is 12:00 UTC, it is 5:30 pm in India. India has no summer time, so the answer does not change during the year.

| UTC or GMT | India time | India, 24-hour |
| --- | --- | --- |
| 00:00 | 5:30 am | 05:30 |
| 01:00 | 6:30 am | 06:30 |
| 02:00 | 7:30 am | 07:30 |
| 03:00 | 8:30 am | 08:30 |
| 04:00 | 9:30 am | 09:30 |
| 05:00 | 10:30 am | 10:30 |
| 06:00 | 11:30 am | 11:30 |
| 07:00 | 12:30 pm | 12:30 |
| 08:00 | 1:30 pm | 13:30 |
| 09:00 | 2:30 pm | 14:30 |
| 10:00 | 3:30 pm | 15:30 |
| 11:00 | 4:30 pm | 16:30 |
| 12:00 | 5:30 pm | 17:30 |
| 13:00 | 6:30 pm | 18:30 |
| 14:00 | 7:30 pm | 19:30 |
| 15:00 | 8:30 pm | 20:30 |
| 16:00 | 9:30 pm | 21:30 |
| 17:00 | 10:30 pm | 22:30 |
| 18:00 | 11:30 pm | 23:30 |
| 19:00 | 12:30 am (next day) | 00:30 (next day) |
| 20:00 | 1:30 am (next day) | 01:30 (next day) |
| 21:00 | 2:30 am (next day) | 02:30 (next day) |
| 22:00 | 3:30 am (next day) | 03:30 (next day) |
| 23:00 | 4:30 am (next day) | 04:30 (next day) |

## How do you convert quickly?

Add five hours, then half an hour. 09:00 UTC becomes 14:00, then 14:30, which is 2:30 pm.

From India to UTC, take the same away. 9:00 am in India is 03:30 UTC.

**From 18:30 UTC onward it is already tomorrow in India.** A notice that says "Saturday, 20:00 UTC" means Sunday, 1:30 am in Delhi.

## Is GMT the same as UK time?

Only in winter. This is the trap. From the end of March to the end of October, London is on British Summer Time, one hour ahead of GMT.

| What the message says | What it means in India |
| --- | --- |
| 10:00 am GMT | 3:30 pm, all year |
| 10:00 am in London, winter | 3:30 pm |
| 10:00 am in London, summer | 2:30 pm |

If a British client writes "10 am GMT" in July, they probably mean the clock on their wall, which is 2:30 pm for you. Ask before you accept.

## How do you read a timestamp?

Take `2027-04-13T09:00:00Z`. The **Z** at the end means UTC, so add five and a half hours: April 13, 2:30 pm in India.

If it ends in `+05:30`, it is Indian time already. Do not add anything.

## How do you set a job for Indian time?

Many servers run on UTC. To start something at 9:00 am in India, set it to **03:30 UTC**. This stays right all year, because neither side ever changes its clocks. The same trick fails for New York or London.

Reports have the opposite problem. One that closes "daily at 00:00 UTC" closes at 5:30 am in India. Anything that happens between midnight and 5:30 am counts for the day before. If your daily totals never match, look there first.

## Why the extra 30 minutes?

India uses a single time zone, set near the middle of the country, and that line falls between two full-hour zones. It is not the only place. Our guide to [half-hour and 45-minute zones](/blog/fractional-timezones-guide/) has the others.

## One more meaning of IST

IST is also used for Irish and Israeli time. In a message to people outside India, write "India time" or add the offset: "2:30 pm India time (UTC+5:30)".

Add UTC and your city to the [time zone converter](/time-zone-converter/), and press 24h at the top to match your logs. For US hours there are charts for [EST to IST](/blog/est-to-ist/) and [UTC to EST](/blog/utc-to-est/).
