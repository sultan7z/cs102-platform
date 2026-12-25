# Test formats

## Case table

```markdown
| # | Input | Expected | Catches | Shown |
|---|---|---|---|---|
| 1 | [tea, coffee, juice], 5 | 2 | - | visible |
| 2 | [juice], 5 | 1 | `>` instead of `>=` | hidden |
| 3 | [], 5 | 0 | crash on an empty list | hidden |
```

## App tests

`Problem.tests` holds small programs. The recorder runs them on the reference solution and saves the output. The app runs them on the student's code and compares.

```ts
tests: [
  { name: 'Counts words with at least 5 letters', code: java`
ArrayList<String> words = new ArrayList<>(Arrays.asList("tea", "coffee", "juice"));
System.out.println(Main.countLong(words, 5));
` },
  { name: 'An empty list gives 0', code: java`
System.out.println(Main.countLong(new ArrayList<String>(), 5));
` },
]
```

- `java.util.*` is already imported, and `main` already declares `throws Exception`.
- Each test must print something.
- After `npm run record -- <topic>`, compare the recorded output with your own expected values.
- `stdin` gives input for `Scanner` exercises.
- Exceptions: catch in the test and print the type, such as `IllegalArgumentException`. Print the message only if the text demands it.

## JUnit 5 class

```java
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class AccountTest {
    @Test
    @DisplayName("Withdrawing the whole balance leaves 0")
    void withdrawWholeBalance() {
        Account account = new Account(100);

        account.withdraw(100);

        assertEquals(0, account.getBalance());
    }

    @Test
    @DisplayName("Withdrawing too much throws and changes nothing")
    void withdrawTooMuch() {
        Account account = new Account(100);

        assertThrows(IllegalArgumentException.class,
                () -> account.withdraw(101));
        assertEquals(100, account.getBalance());
    }
}
```

Order in each test: prepare, act, check. `assertEquals` takes the expected value first. Use `assertEquals(expected, actual, 1e-9)` for `double`. Use `@ParameterizedTest` only when the user's setup includes `junit-jupiter-params`.

Once JUnit is approved, take a 5.x version of `junit-platform-console-standalone` from Maven Central, keep it out of the repository, and record the version and checksum in `docs/SKILLS_VALIDATION.md`.
