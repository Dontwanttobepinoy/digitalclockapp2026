---
title: "Minutes to Decimal Hours: Chart for Timesheets"
description: "Convert minutes to decimal hours with a simple chart. Learn why 1 hour 30 minutes is 1.5 and not 1.30, plus the formula for Excel and Google Sheets."
date: 2026-12-24
category: "Freelancing"
picture: "quarter-hour"
convert: minutes
ctaLabel: "Add up your whole week"
ctaUrl: "/work-hours-calculator/"
---

To turn minutes into decimal hours, **divide the minutes by 60**. So 15 minutes is 0.25, 30 minutes is 0.5 and 45 minutes is 0.75. A shift of 7 hours 45 minutes is 7.75 hours on an invoice.

| Minutes | Hours | Minutes | Hours | Minutes | Hours |
| --- | --- | --- | --- | --- | --- |
| 3 | 0.05 | 20 | 0.33 | 40 | 0.67 |
| 5 | 0.08 | 24 | 0.40 | 42 | 0.70 |
| 6 | 0.10 | 25 | 0.42 | 45 | 0.75 |
| 9 | 0.15 | 27 | 0.45 | 48 | 0.80 |
| 10 | 0.17 | 30 | 0.50 | 50 | 0.83 |
| 12 | 0.20 | 33 | 0.55 | 54 | 0.90 |
| 15 | 0.25 | 35 | 0.58 | 55 | 0.92 |
| 18 | 0.30 | 36 | 0.60 | 57 | 0.95 |

## Why can't you write 7.45 for 7 hours 45 minutes?

Because an hour has 60 minutes, not 100. If you multiply 7.45 by a $20 rate you get $149. The correct number, 7.75, gives $155. Do that every day for a month and you have lost more than a hundred dollars without noticing.

The same slip turns 1 hour 50 minutes (really 1.83) into 1.50, and 1 hour 25 minutes (really 1.42) into 1.25. It always costs the person who did the work.

## How do you do it in a spreadsheet?

If a cell holds a duration such as 7:45, multiply by 24, because spreadsheets store time as part of a day:

- Duration in A1: `=A1*24`
- Start in A1 and end in B1: `=(B1-A1)*24`
- Shift that passes midnight: `=MOD(B1-A1,1)*24`

Then set the cell format to Number. If you see a strange time instead of 7.75, the format is the reason.

## What is a tenth of an hour?

Lawyers and some agencies bill in tenths. Each tenth is six minutes, so 1 to 6 minutes is 0.1, 7 to 12 is 0.2, and so on when rounding up. It is popular because the maths is easy and the steps are small.

If you round, say so before you start and round the same way for every entry. In the US, the rule for employers allows rounding to the nearest 5 minutes, tenth or quarter of an hour, [as long as it evens out over time](https://www.ecfr.gov/current/title-29/subtitle-B/chapter-V/subchapter-B/part-785/subpart-D/section-785.48). That is a fair standard for freelancers too.

## A quick way to check yourself

Quarter hours are the ones to remember: 0.25, 0.5, 0.75. If the minutes on your timesheet are past the half hour, the decimal must be above 0.5. When it is not, something was typed as minutes.

Or skip the maths. Type your start, finish and break times into the [work hours calculator](/work-hours-calculator/) and it gives the week in hours and minutes and as a decimal. If you only have lengths, such as 1:45 and 2:30, the [time calculator](/time-calculator/) adds them up the same way. If you would rather press a button when you start and stop, the [time tracker](/time-tracker/) does the same and can round to 5, 6, 15 or 30 minutes.
