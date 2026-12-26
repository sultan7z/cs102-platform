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
