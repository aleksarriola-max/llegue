# LLEGUÉ

**Your first 90 days in the United States, before you live them.** Live them with their surprises, or move one errand and watch what happens to your job, your pay and your rent.

![A snowy street in 3D with nine detailed buildings: a triple-decker house, a market, a legal aid office, the registry, a bakery, a school, a health center, a bank and a Social Security office. The family stands by their porch. A button says live the 90 days.](docs/town.png)

![A family's 90 days. The license was moved three weeks. The job and the first pay slide with it, and the door for the April 1 rent is shut and red: $785 short.](docs/drag.png)

Built for [Amplify Your Ideas](https://builder.aws.com/build/hackathons/f6996585-e410-3e91-911c-cffaf779e7ae/amplify-your-ideas), Social Good. In Spanish and English.

## Try it in one minute

1. Press **Live the 90 days**. Five things go wrong, one at a time, and you decide for the family. At the end you see where your path ranks among every way it could have gone.
2. Below the town, drag **Permit** three weeks to the right, or press *wait 3 weeks for the license*. The job moves, the first pay moves, and the April 1 rent comes up **$785 short**.
3. Press *do nothing* and watch the doors close.
4. Press *find a job without driving*. Next to the result, the 200 small doors go from 15 open to 200.
5. Open **Letters** and pick one. It gives you the date, and the sentence it came from.

## Why

In a [2021 national survey](https://digirepo.nlm.nih.gov/pdfdownload/nlm:nlmuid-9918591682806676-pdf), the Urban Institute reported that 37% of adults in immigrant families with children had trouble working out whether they qualified for help, and 30% had trouble with the documents or paperwork.

People who arrive get lists. A list doesn't tell you that waiting on a license costs you April's rent. The rules are public, but they're spread over many offices, mostly in English, and nobody shows how one step holds up the next.

The example family, with nothing going wrong, makes every deadline. Then we ran it 200 times with errands that take from a bit less to twice as long: it made every deadline in **15 of 200**. With a job they can reach without driving, at the same pay, **200 of 200**. That's the kind of thing a list can't tell you.

We looked for others before building. The ones we found, such as [HowToNYC](https://emoticon.mouse.org/2025/howtonyc), [ArrivalMate](https://devpost.com/software/arrivalmate) and [NovAI](https://devpost.com/software/novai), give newcomers a checklist or a guide. We didn't find one that shows what a delay costs.

## What it does

| You | LLEGUÉ |
| --- | --- |
| Answer six questions, typing or speaking Spanish | Builds your 90 days. It never asks your name or immigration status |
| Live the 90 days | Brings a letter, a failed test, a scam, a job offer and a rent you can't cover. Each has two answers, and a true fact with its source |
| Move a step | Works out every day again: steps, deadlines and money |
| Take a photo of a letter in English | Reads it on your phone, says what it wants and finds the date |
| Stand at a counter | Speaks your sentence in English and tells you what the clerk asked for |
| Finish your plan | Puts it in your calendar, with reminders |

## What we measured

From [eval/REPORT.md](eval/REPORT.md), made by `npm run eval`:

- **20 of 20** invented families got the right steps, order and health insurance deadline.
- **10 of 10** decisions closed the right door on the right day.
- **12 of 15** new letters gave the right date, with the reader finished and untouched. On the other 3 it said it found no date. It never showed a wrong one. Two earlier sets got 11 of 20 and 11 of 15 on the first try, and we kept those results too.

We wrote both the tests and the program. **No newly arrived family has used LLEGUÉ yet.**

## What's a rule and what's a guess

Deadlines come only from official pages, kept with their links in [`src/engine/rules.ts`](src/engine/rules.ts) and read on December 23, 2026, in copies saved that month. Two were read only in extracts: the open enrollment news and the license fees. No lawyer or caseworker has reviewed them yet. How long an errand takes is our guess: the screen says so and lets you change it.

Reading the rules in full paid off:

- Men 18 to 25 no longer register themselves with Selective Service. That changed on **December 18, 2026**. Many guides still say 30 days.
- A landlord must give you a list of existing damage within 10 days, and you have 15 to return it. Miss that and you may pay for someone else's broken window.
- You don't need a Social Security number to open a bank account. Our own first plan had that wrong.
- Several universities say you have 30 days to get a license. We didn't find that on Mass.gov, so it isn't a deadline here.

## How it's built

```mermaid
flowchart LR
  A[Six questions, typed or spoken] --> S[Simulator, day by day]
  R[Rules with official links] --> S
  L[Photo of a letter] --> T[Text, read on the phone] --> D[Date and its sentence] --> S
  S --> P[90 days, doors and money]
  S --> F[200 unlucky futures]
  P --> C[Phone calendar]
```

The town is modelled in Blender by code ([`blender/`](blender)): nine buildings brick by brick, twelve people with a skeleton and a face, cars, trees and snow. Hidden triangles are dropped and the light in the corners is baked in, so the whole thing is one 3.5 MB file. [Three.js](https://threejs.org) draws it in under 100 calls, with a camera that moves to each scene, shallow focus and people who talk, worry and celebrate. A slow phone drops the effects first. It draws the simulation and decides nothing: snow melts by the calendar, people walk to the errands in the plan, and the house goes dark on the day the rent can't be paid. **200 lanterns.** Press *See 200 futures*. The family lights a paper lantern with their own silhouettes painted on it, and 200 follow: the same people, with appointments that run early or late. Together they draw a house in the sky. The ones that miss a deadline go out and fall at the door that closed, and the house breaks. With the driving job 15 reach day 90; with a job that needs no driving, all 200 do. Tap any lantern to read what ran late, when the first pay came and how much was missing. Same plan, same picture, every time.

![The town at night, twice. First, 200 paper lanterns draw a complete house in the sky. Then only 15 are left, faint dots mark the gaps, and the rest lie unlit at the family's door.](docs/futures.png)

Without 3D, everything else still works.

React and TypeScript, set up for **AWS Amplify Gen 3**, following the `aws-amplify` skill ([how we used it](docs/AGENT_TOOLKIT.md)). It isn't deployed yet. There's no server and no database, and after the first visit it opens without a signal. Letters are read by [Tesseract](https://github.com/naptha/tesseract.js) inside the browser. No language model is involved: plain code decides, so the same answers always give the same plan.

The browser's own speech service may send audio to its maker. The screen says so, and you can always type.

```
src/engine   rules with their sources, and the day-by-day simulator
src/town     the 3D town: scene, people, camera, lens
blender      the models, and build.sh to rebuild them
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
- The surprises and their dollar amounts are invented. The rules beside them are not.
- The counter helper knows 18 common requests. For anything else it says it didn't understand.

MIT license.
