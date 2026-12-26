# Exam readiness

`src/lib/readiness.ts`. For Quiz 1, Major Exam 1, Quiz 2, Major Exam 2, the final exam and assessments the student added.

It says how prepared the **practice in this app** shows somebody to be. It is not an expected grade and not a chance of passing. The page says this next to the number.

## Calculation

| Part | Share | Value |
|---|---|---|
| Mastery | 35% | Average of the covered topics |
| Code alone | 25% | Average of the covered topics, 0 while nobody knows it. Solutions that were read shortly before an exam do not count here, although the marks of the exam do. Left out when the assessment has no code |
| Coverage | 15% | Finished work |
| Kept after a pause | 10% | Average of the covered topics, 0 while it is not measured |
| Practice exams | 10% | Average of the last 3 of this assessment in 45 days. Left out when there is none |
| Recent practice | 5% | Share of topics with practice in the last 14 days |

A part that is left out gives its share to the others. A covered topic without any work counts as 0.

| Word | Estimate |
|---|---|
| At the beginning | Under 40% |
| Building up | From 40% |
| Well prepared | From 70%, **and** own code in it, **and** no untouched topic, **and** at least some evidence for each topic |

Shares and limits are design decisions, not measurements.

Example, student C (strong theory, weak code): mastery 45, code 0, coverage 54, kept not measured, no practice exam, recent 75. `(0.35 × 45 + 0.25 × 0 + 0.15 × 54 + 0.10 × 0 + 0.05 × 75) / 0.9 = 31%`, "at the beginning". The page lists what is missing: one topic without work, no code alone, nothing after a pause, no practice exam, little evidence.

## Shown with every estimate

Strongest and weakest topic, each part with its value or "not measured", what is missing, and how sure the app is. The topic with the least evidence decides how sure it is.

## Facts and assumptions

| Known from the syllabus | Assumed |
|---|---|
| Dates and weights of the assessments | Which topics each one covers: every topic scheduled before it |
| 90 minutes for the major exams | Number and kinds of questions, length of the quizzes |

The app marks the assumed format on every exam and lets the student change it. Then the estimate uses the changed topics. Nobody asked an instructor, so nothing here is an official requirement.
