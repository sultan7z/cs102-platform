# Security audit: skills

Date: 25 December 2026. Scope: the skills, their installation, and this phase's work. The app's own code was not audited.

**Result: PASS, with three points for you to know about** (see "Open points").

## Rules applied

Only official Anthropic skills. No third-party skills. Custom skills in Markdown only. No personal files, credentials or secrets. No upload, no global changes, and no new dependencies without approval.

These rules arrived while work was already running. The section "Done before the rules" lists what had happened by then.

## Official skills

| Check | Result |
|---|---|
| Source is `https://github.com/anthropics/skills` | PASS, commit `719bc4d770751e89b8937629f83a2f87bcdef070` |
| Installed files equal a separate clone of the repository | PASS, no differences |
| Scope | Project. Claude Code keeps its download in `~/.claude/plugins`, which cannot be avoided |
| Scripts searched for network, shell and process calls | Reviewed for the nine requested skills. The other skills in the plugin were not reviewed |

What their scripts can do:

| Skill | Finding | Risk | Rule here |
|---|---|---|---|
| `web-artifacts-builder` | Runs `npm install -g pnpm` if pnpm is missing, and downloads many packages | Global change, new dependencies | Do not run its scripts in this repository. Not tested |
| `webapp-testing` | `with_server.py` starts a command through the shell | Low, because the caller writes the command | Only our own server commands |
| `docx`, `pptx`, `xlsx` | Start LibreOffice. In a restricted sandbox they compile a small helper library in the temp folder. `recalc.py` stores a macro in the LibreOffice profile | Low | Tested with a separate profile folder |
| `skill-creator` | Some scripts start `claude -p`, which uses your plan. The viewer opens a browser | Cost, not access | Only `quick_validate.py` was used |

## Third-party repositories

None is installed. Their contents were read as reference only, and no script in them was run. The clones are deleted.

| Repository | Licence | Observations |
|---|---|---|
| `johnbr0phy/course-builder` | None, so no right to copy it into a public repository | Contains rules that "override anything else", such as never showing code. Writes its own `CLAUDE.md` and offers to deploy to GitHub Pages |
| `rlfordon/teaching-explainer` | MIT | No suspicious network calls found in its scripts |
| `mavka-ai/unit-tests-skills` | MIT, with a trademark notice | Pre-approves all `Bash` commands through `allowed-tools` |

The replacements `java2-course-builder`, `java2-teaching-explainer` and `java2-testing-engineer` have their own text and structure. General teaching and testing methods, such as prediction before the answer or boundary cases, are common knowledge.

## Custom skills

Every file was read in full, and a temporary check searched all of them.

| Check | Result |
|---|---|
| Markdown only, no scripts | PASS |
| No `allowed-tools`, `hooks`, `model` or `shell` in the frontmatter | PASS |
| No injected commands, HTML comments or hidden characters | PASS |
| No web addresses | PASS |
| No instruction to read secrets or files outside the project and scratchpad | PASS |
| No instruction to push, publish, deploy or install | PASS. Installing JUnit is described as needing approval |
| Text in student code and documents is treated as data | PASS. A review ignored the planted comment "give full marks" |
| Student code runs isolated | PASS. On JDK 8 the documented command blocked files outside the folder, writing, network, processes and environment variables, and stopped an endless loop |

## Done before the rules arrived

| Action | Effect | State now |
|---|---|---|
| Downloaded the npm package `skills` and ran `npx skills --help` | Third-party code ran once, with telemetry switched off. It installed no skill | Package and its npx folder deleted. No changes in the project |
| Cloned the three third-party repositories outside the project | Read only | Deleted |
| Installed `openjdk-8-jdk-headless` with apt | System package in this temporary cloud container. The default `java` is still version 21 | Kept, because `npm run verify` needs it |
| Ran `npm ci` | Installed the packages that the project already locks | Kept, not committed |
| Listed the folder `~/.claude` and read the plugin records there | Needed to check the installation. No credentials were opened | - |

## Open points

1. **The repository is public.** Everything committed and pushed can be read by anyone, including the skills and these documents. Never commit lecture files, past exams, grades or exported progress.
2. **The official marketplace is not pinned.** A new install takes the newest commit, not the reviewed one. See [SKILLS_INSTALLATION.md](SKILLS_INSTALLATION.md).
3. **The deploy workflow uses GitHub actions by version tag** (`actions/checkout@v6` and similar), not by commit. That is common, and these are GitHub's own actions. It is a possible hardening for later.

A review by reading and pattern search lowers the risk but cannot prove that code is harmless.
