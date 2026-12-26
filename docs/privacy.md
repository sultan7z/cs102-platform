# Privacy

**No student data leaves the device.** There is no account, no server of our own, no analytics, no advertising and no AI service.

| Question | Answer |
|---|---|
| What is saved | Answers, code of exercises, practice exams, study sessions, settings, points typed into the grade calculator, notes of the project page |
| Where | IndexedDB of this browser, database `cs102`. No cookies, no localStorage |
| Who can read it | Anybody who uses the same browser profile on the same device |
| What is never asked | Name, email, student number |
| Which servers are contacted | GitHub Pages delivers the app. CheerpJ's servers deliver Java when code runs for the first time. Both see an ordinary download with an IP address, and neither receives answers or code |
| Export | A file on the student's device, only after a click. The app sends it nowhere |

## One browser profile, one progress

The app has no login, so it can't tell two people apart. **Students who share a browser profile share their progress** and can see and change each other's data. Whoever shares a computer should use an own browser profile, or export the progress, and clear it. Settings says this too.

Two students on two devices, or in two browser profiles, never see anything of each other. The app has no ranking and no comparison, and nobody, also no instructor, can read the progress of somebody else.

## Data can be lost

Clearing browser data deletes the progress. Safari may remove data of websites that were not opened for some time. Recovery copies are in the same browser and do not protect against this. Only an export does.

## Checked

`npm run ui` checks that nothing is in cookies, localStorage or sessionStorage, that no other server is contacted before Java is needed, and that running code sends no request with content.
