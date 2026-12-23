# LLEGUÉ

**Your first 90 days in the United States, before you live them.** Move one errand and watch what happens to your job, your pay and your rent.

![A family's 90 days. The license was moved three weeks. The job and the first pay slide with it, and the door for the April 1 rent is shut and red: $785 short.](docs/drag.png)

Built for [Amplify Your Ideas](https://builder.aws.com/build/hackathons/f6996585-e410-3e91-911c-cffaf779e7ae/amplify-your-ideas), Social Good. In Spanish and English.

## Try it in one minute

1. Drag **Permit** three weeks to the right, or press *wait 3 weeks for the license*. The job moves, the first pay moves, and the April 1 rent comes up **$785 short**.
2. Press *do nothing* and watch the doors close.
3. Press *find a job without driving*. Every door stays open.
4. Open **Letters** and pick one. It gives you the date, and the sentence it came from.

## Why

People who arrive get lists. A list doesn't tell you that waiting on a license costs you April's rent. The rules are public, but they're spread over many offices, mostly in English, and nobody shows how one step holds up the next.

The example family, with nothing going wrong, makes every deadline. Then we ran it 200 times with errands that take from a bit less to twice as long: it made every deadline in **15 of 200**. With a job they can reach without driving, at the same pay, **200 of 200**. That's the kind of thing a list can't tell you.

## What it does

| You | LLEGUÉ |
| --- | --- |
| Answer six questions, typing or speaking Spanish | Builds your 90 days. It never asks your name or immigration status |
| Move a step | Works out every day again: steps, deadlines and money |
| Take a photo of a letter in English | Reads it on your phone, says what it wants and finds the date |
| Stand at a counter | Speaks your sentence in English and tells you what the clerk asked for |
| Finish your plan | Puts it in your calendar, with reminders |

## What we measured

From [eval/REPORT.md](eval/REPORT.md), made by `npm run eval`:

- **20 of 20** invented families got the right steps, order and health insurance deadline.
- **10 of 10** decisions closed the right door on the right day.
- **11 of 15** new letters gave the right date, with the reader finished and untouched. On 3 it said it found no date. On 1 it showed a wrong one.

We wrote both the tests and the program. **No newly arrived family has used LLEGUÉ yet.**

## What's a rule and what's a guess

Deadlines come only from official pages, kept with their links in [`src/engine/rules.ts`](src/engine/rules.ts) and looked up on December 23, 2026. We worked from search extracts of those pages, so a person still has to read each one in full. How long an errand takes is our guess: the screen says so and lets you change it.

Looking the rules up again paid off:

- Men 18 to 25 no longer register themselves with Selective Service. That changed on **December 18, 2026**. Many guides still say 30 days.
- You don't need a Social Security number to open a bank account. Our own first plan had that wrong.
- Several universities say you have 30 days to get a license. We didn't find that on Mass.gov, so it isn't a deadline here.

## How it's built

React and TypeScript on **AWS Amplify Gen 3**, following the `aws-amplify` skill ([how we used it](docs/AGENT_TOOLKIT.md)). There's no server and no database. Letters are read by [Tesseract](https://github.com/naptha/tesseract.js) inside the browser. No language model is involved: plain code decides, so the same answers always give the same plan.

The browser's own speech service may send audio to its maker. The screen says so, and you can always type.

```
src/engine   rules with their sources, and the day-by-day simulator
src/letters  finds the topic and the date in a letter
src/voice    questions, counter phrases and spoken stories
src/ui       the screens
eval         families, decisions and letters we test with
```

```bash
npm ci
npm run dev     # open it
npm test        # rules, simulator, letters, speech
npm run eval    # writes eval/REPORT.md
npm run build && npm run look   # visits every page, desktop and phone, with an accessibility check
```

## Limits

- Massachusetts only. General information, not legal advice.
- It doesn't work out immigration deadlines, such as asylum. It sends people to legal aid.
- Federal holidays aren't skipped, so a deadline may show a day early, never late.
- The counter helper knows 18 common requests. For anything else it says it didn't understand.

MIT license.
