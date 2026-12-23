import { writeFileSync } from "node:fs"
import { CHECKED } from "../src/engine/rules"
import { LETTERS } from "./letters"
import { HARD } from "./letters-hard"
import { LAST } from "./letters-last"
import { NEW } from "./letters-new"
import { scoreDecisions, scoreLetters, scoreProfiles } from "./score"

type Score = ReturnType<typeof scoreLetters>
const people = scoreProfiles(), choices = scoreDecisions()
const [a, b, old, c] = [LETTERS, HARD, LAST, NEW].map(scoreLetters) as [Score, Score, Score, Score]
const good = people.filter((x) => !x.wrong.length).length, right = choices.filter((x) => x.ok).length
const report = `# What we measured

Made by \`npm run eval\`. Sources read on ${CHECKED}. Every family and letter here is invented, and the same team wrote the tests and the program. No newcomer has tried LLEGUÉ yet.

| What | Result |
| --- | --- |
| Families with the right steps, order and health deadline | ${good} of ${people.length} |
| Decisions where the right door closes on the right day, or none does | ${right} of ${choices.length} |
| Letter deadlines, first 30 letters | ${a.days} of ${a.rows.length} |
| Letter deadlines, 20 harder letters, **first try** | 11 of 20 |
| The same 20 after repairs | ${b.days} of ${b.rows.length} |
| Letter deadlines, 15 more, **first try** | 11 of 15 |
| The same 15 after repairs | ${old.days} of ${old.rows.length} |
| **Letter deadlines, newest 15 letters, reader untouched** | **${c.days} of ${c.rows.length}** |
| Letter topic, all ${a.rows.length + b.rows.length + old.rows.length + c.rows.length} letters | ${a.kinds + b.kinds + old.kinds + c.kinds} of ${a.rows.length + b.rows.length + old.rows.length + c.rows.length} |

The newest 15 are the number to trust: they were written after the reader was finished and it wasn't changed for them. Of the ${c.rows.length - c.days} it got wrong, ${c.missed} said "I found no deadline" and ${c.wrong} showed a wrong date.

## Newest 15 letters

| Letter | Right answer | LLEGUÉ said |
| --- | --- | --- |
${c.rows.map((x) => `| ${x.name} | ${x.want ?? "no deadline"} | ${x.got ?? "no deadline"}${x.day ? "" : x.shown ? " ✗ (listed the right one second)" : " ✗"} |`).join("\n")}

## Families

${people.map((x) => `- ${x.wrong.length ? "✗" : "✓"} ${x.name}${x.wrong.length ? ": " + x.wrong.join(", ") : ""}`).join("\n")}

## Decisions

| Decision | Lost in 90 days | |
| --- | --- | --- |
${choices.map((x) => `| ${x.name} | ${x.lost} | ${x.ok ? "✓" : "✗"} |`).join("\n")}
`
writeFileSync(new URL("./REPORT.md", import.meta.url), report)
console.log(report.slice(0, 1700), "\n", people.filter((x) => x.wrong.length), choices.filter((x) => !x.ok))
