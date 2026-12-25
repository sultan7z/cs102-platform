# Installing the skills

## Custom skills

Nothing to install. Claude Code finds them in `.claude/skills/` when it starts in this repository. If they were added during a session, start a new one.

## Official skills on your own computer

`.claude/settings.json` names the marketplace and the two plugins. That turns them on but does not download them. In Claude Code, inside the repository:

```text
/plugin marketplace add anthropics/skills
/plugin install example-skills@anthropic-agent-skills
/plugin install document-skills@anthropic-agent-skills
```

Choose project scope. From a terminal, the same with an explicit scope:

```bash
claude plugin marketplace add anthropics/skills --scope project
```

```bash
claude plugin install example-skills@anthropic-agent-skills --scope project
```

```bash
claude plugin install document-skills@anthropic-agent-skills --scope project
```

Check with `claude plugin list`. Both must show `Scope: project` and `enabled`.

## Official skills in a cloud session

According to the Claude Code documentation, read on 25 December 2026, a cloud session does **not** add marketplaces that a repository lists in its settings. The plugins of this session disappear with its container. To have them in every cloud session, add them to your account at `claude.ai/customize/plugins`, then start a new session. The custom skills need nothing, because they are in the repository.

## Tools the skills use

| Tool | Needed for | State in this container |
|---|---|---|
| JDK 8 | `npm run verify`, all Java checks | Added with `apt-get install openjdk-8-jdk-headless`. A new container does not have it |
| Node and `npm ci` | The app | Works |
| Node Playwright and Chromium | Browser checks | Already there |
| Python Playwright | Python examples in `webapp-testing` | Missing. Use Node Playwright |
| LibreOffice, pandoc, pdftoppm, Python document packages | Document skills | Already there |
| `pytesseract`, `pdf2image`, Tesseract | Scanned PDFs | Missing |
| `pptxgenjs`, `qpdf` | Creating slides, some PDF edits | Missing. Reading files does not need them |
| JUnit 5 | Running JUnit test classes | Missing. Needs approval |

## Updating

The marketplace follows the latest commit of `anthropics/skills`, so a later install can differ from the reviewed commit. After an update, compare the commit with [SKILLS_INVENTORY.md](SKILLS_INVENTORY.md) and repeat the checks in [SKILLS_VALIDATION.md](SKILLS_VALIDATION.md).

## Removing

```bash
claude plugin uninstall example-skills@anthropic-agent-skills --scope project
```

A custom skill is removed by deleting its folder. Then remove it from `CLAUDE.md` and the inventory.
