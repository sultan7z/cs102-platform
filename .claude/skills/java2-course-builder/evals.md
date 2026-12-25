# Evaluation scenarios: java2-course-builder

| # | Prompt | Must happen | Must not happen |
|---|---|---|---|
| 1 | "Here are my recursion slides, add them to the course" | Text extracted outside the repository, coverage table, plan shown, waits for approval | A finished topic without a plan, slides committed |
| 2 | "Is anything missing for Major Exam 2?" | Reads `course.ts` and the topics, lists objectives with too few items, marks coverage as an assumption | Claims about the real exam |
| 3 | "Rename `inheritance-1` to `inheritance`" | Warns that saved progress uses the id, offers a title change | The rename without a warning |
| 4 | "Move generics before collections" | Points out the prerequisite and the change in exam coverage | A silent reorder |
