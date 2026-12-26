# Repeating at the right time

`src/lib/review.ts`. Days are calendar days in Riyadh (UTC+3), so an answer at 23:59 and one at 00:01 are on different days.

## Three reasons to repeat

| Reason | When | Ends |
|---|---|---|
| Mistake | 1, 3, 7 and 14 days after it. From the third miss of one exercise: 1, 2, 5 and 10 | Right at the last step |
| Solved with help | 3 days later, from an empty file | Solved once without help |
| Check of what went well | 7, 14 and 30 days after the last practice of a concept. After 5 days when none of its code was solved alone | After three checks |

Rules for a mistake:

- Wrong starts over. Right too early changes nothing.
- Right with hints or with the solution does not go to the next step. This includes help of the same day or of the last 12 hours, also before an exam.
- Right after a longer break than the next step also passes that step, because it proves it.
- For code the last run of a day counts. Failed runs on the way are normal.
- A run of code that already passed is not an answer.

## Not too much

- At most 12 repeats on a day, at most 3 of them code and 3 of them checks.
- The rest is "waiting" and comes on the next days, the most useful first.
- Order: days overdue (up to 14), number of misses, and whether the next assessment covers it. Checks come last.
- After a long absence nothing is lost and nothing explodes: the first day still has 12.

If an assessment is at most 14 days away, repeats of its topics that would come later move to 2 days before it, once.

## Old schedules

The schedule is calculated from the answers, so it needs no migration. Old answers keep the old rule: a schedule that was finished stays finished. An open repeat can only leave earlier than before, or come back earlier after a third miss.

## Mistakes page

Every mistake shows what happened on each day, its kind when known, its concepts and the next date. The page also has the concepts with mistakes in at least two exercises, the kinds of mistakes, and the solved ones.

Tested in `src/lib/review.test.ts`: midnight, several answers on a day, missed days, 300 days of absence, finished old schedules, imported answers, daily limits.
