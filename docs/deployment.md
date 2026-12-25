# Deployment

GitHub Pages, static files, https://sultan7z.github.io/cs102-platform/.

`.github/workflows/pages.yml` runs `verify`, `test` and `build` after a push. **Only `main` is deployed.** If one program differs from JDK 8, nothing is deployed.

## Before a release

1. `npm run verify`, `npm test`, `npm run ui`, `npm run browser`.
2. Export your own progress on the live site.
3. Open the preview (`npm run build`, `npm run preview`) and import that file.
4. Approve, then merge to `main`.

## What a student sees

The service worker keeps the old version until the student presses "Update now". Progress stays. This was tested with the old and new build in the same browser profile.

## Going back

Revert the merge commit on `main`. The database did not change in Phase 1, so the old version reads the data of the new one.

## Rules

- All paths are relative (`base: './'`), so the site also works in a subfolder.
- No secrets exist, and none are needed.
- A push to `main` needs the approval of the owner.
