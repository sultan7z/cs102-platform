# Tests

| Command | Checks | Needs |
|---|---|---|
| `npm test` | Pure functions, backups and recovery copies, failures of Java with a stand-in for its iframe, search, every Arabic text, contrast of both themes | Nothing |
| `npm run build` | Types and build | Nothing |
| `npm run verify` | 1501 programs of the course against their recorded output | JDK 8 |
| `npm run ui` | The built app in Chromium: 16 screens in 8 sizes, both languages, both themes, empty and with progress. Then keyboard, exam after a reload, backups in the real IndexedDB, damaged settings, lost Java, failed download, offline, panes, and real Java | Playwright, network for Java |
| `npm run browser` | `javac` and Java in the browser against JDK 8 | JDK 8, Playwright, network |

`npm run ui` looks for sideways scrolling, controls outside the screen, cut button text and topic titles, controls without a name, targets below 24 px, wrong direction and errors in the console. `ONLY=panes npm run ui` runs one part, `JAVA=0` skips the CheerpJ download, `SHOTS=<folder>` saves a picture of every screen.

These checks do not see whether a page is *good*. After a visible change, look at the pictures at 390 and 1440 px, in both languages.

`src/lib/store.test.ts` and `src/lib/backup.test.ts` contain the damaged backup of the independent review. The browser check repeats it and compares the whole database before and after.

## Rules

- Do not weaken or delete a test to get a green result.
- A known defect gets a test that describes it, with the phase that will fix it.
- A new interface text without Arabic fails `npm test`.
- Report PASS, FAIL, PARTIAL, BLOCKED or NOT TESTED, and only what really ran.

## Not covered

Safari and Firefox, real phones, screen readers, printing. CI runs `verify`, `test` and `build`. It does not run the browser checks, because Playwright is not a dependency of the project.
