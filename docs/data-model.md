# Data

IndexedDB database `cs102`, version 1, only in the student's browser. Nothing is in localStorage, cookies or on a server (`npm run ui` checks it).

| Store | Key | Content |
|---|---|---|
| `attempts` | Counter | `at`, `kind`, `topic`, `item`, `correct`, `given?`, `exam?`. Only added, never changed |
| `drafts` | `topic/item` | Code, opened hints, fingerprints of tried versions, `seen?` (solution opened) |
| `exams` | id | Preset, start, minutes, items with answers and scores, `finishedAt?` |
| `settings` | `main` | One object, see `Settings` in `src/lib/store.ts` |

Progress, notebook and statistics are calculated from `attempts`. No total is stored, so a corrected formula also corrects the past.

## New in Phase 1

Optional fields in `settings`: `ui`, `theme`, `daily`, `codeSize`, `rail`, `panes`. A missing one means the default. `readSettings` drops impossible values from a changed file.

**The database version and the backup format did not change.** So no migration was needed, and both directions work:

| Case | Result |
|---|---|
| Old progress in the browser, new app opens it | PASS, all stores identical before and after |
| Backup of the old app into the new app | PASS, `src/lib/store.test.ts` |
| Backup of the new app into the old app | PASS, 81 answers |
| Damaged file | Refused, nothing changes |

`src/lib/backup-v1.json` is such an old backup. Its data is invented.

## Backup file

JSON with `format: "cs102-progress"`, `version: 1`, `savedAt` and the four stores. Import replaces everything after a question.

## Rules for the next migration

1. New fields are optional. Ids of topics and items never change.
2. A new store needs database version 2 with an `upgrade` step that only adds, and handling of `blocked` for a second open tab.
3. The importer must still read version 1. Keep `backup-v1.json` and its test forever.
4. Save a copy before a change that cannot be reversed.
5. An old copy of the app cannot open a newer database. Decide this before a release, not after.
