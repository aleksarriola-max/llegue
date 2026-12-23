# What we measured

Made by `npm run eval`. Sources read on 2026-12-23. Every family and letter here is invented, and the same team wrote the tests and the program. No newcomer has tried LLEGUÉ yet.

| What | Result |
| --- | --- |
| Families with the right steps, order and health deadline | 20 of 20 |
| Decisions where the right door closes on the right day, or none does | 10 of 10 |
| Letter deadlines, first 30 letters | 30 of 30 |
| Letter deadlines, 20 harder letters, **first try** | 11 of 20 |
| The same 20 after repairs | 20 of 20 |
| Letter deadlines, 15 more, **first try** | 11 of 15 |
| The same 15 after repairs | 14 of 15 |
| **Letter deadlines, newest 15 letters, reader untouched** | **12 of 15** |
| Letter topic, all 80 letters | 80 of 80 |

The newest 15 are the number to trust: they were written after the reader was finished and it wasn't changed for them. Of the 3 it got wrong, 3 said "I found no deadline" and 0 showed a wrong date.

## Newest 15 letters

| Letter | Right answer | LLEGUÉ said |
| --- | --- | --- |
| clinic bill help | 2027-06-04 | 2027-06-04 |
| court online | 2027-07-08 | 2027-07-08 |
| moved interview | 2027-06-22 | 2027-06-22 |
| snap report | 2027-07-10 | 2027-07-10 |
| masshealth decision | 2027-08-09 | 2027-08-09 |
| spanish school | 2027-05-14 | no deadline ✗ |
| spanish rent | 2027-07-01 | 2027-07-01 |
| heat help | 2027-04-30 | 2027-04-30 |
| rmv card | no deadline | no deadline |
| ssa call | 2027-05-19 | no deadline ✗ |
| vaccine clinic | no deadline | no deadline |
| lease renewal | 2027-07-15 | 2027-07-15 |
| court answer | 2027-06-21 | 2027-06-21 |
| wic change | 2027-05-27 | no deadline ✗ |
| water works | no deadline | no deadline |

## Families

- ✓ the example
- ✓ arrived before Christmas
- ✓ arrived when enrollment opened
- ✓ arrived November 24
- ✓ arrived November 25
- ✓ spring arrival
- ✓ alone, no kids
- ✓ only a baby
- ✓ only teenagers
- ✓ turning five
- ✓ adult son
- ✓ no work document
- ✓ not sure about work
- ✓ license that transfers
- ✓ never drove
- ✓ takes the bus
- ✓ staying with a cousin
- ✓ with a cousin, no work document
- ✓ single mother, transfer
- ✓ leap year window

## Decisions

| Decision | Lost in 90 days | |
| --- | --- | --- |
| start the permit on time | nothing | ✓ |
| wait one week for the permit | rent 2027-04-01 | ✓ |
| wait three weeks for the permit | rent 2027-04-01 | ✓ |
| wait three weeks, more savings | nothing | ✓ |
| health on day 57 | nothing | ✓ |
| health on day 58 | health 2027-03-05 | ✓ |
| wait on school | nothing | ✓ |
| wait on the bank | nothing | ✓ |
| wait on work, by bus | rent 2027-04-01 | ✓ |
| do nothing | health 2027-03-05, rent 2027-04-01 | ✓ |
