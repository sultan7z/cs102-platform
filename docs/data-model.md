# Data

IndexedDB database `cs102`, version 1, only in the student's browser. Nothing is in localStorage, cookies or on a server (`npm run ui` checks it).

| Store | Key | Content |
|---|---|---|
| `attempts` | Counter | `at`, `kind`, `topic`, `item`, `correct`, `given?`, `exam?`, and since Phase 2 the details in [learning-events.md](learning-events.md). Only added, never changed |
| `drafts` | `topic/item` | Code, opened hints, fingerprints of tried versions, `seen?` and `looked?` (solution opened first and last), `passed?` |
| `exams` | id | Preset, start, minutes, items with answers and scores, `finishedAt?` |
| `settings` | `main` | One object, see `Settings` in `src/lib/store.ts` |
| `settings` | `recovery` | At most 3 recovery copies: everything that an import, a restore or the update replaced |
| `settings` | `learning` | `version`, study sessions (the last 40), advice the student did not want, unknown parts of an imported file |
| `settings` | `epoch` | Changes when all progress is replaced. Protects against old tabs |

Progress, notebook and statistics are calculated from `attempts`. No total is stored, so a corrected formula also corrects the past.

## New in Phase 1

Optional fields in `settings`: `ui`, `theme`, `daily`, `codeSize`, `rail`, `panes`. A missing one means the default. `readSettings` drops impossible values from a changed file.

**The database version and the backup format did not change.** So no migration was needed, and both directions work:

| Case | Result |
|---|---|
| Old progress in the browser, new app opens it | PASS, all stores identical before and after |
| Backup of the old app into the new app | PASS, `src/lib/store.test.ts` |
| Backup of the new app into the old app | PASS, 81 answers |
| Damaged file | Refused before the database is touched |

`src/lib/backup-v1.json` is such an old backup. Its data is invented.

## New in Phase 2

Optional details of an answer, the keys `learning` and `epoch`, and in `main` the optional fields `minutes` (length of a session) and `custom` (own assessments). How old data is updated: [data-migration.md](data-migration.md).

Mastery, repeats, advice and readiness are calculated and never saved.

## New in Phase 2.1

`hinted` in answers and drafts: when a hint was opened last. Optional, no migration. Older versions of the app ignore it.

## New in Phase 2.1.1

`help` in the problems of an exam: the help that was known at its end. `graded` in an answer: when it was saved, if that was later. Both are optional, without a migration. Older versions accept them and ignore them.

## Backup file

JSON with `format: "cs102-progress"`, `version: 1`, `savedAt`, `attempts`, `drafts`, `exams`, `settings` and, when used, `learning`. It never contains the recovery copies.

## Import

1. `readBackup` in `src/lib/backup.ts` checks the whole file as soon as it is chosen: types, ranges, dates, unique ids, links between answers, drafts and exams, and that every topic, item, assessment and grade part exists. It names the first wrong place, such as `settings.presets.quiz-1.covers`.
2. A preview compares answers, saved code and exams on the device with the file, and shows its date.
3. After the confirmation, `replaceWith` in `src/lib/store.ts` reads the current data, saves it as a recovery copy and writes the new data, **all in one transaction**. If the copy or anything else can't be saved, the browser keeps the old data. Without IndexedDB nothing is replaced.
4. Each replacement gets a new number (`epoch`). Other tabs load again, see [data-migration.md](data-migration.md#two-tabs), and results of Java that were still on their way are dropped, see [learning-events.md](learning-events.md).
5. "Restore previous progress" uses the same function, so the way back also makes a copy and can be undone.

What older backups may lack (`savedAt`, `grades`, `goal`, `plan`, display settings) and unknown extra fields are accepted. Unknown parts of the file are kept and are in the next export again. An unknown topic or item is refused, because the file would lose data without a word.

Reading is just as careful: `readSettings` drops impossible settings, and saved answers, drafts or exams that can't be read are left out of the pages, counted in Settings and never deleted. This also repairs a browser where an earlier version already accepted a damaged file. What that import replaced can't be brought back, because no copy existed.

The copies are a second key in an existing store and not a new store, so the database stays at version 1 and an older copy of the app still opens it. They are in the same browser: they do not protect against cleared browser data. Only an export does.

## Rules for the next migration

1. New fields are optional. Ids of topics and items never change.
2. A new store needs database version 2 with an `upgrade` step that only adds, and handling of `blocked` for a second open tab.
3. The importer must still read version 1. Keep `backup-v1.json` and its test forever.
4. Save a copy before a change that cannot be reversed.
5. An old copy of the app cannot open a newer database. Decide this before a release, not after.
