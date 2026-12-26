# From Phase 1.1 to Phase 2

The database stays at version 1 and the backup format stays at version 1. New data are optional fields and two new keys in the existing store `settings`: `learning` and `epoch`. So an old copy of the app still opens the database.

## The update

`migrate` in `src/lib/store.ts` runs once, when the key `learning` does not exist yet. In **one transaction** it

1. saves everything as a recovery copy, "Saved before the update",
2. adds to old answers only what the saved code proves, see [learning-events.md](learning-events.md),
3. writes an empty `learning`.

If anything fails, the browser takes back the whole transaction. Nothing changed, the app works with the old data, and the next start tries again. An empty device gets no copy.

What changes for the student: the finished percentage is the same as before. New is the mastery next to it. It can be much lower, because it asks for own code.

## Both directions

| Case | Result |
|---|---|
| Database of Phase 1.1, new app | PASS. All 81 answers, 11 programs, 1 exam and the settings are the same. `npm run ui` |
| Update can't be saved | PASS. Nothing changed, the second start works. `npm run ui`, `src/lib/store.test.ts` |
| Backup of Phase 1.1 or older, new app | PASS. `backup-v1.json` |
| Back to the old app with the new database | PASS. All answers are there. Checked with the build of `d3a9e4a` |
| Then the new app again | PASS. The answer from the old app was added, without details |
| Backup of the new app, old app | PASS. 81 answers. The old app ignores sessions and details |
| Backup from a future version | Refused, when its format version is higher. Unknown parts of version 1 are kept and exported again |
| Sessions of a future version in the database | Not shown and not overwritten |

## Way back

Three ways, from simple to complete: publish the old build again, "Restore previous progress" in Settings, or import an exported file. Export before the update is still the best protection, because recovery copies are in the same browser.

## Two tabs

Every import and every restore writes a new `epoch`. Each save checks it in the same transaction. A tab with old progress can therefore not write over restored progress, not even when it slept and heard nothing. It loads again instead. The one answer that was just given in the old tab is lost then, on purpose.

Tabs tell each other about new answers and about replacements with `BroadcastChannel`, which stays inside the browser. A tab listens before it reads anything, and once it knows that its progress is old, only loading the page again ends that.

`load` in `src/lib/store.ts` reads all stores and the `epoch` in one transaction, so a page always shows one progress and its number. It shows nothing that is older than what the page already has. A page that is open and finds another `epoch` loads again, because its screen can still hold old code.

An export reads everything again first. Without `BroadcastChannel` an old tab therefore notices a replacement when it saves, exports or is loaded again. Until then it shows the complete old progress. There is no polling.

## Rules for the next migration

See [data-model.md](data-model.md).
