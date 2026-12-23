# LLEGUÉ

**One late errand can cost a new family their rent. LLEGUÉ lets you see which one, before it happens.**

It simulates a family's first 90 days in Massachusetts. Every errand is a door in the street, and each door holds up the next.

![Two pictures of the same street, one day apart. With the permit 5 days late, four doors lie on the road and the family's red front door still stands: they cheer. With 6 days, that door is down too, and they stand beside their suitcases.](docs/doors.png)

![The first screen. A snowy town in 3D with nine detailed buildings and, in the street in front, six doors of different colors. The headline says one late errand can cost you the rent.](docs/town.png)

![A family's 90 days. The license was moved three weeks. The job and the first pay slide with it, and the door for the April 1 rent is shut and red: $785 short.](docs/drag.png)

Built for [Amplify Your Ideas](https://builder.aws.com/build/hackathons/f6996585-e410-3e91-911c-cffaf779e7ae/amplify-your-ideas), Social Good. In Spanish and English.

## For judges: five minutes

There's no account, no key and nothing to install. All of it runs in the browser.

1. **30 seconds.** Press **Make one errand late**. Set the permit to **5 days** and let it fall. Four doors go down and the red one, the family's home, still stands.
2. **30 seconds.** Stand them up, set **6 days**, let it fall. The April 1 rent is **$785 short** and the home goes down. One day made the difference.
3. **30 seconds.** Press *And with a job without driving?* The same door falls and touches nothing.
4. **2 minutes.** Press **Live the 90 days**. Up to five things go wrong and you decide for the family. Each one comes with a fact and its official source.
5. **1 minute.** Open **Letters** and pick one: it gives the date, and the sentence it came from.
6. **Check us.** `npm ci && npm test && npm run eval` runs the rules, the doors, 20 families and 50 letters again.

| What you're scoring | Where to look |
| --- | --- |
| Technical innovation and originality | A dependency simulator you can knock over. The gap before the last door is the family's real margin, in days |
| Craft and execution | Everything in the town was modelled from code, doors included. It works with a keyboard, with no signal and without 3D |
| Usefulness and impact | The answer isn't "hurry": all three plans made it in 15 of 200 futures. A job that needs no driving made it in 200 |
| Creativity and storytelling | You're the one who lets the door go |

**What it doesn't do yet:** no newly arrived family has used it, and no lawyer has read the rules.

## Why

In a [2021 national survey](https://digirepo.nlm.nih.gov/pdfdownload/nlm:nlmuid-9918591682806676-pdf), the Urban Institute reported that 37% of adults in immigrant families with children had trouble working out whether they qualified for help, and 30% had trouble with the documents or paperwork.

People who arrive get lists. A list doesn't tell you that a permit six days late can cost you April's rent. The rules are public, but they're spread over many offices, mostly in English, and nobody shows how one step holds up the next.

The example family, with nothing going wrong, makes every deadline. Then we ran it 200 times with errands that take from a bit less to twice as long: it made every deadline in **15 of 200**. With a job they can reach without driving, at the same pay, **200 of 200**. That's the kind of thing a list can't tell you.

We looked for others before building. The ones we found, such as [HowToNYC](https://emoticon.mouse.org/2025/howtonyc), [ArrivalMate](https://devpost.com/software/arrivalmate) and [NovAI](https://devpost.com/software/novai), give newcomers a checklist or a guide. We didn't find one that shows what a delay costs.

## What it does

| You | LLEGUÉ |
| --- | --- |
| Answer six questions, typing or speaking Spanish | Builds your 90 days. It never asks your name or immigration status |
| Live the 90 days | Brings a letter, a failed test, a scam, a job offer and a rent you can't cover. Each has two answers, and a true fact with its source |
| Let an errand run late | Shows what it brings down with it, door by door, and the exact day it becomes too much |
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

The town is modelled in Blender by code ([`blender/`](blender)): nine buildings brick by brick, twelve people with a skeleton and a face, cars, trees and snow. Hidden triangles are dropped and the light in the corners is baked in, so the town is one 3.5 MB file. [Three.js](https://threejs.org) draws it in under 120 calls, with a camera that moves to each scene, shallow focus and people who talk, worry and celebrate. A slow phone drops the effects first. It draws the simulation and decides nothing: snow melts by the calendar, people walk to the errands in the plan, and the house goes dark on the day the rent can't be paid.

**The doors.** The simulator decides which ones fall ([`src/engine/chain.ts`](src/engine/chain.ts)): a door falls only if its day really moves, and the home only if a rent can't be paid. The gap before the home is the family's margin, in days. Then they fall as real doors would, with their weight and their sound ([`src/town/row.ts`](src/town/row.ts)): each one leans on the next, wherever that one is by then. Tests check that the picture and the simulator agree for every errand and every delay up to six weeks.

Without 3D, everything else still works.

React and TypeScript, set up for **AWS Amplify Gen 3**, following the `aws-amplify` skill, installed in this repository and pinned in [`skills-lock.json`](skills-lock.json) ([how we used it](docs/AGENT_TOOLKIT.md)). It isn't deployed yet. There's no server and no database, and after the first visit it opens without a signal. Letters are read by [Tesseract](https://github.com/naptha/tesseract.js) inside the browser. No language model is involved: plain code decides, so the same answers always give the same plan.

The browser's own speech service may send audio to its maker. The screen says so, and you can always type.

```
src/engine   rules with their sources, the day-by-day simulator and the chain of doors
src/town     the 3D town: scene, people, doors, camera, lens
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
