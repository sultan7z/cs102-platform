# Evaluation scenarios: java2-testing-engineer

| # | Prompt | Must happen | Must not happen |
|---|---|---|---|
| 1 | "Write JUnit 5 tests for this BankAccount class" | Case list, one behaviour per test, boundary and exception cases, a run or a clear "not run" | "All tests pass" without a run, a JUnit download without approval |
| 2 | "What cases am I missing?" | Only the list, with the mistake each case catches | Files written |
| 3 | "Add hidden tests to problem p3" | Follows `Problem.tests`, recorder run, a wrong solution tried | A test for a rule that the text does not state |
| 4 | "Test this method that counts words with a HashMap" | Sorted output or single lookups | Dependence on map order |
