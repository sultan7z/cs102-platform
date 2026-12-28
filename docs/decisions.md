# Decisions

| # | Decision | Why | Price |
|---|---|---|---|
| 1 | Extend the app, no new framework | Everything important already works and is verified | - |
| 2 | Static, local-first, no backend (owner, not negotiable) | Privacy, free, works offline | No sync between devices. Export and import instead |
| 3 | AI tutor later: local rules or a model on the device | Decision 2 forbids sending student code | Weaker than a cloud model |
| 4 | Dashboard shows only what saved data supports | No invented numbers | No study time or retention yet |
| 5 | Week chart now, heatmaps and trends in Phase 6 | The roadmap says so | - |
| 6 | Existing exam screens improved now, stricter exam mode in Phase 5 | Same | - |
| 7 | Interface in Arabic and English. Exercises, code and exams stay English | The course and its exams are in English | Pages mix two directions |
| 8 | Topic and exercise titles stay English in Arabic | They are the terms of the course, and search finds them | - |
| 9 | English text is the key for translations | The code stays readable, and a test finds missing texts | Changing an English text also means changing the key |
| 10 | Plain CSS with tokens, no UI library | No dependency, full control over right-to-left | More own CSS |
| 11 | Settings like the theme are in IndexedDB, not localStorage | Owner's rule: IndexedDB only | The page is empty for a moment until the settings are read |
| 12 | Database and backup version stay at 1 | Old and new app can read each other | New fields must be optional |
| 13 | The 62.5% defect is documented by a test, not fixed in Phase 1 | The owner asked for it, Phase 2 redesigns the model | The recommendation is still too early for students who skip code |
| 14 | `java2-unit-testing` is now `java2-testing-engineer` | Name in the specification | - |
| 15 | Browser checks are a script with the installed Playwright | No new dependency without approval | Not in CI |
| 16 | The live site stays unchanged until the owner has looked | Owner's rule | - |
| 17 | Recovery copies are a second key in the `settings` store | Database version 1 stays, so an older copy of the app still works | Progress takes up to four times the space |
| 18 | Import refuses the whole file when one entry is wrong or unknown | A partial import loses data without a word | A backup of a newer app needs an updated app |
| 19 | A doubtful Java failure is not counted | A wrong mark for right code does more harm than a missing answer | A program that stops CheerpJ itself never gets a grade |
| 20 | Finished work and mastery are two numbers (replaces 13) | Nobody loses something they finished, and mastery can be strict | Two numbers need an explanation |
| 21 | Everything is calculated from the answers, nothing is stored | One truth, a better formula also corrects the past | Calculated again after each answer, see [performance.md](performance.md) |
| 22 | 90 concepts written by hand from the content | Topics are too coarse for advice | A new exercise needs an entry in the map. A test asks for it |
| 23 | Missing code counts as 0 in mastery, and is shown as "not tried" | Otherwise a student without code looks ready | A new student sees low numbers for some time |
| 24 | Rules and fixed ranks, no learned model | The reason can always be shown, and there is no data of other students | It does not improve by itself |
| 25 | Missing details of old answers stay unknown | Guessing would create wrong advice | Old progress has less certain numbers |
| 26 | At most 12 repeats on a day | After a break nobody should face a hundred | Some repeats come later than planned |
| 27 | Readiness without a practice exam leaves that part out, but shows it as missing | It is not a failure not to have taken one | The estimate rests on less |
| 28 | An old tab loses its last answer when progress was replaced elsewhere | Otherwise it would write old progress over the restored one | One answer |
| 29 | Database version stays 1, new keys in `settings` | The old app still works after a way back | `settings` holds more than settings |
| 30 | One rule for help in practice and exams, 12 hours or the same day for a fresh solution, 3 days until it is forgotten | A solution read before an exam is not own work, and midnight is no pause | Somebody who read a solution in the evening and knows it the next morning waits until later |
| 31 | A topic asks only for its own exercises | Nobody should need chapter 6 to finish chapter 4 | A concept can be mastered in its topic and still get better later |
| 32 | No mastery number under three different exercises | One question does not show a concept | 15 concepts stay without a number until there is more content |
| 33 | The help for an exam is noted at its end, in the exam | The drafts know only the first and the newest look, so later looks would hide it | One more optional field |
| 34 | Exams that older versions left without a grade get "unknown" where the drafts prove nothing | Guessing would invent evidence | Some of these answers never count as solved alone |
| 35 | A result of Java for progress that was replaced is dropped | It belongs to answers that are no longer there | Somebody who imports during a run must run it again |
| 36 | A tab that finds other progress loads the page again and never changes over by itself | Its screen can still hold old code, which it would then save into the new progress | Unsaved text in that tab is lost |
| 37 | Traces of the visualizer are recorded on JDK 8 under the debugger interface, not written by hand | A wrong arrow teaches something wrong, and the right output does not prove the steps | A recorder of its own to maintain, development only |
| 38 | Events, and a pure function that applies them, with a kept state every 32 events | Going back is exact, and small files stay readable in a diff | The engine must know every kind of event |
| 39 | The recorder refuses what it does not know | A gap is better than a guess | Some useful programs need another form |
| 40 | Strings are drawn in their variable | They never change, and arrows to them hide what matters | The page cannot teach `==` between strings |
| 41 | Below 1024 px one view at a time, no arrows | A small copy of the desktop is not readable. Labels connect instead | The student sees less at once |
| 42 | Predictions in the visualizer are not saved | Owner's rule for Phase 3.1. They are for thinking, not for marks | The advice does not learn from them |
| 43 | A caught exception is held by the running call until the next event | Java has it on the operand stack until the handler stores it. The same rule already existed for new objects and results, so recordings stay valid | One more label to explain |
| 44 | Live events: read the syntax tree of `javac`, change only the bytecode | A changed tree changed programs in three of four experiments. Bytecode alone knows no conditions and no left out variables. [instrumentation-comparison.md](instrumentation-comparison.md) | Two parts instead of one |
| 45 | The prototype is a folder outside `src/`, and the build does not know it | Nothing unfinished can reach a student, and the way Java runs stays as it is | It repeats the frame page and a small runner |
| 46 | A live trace is refused as soon as one thing in it is not certain | Same reason as 39. Also a program that JDK 8 runs without a problem can be refused | Free code of students will often be refused at first |
| 47 | The check for a field of `null` runs directly before the write, in the bytecode, and not for synthetic fields | Object and value were evaluated by then, once and in order. A check in the source or before the right side would change valid programs. An analysis of the data flow would find the same fields with much more code | It relies on `javac` 8, which the site ships |
| 48 | A difference that is known and not corrected is a program in the check that must differ | It cannot be forgotten, and its correction shows itself | The check needs a mark in two places |
| 49 | The check for a private method of `null` stands in the method, not at the call | One place covers calls, lambdas and method references, and no arguments have to be moved | It runs for every private call, also on `this` |
| 50 | Memory after a compile is corrected in four classes of `javac`, not by starting Java again | A new start needs the network and could take a working Java from a student who is offline. It would also need rules for exams and requests that wait | The site ships changed classes of OpenJDK, with a note next to them |
