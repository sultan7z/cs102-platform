# Curriculum map

Order, weeks and weights come from the syllabus (`content/course.ts`). Which topics an exam covers is an **assumption**: every topic scheduled before it.

| # | Topic | Builds on | Week | Questions | Traces | Bugs | Problems |
|---|---|---|---|---|---|---|---|
| 1 | CS101 review | - | 1 | 10 | 5 | 4 | 8 |
| 2 | 2D arrays | 1 | 2 | 10 | 5 | 4 | 8 |
| 3 | Class design I | 1 | 3 | 10 | 5 | 4 | 8 |
| 4 | Class design II | 3 | 4 | 10 | 5 | 4 | 8 |
| 5 | Inheritance I | 4 | 5 | 10 | 5 | 4 | 8 |
| 6 | Inheritance II | 5 | 6-7 | 10 | 5 | 4 | 8 |
| 7 | Polymorphism and interfaces | 6 | 8 | 10 | 5 | 4 | 8 |
| 8 | Collections | 7 | 9-11 | 13 | 6 | 5 | 10 |
| 9 | Generics | 8 | 12-13 | 10 | 5 | 4 | 8 |
| 10 | Exceptions, files and lambdas | 5, 8 | Not in the weekly schedule | 10 | 5 | 5 | 9 |

Questions include the three checkpoints of each lesson. Learning goals of each topic: `content/guide-to-topics.ts`. Concepts and concepts with few exercises: [concept-taxonomy.md](concept-taxonomy.md).

## Quiz 1 gaps

Quiz 1 is on 6 January 2027. Assumed topics: 1 to 4. A search of every lesson, question, trace, bug and problem found these gaps. They are gaps in *practice*, not a claim about what the quiz contains.

| Priority | Missing | Now | Suggested |
|---|---|---|---|
| High | Overload selection with widening and boxing (`f(int)`, `f(double)`, `f(Integer)`) | Trace `cs101-review/t3` has `int` against `int[]`, question `class-design-1/q4` has constructors | 1 question, 1 trace |
| High | Comparing `protected` and no modifier with `private` and `public` | Topic 4 explains four levels but asks only about `private` (`c2`, `q2`, `q6`) | 1 table question, 1 bug |
| High | `equals(Object)` in a class of your own | Only `String.equals` | Decide with the instructor: topic 4 or 5 |
| Medium | `final` fields and variables | Only inside solutions | 1 bug, 1 question |
| Medium | `switch` with a missing `break` | Nothing | 1 trace |
| Medium | `int` overflow and `long` | Nothing | 1 question |
| Medium | `char` arithmetic (`'a' + 1`) | Nothing | 1 question |
| Medium | `while`, `Scanner`, `printf` | Only in problems | 1 trace each for `while` and `printf` |
| Low | `do-while` | Nothing | 1 trace |
| Low | Ternary operator | One solution (`class-design-1/p8`) | 1 trace |
| Low | `%` as a question | Traces, bugs and problems | 1 question |

Covered well: `this(...)` (`class-design-2` q1, t2, p3) and static fields.

New items need new ids, output from `npm run record`, and an explanation in both languages. Ask the instructor about coverage first. That answer is worth more than all of these guesses.
