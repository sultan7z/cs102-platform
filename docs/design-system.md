# Design system

## Idea

**The course is a program, and the student steps through it.** Topics are numbered lines in an editor. The amber pointer marks the line that runs next, as in a debugger. Assessments are breakpoints: the program stops there, ready or not.

The student meets the same signs again in the trace pages and in NetBeans. The idea lives in one component, `src/ui/Program.tsx`, used on Today, Path and Exams. Everything around it stays quiet.

## Colours have jobs

All in `src/styles/tokens.css`, light and dark together with `light-dark()`.

| Token | Job | Never for |
|---|---|---|
| `act` | Something to press | Decoration |
| `now` | Where you are, what is due today | Warnings |
| `done` | Right, finished | Buttons |
| `wrong` | Wrong answers, errors | Deadlines |
| `stop` | An assessment | Errors |
| `chart-*` | The two parts of a column in the week chart | Text |

Text has at least 4.5 to 1 contrast, borders of controls and marks at least 3 to 1. `src/styles/tokens.test.ts` calculates every pair in both themes. The chart colours also passed a check for colour-blind readers, and every column has its number. Colour is never the only sign: right and wrong also have a word or an icon.

## Type

| Use | Font |
|---|---|
| Headings, buttons | Familjen Grotesk (in the app, works offline) |
| Text, all Arabic | System font |
| Code and line numbers | System monospace |

Arabic has more line height, larger small text and no letter spacing. A paragraph follows its own language, not the one of the menus. No capitals for labels. From 1920 px the base size grows.

## Shape and space

- Panels 12 px, controls 8 px. Sections are separated by space and thin lines, not by boxes. Only the program has a surface.
- Buttons are at least 48 px high on the action bar. Nothing to press is lower than 24 px.
- Motion: only a progress bar that grows, and not when the device asks for reduced motion.

## Right to left

Logical properties only (`margin-inline-start`, not `margin-left`), except inside code. Back and next arrows turn around. Code, output, diagrams and exercises are always left to right. English words inside Arabic text are isolated, so punctuation stays in place.

## Progress, mastery and readiness

Three numbers with three looks, so that nobody mixes them up.

| Number | Look | Always with it |
|---|---|---|
| Finished | Green bar in five parts and a percentage | The word "finished" |
| Mastery | One bar, and a word such as "On the way" | The way to the reason, page Skills |
| Readiness | Bar in the colour of its word, on the exam page | "Not an expected grade", and what is missing |

"Needs work" is red text, "mastered" is green with a check. The others are quiet, because they are not bad. Details are closed at first, and one press opens the reason.

The next step is the only place in `now` colour on Today. In a study session the bar at the top shows the place, and Skip, Pause and End stay visible.

## The picture of the memory

- `now` colour means "changed in this step", as everywhere. It comes with an arrow sign and hidden words, never alone.
- Blue is a reference: the dot, the arrow, the label of the object. Selecting one makes its arrows thick.
- Stack on the left, heap on the right, in Arabic too, because the names and values in it are code.
- A dashed border means that nothing leads to the object. A dotted line means that a class of Java made it inside.
- A card is never narrower than the name of its object. When the space is too small, the picture scrolls inside its own panel and never the page.

## Words

- A button says what happens: "Read the lesson", "Run tests".
- The same thing has the same name everywhere.
- An empty screen says what will appear there and offers the next step.
- Numbers that are estimates say so.

## Files

`tokens` colours and sizes, `base` elements and buttons, `shell` navigation and dialogs, `program` the listing, `pages`, `exercise`, `workspace`. `visualizer` is loaded only with its page.
