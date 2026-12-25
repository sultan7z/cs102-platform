# Running student code safely

Read the code first. These limits reduce the damage of a mistake. They are not a reason to run code that is clearly hostile.

Work in a new, empty folder in the session scratchpad, never in the repository. Compile with an empty environment, so that the program cannot see variables of the session:

```bash
env -i /usr/lib/jvm/java-8-openjdk-amd64/bin/javac -encoding UTF-8 *.java
```

Run with a time limit, a memory limit and the Java 8 security manager:

```bash
env -i timeout 10 /usr/lib/jvm/java-8-openjdk-amd64/bin/java -Xmx256m -Djava.security.manager -cp . Main
```

Checked on JDK 8u514 on 25 December 2026: the default policy blocks reading outside the folder, writing, environment variables, starting processes, network connections, `setAccessible` and switching the manager off. `Scanner` on standard input works. Exit code 124 means that the time limit stopped the program.

**Tasks about files** need write access, which the default policy blocks. Read the code again and check that every path is a plain file name. Then run the same command without `-Djava.security.manager`. If a path is absolute or contains `..`, do not run it.

**Tests with reflection**: `getDeclaredFields` works on the student's classes, `setAccessible` does not. The app's own tests do not need `setAccessible`.

**Course problems**: the app's harness (`scripts/jdk.ts`) has a time limit but no security manager. Use it for content you wrote, and the commands above for code from others.

This setup is for reviews on a development machine. A server that runs code from strangers needs separate isolation, such as a container without network. Newer Java versions removed the security manager.
