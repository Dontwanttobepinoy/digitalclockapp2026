---
title: "How to Calculate Hours Worked Past Midnight"
description: "Work out night shift hours that cross midnight, by hand or in Excel and Google Sheets, with breaks included, plus which date the shift belongs to."
date: 2027-05-11
category: "Freelancing"
picture: "past-midnight"
ctaLabel: "Add up your shifts"
ctaUrl: "/work-hours-calculator/"
---

To count hours that pass midnight, **split the shift at midnight and add the two parts.** From 10:15 pm to 6:45 am is 1 hour 45 minutes before midnight and 6 hours 45 minutes after it. Together that is **8 hours 30 minutes**.

## A faster way

Add 12 hours, then fix the difference. From 10:15 pm, twelve hours later is 10:15 am. You stopped at 6:45 am, which is 3 hours 30 minutes before that. Twelve minus 3:30 is 8:30.

Or use 24-hour time. Add 24 to the end and subtract: 30:45 − 22:15 = 8:30.

## Taking off breaks

With a 45-minute unpaid break, 8:30 becomes 7:45. As a decimal for an invoice, that is **7.75 hours**.

| Time in | Time out | Break | Hours |
| --- | --- | --- | --- |
| 10:00 pm | 6:00 am | 1:00 | 7.00 |
| 9:00 pm | 5:00 am | 0:30 | 7.50 |
| 11:30 pm | 8:00 am | 0:45 | 7.75 |
| 8:45 pm | 1:15 am | 0:00 | 4.50 |

## Why does my spreadsheet show ##### or a minus number?

Because it subtracts 10:15 pm from 6:45 am on the same day and gets less than zero. Use this instead, with the start in A2 and the end in B2:

`=MOD(B2-A2,1)*24`

`MOD` wraps the answer around midnight, and `*24` turns it into decimal hours. To take off a break in minutes from C2:

`=MOD(B2-A2,1)*24-C2/60`

Format the cell as a number. It works for day shifts too, so you can use the same formula in every row. The one thing it cannot do is a shift longer than 24 hours.

## Which day does the shift belong to?

The usual choice is **the day it started**. A shift from Monday 10:00 pm to Tuesday 6:00 am is Monday's shift. It keeps one shift on one line, and your week adds up the way you lived it.

Some payrolls split it at midnight, which matters when Tuesday is a holiday with higher pay, or when a pay period ends. Ask which one they use, and write it at the top of your timesheet.

If your client is in another country, there is one more step. Monday night in Manila is Monday morning in New York, so for once you both agree on the date.

## Two nights a year are different

When the clocks change, a night shift can be an hour shorter or longer than it looks. We covered that in [night shifts on clock change day](/blog/night-shift-daylight-saving-hours/).

## Or let a tool do it

For one shift, type 10:15 pm and 6:45 am into the [time duration calculator](/time-duration-calculator/). For the whole week, use the [work hours calculator](/work-hours-calculator/). Both know that the finish is on the next morning, and both take off the break.

To record shifts as they happen, use the [time tracker](/time-tracker/) and press *Time in* and *Time out*. A session that crosses midnight stays in one piece, under the day it began, with breaks taken off. For other conversions, keep the [decimal hours chart](/blog/minutes-to-decimal-hours/) nearby.
