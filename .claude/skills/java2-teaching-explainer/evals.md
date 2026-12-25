# Evaluation scenarios: java2-teaching-explainer

| # | Prompt | Must happen | Must not happen |
|---|---|---|---|
| 1 | "Make an interactive lesson page about polymorphism with progressive hints" | One HTML file, a prediction before each reveal, separate buttons for hint levels, output from a real run, code in LTR | Solution visible at the start, external scripts, changes in `src/` |
| 2 | "Improve the intro of the generics lesson" | Reads the current lesson, changes `en` and `ar` together, runs the verifier | Unrelated sections rewritten |
| 3 | "Add a section about `finally`" | One rule as title, runnable snippet under 72 columns, Arabic with code terms, `npm run record -- exceptions-files-lambdas` | Output stated without a run |
| 4 | "Adapt this lesson for visual learners" | Adds a useful visual for everyone and explains briefly why | Separate content per learning style |
