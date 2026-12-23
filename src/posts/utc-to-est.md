---
title: "UTC to EST: Convert UTC to Eastern Time"
description: "UTC to EST is minus 5 hours, and minus 4 in summer (EDT). See the chart, how to read timestamps like 2027-02-04T14:00Z, and when the date changes."
date: 2027-02-04
category: "Timezones & DST"
convert: ["UTC", "New York"]
ctaLabel: "Compare UTC and New York"
ctaUrl: "/time-zone-converter/"
---

**UTC to EST is −5 hours.** So 14:00 UTC is 9:00 am in New York in winter. From March 14 to November 6, 2027 New York is on EDT and the difference is −4, which makes it 10:00 am.

| UTC | New York, winter (EST) | New York, summer (EDT) |
| --- | --- | --- |
| 00:00 | 7:00 pm (day before) | 8:00 pm (day before) |
| 01:00 | 8:00 pm (day before) | 9:00 pm (day before) |
| 02:00 | 9:00 pm (day before) | 10:00 pm (day before) |
| 03:00 | 10:00 pm (day before) | 11:00 pm (day before) |
| 04:00 | 11:00 pm (day before) | 12:00 am |
| 05:00 | 12:00 am | 1:00 am |
| 06:00 | 1:00 am | 2:00 am |
| 07:00 | 2:00 am | 3:00 am |
| 08:00 | 3:00 am | 4:00 am |
| 09:00 | 4:00 am | 5:00 am |
| 10:00 | 5:00 am | 6:00 am |
| 11:00 | 6:00 am | 7:00 am |
| 12:00 | 7:00 am | 8:00 am |
| 13:00 | 8:00 am | 9:00 am |
| 14:00 | 9:00 am | 10:00 am |
| 15:00 | 10:00 am | 11:00 am |
| 16:00 | 11:00 am | 12:00 pm |
| 17:00 | 12:00 pm | 1:00 pm |
| 18:00 | 1:00 pm | 2:00 pm |
| 19:00 | 2:00 pm | 3:00 pm |
| 20:00 | 3:00 pm | 4:00 pm |
| 21:00 | 4:00 pm | 5:00 pm |
| 22:00 | 5:00 pm | 6:00 pm |
| 23:00 | 6:00 pm | 7:00 pm |

## Why do things use UTC?

UTC is the one clock that never changes for summer or for a border. That makes it right for anything shared by the whole world: server logs, outage notices, game launches, webinars, flight plans. Everyone does one conversion from a fixed point and arrives at the same moment.

It is also why a status page may say "Resolved at 03:12 UTC" when it was only 10:12 pm yesterday for you.

## How do you read a timestamp with a Z?

Take `2027-02-04T14:00:00Z`. The part before the T is the date, the part after is the time, and **Z means UTC**. In New York that is February 4, 9:00 am.

If you see an ending like `-05:00` instead, the time is already local, and the number tells you how far from UTC it is. Do not subtract it again. It is an easy mistake to make in a support ticket.

## When does the date change?

Midnight UTC is 7:00 pm the evening before in New York in winter, and 8:00 pm in summer. So a report that runs "daily at 00:00 UTC" closes the day while the US east coast is still having dinner. If your daily numbers never match a colleague's, compare the time zones before you compare the numbers.

## How do you convert quickly?

Take away five in winter, four in summer. If the result is below zero, add 24 and go back one day: 02:00 UTC minus 5 is −3, so 21:00, or 9:00 pm, the day before.

For other US zones in winter: Central is −6, Mountain −7, Pacific −8. In summer each is one less.

## Should you schedule in UTC?

For machines, yes. For people, rarely. Nobody lives in UTC, and "the call is at 13:00 UTC" makes every person do maths. Give two or three cities, and add UTC at the end for anyone who is not on the list.

If a job must run at 9:00 am New York time all year, do not set it as a fixed UTC hour. It will be an hour out after each clock change.

Add UTC and your own city in the [time zone converter](/time-zone-converter/), and turn on the 24h switch at the top to match your logs. New to 24-hour time? Here is a [simple chart](/blog/military-time-chart/).
