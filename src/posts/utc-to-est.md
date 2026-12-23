---
title: "UTC to EST: Convert UTC to Eastern Time"
description: "UTC to EST is minus 5 hours, and minus 4 in summer (EDT). See the chart, how to read timestamps like 2027-04-13T14:00Z, and when the date changes."
date: 2027-04-13
category: "Timezones & DST"
convert: ["UTC", "New York"]
ctaLabel: "Compare UTC and New York"
ctaUrl: "/time-zone-converter/"
---

**UTC to EST is −5 hours. From March 14 to November 6, 2027 it is −4**, because New York is on EDT. So 14:00 UTC today is 10:00 am in New York.

| UTC | New York, summer (EDT) | New York, winter (EST) |
| --- | --- | --- |
| 00:00 | 8:00 pm (day before) | 7:00 pm (day before) |
| 01:00 | 9:00 pm (day before) | 8:00 pm (day before) |
| 02:00 | 10:00 pm (day before) | 9:00 pm (day before) |
| 03:00 | 11:00 pm (day before) | 10:00 pm (day before) |
| 04:00 | 12:00 am | 11:00 pm (day before) |
| 05:00 | 1:00 am | 12:00 am |
| 06:00 | 2:00 am | 1:00 am |
| 07:00 | 3:00 am | 2:00 am |
| 08:00 | 4:00 am | 3:00 am |
| 09:00 | 5:00 am | 4:00 am |
| 10:00 | 6:00 am | 5:00 am |
| 11:00 | 7:00 am | 6:00 am |
| 12:00 | 8:00 am | 7:00 am |
| 13:00 | 9:00 am | 8:00 am |
| 14:00 | 10:00 am | 9:00 am |
| 15:00 | 11:00 am | 10:00 am |
| 16:00 | 12:00 pm | 11:00 am |
| 17:00 | 1:00 pm | 12:00 pm |
| 18:00 | 2:00 pm | 1:00 pm |
| 19:00 | 3:00 pm | 2:00 pm |
| 20:00 | 4:00 pm | 3:00 pm |
| 21:00 | 5:00 pm | 4:00 pm |
| 22:00 | 6:00 pm | 5:00 pm |
| 23:00 | 7:00 pm | 6:00 pm |

## Why do things use UTC?

UTC is the one clock that never changes for summer or for a border. That makes it right for anything shared by the whole world: server logs, outage notices, game launches, webinars, flight plans. Everyone does one conversion from a fixed point and arrives at the same moment.

It is also why a status page may say "Resolved at 03:12 UTC" when it was only 11:12 pm yesterday for you.

## How do you read a timestamp with a Z?

Take `2027-04-13T14:00:00Z`. The part before the T is the date, the part after is the time, and **Z means UTC**. In New York that is April 13, 10:00 am.

If you see an ending like `-04:00` instead, the time is already local, and the number tells you how far from UTC it is. Do not subtract it again. That is the most common mistake in support tickets.

## When does the date change?

Midnight UTC is 8:00 pm the evening before in New York in summer, and 7:00 pm in winter. So a report that runs "daily at 00:00 UTC" closes the day while the US east coast is still having dinner. If your daily numbers never match a colleague's, compare the time zones before you compare the numbers.

## How do you convert quickly?

Take away four in summer, five in winter. If the result is below zero, add 24 and go back one day: 02:00 UTC minus 4 is −2, so 22:00, or 10:00 pm, the day before.

For other US zones in summer: Central is −5, Mountain −6, Pacific −7. In winter each is one more.

## Should you schedule in UTC?

For machines, yes. For people, rarely. Nobody lives in UTC, and "the call is at 13:00 UTC" makes every person do maths. Give two or three cities, and add UTC at the end for anyone who is not on the list.

If a job must run at 9:00 am New York time all year, do not set it as a fixed UTC hour. It will be an hour out after each clock change.

Add UTC and your own city in the [time zone converter](/time-zone-converter/), and turn on the 24h switch at the top to match your logs. New to 24-hour time? Here is a [simple chart](/blog/military-time-chart/). For London, see [GMT to EST](/blog/gmt-to-est/).
