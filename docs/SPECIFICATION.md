# JavaLab specification

The technical and educational requirements of the project. Decisions about conflicts between them are in [decisions.md](decisions.md), the state of each phase is in [development-roadmap.md](development-roadmap.md). Numbers about the content describe the start of the project.

## Architecture requirement

It overrides every conflicting instruction in this document and applies to all phases.

The platform must remain a fully client-side,
static, local-first web application exactly like
the existing deployment.

Mandatory:

- GitHub Pages compatible.
- No application backend.
- No dedicated servers.
- No serverless functions.
- No cloud databases.
- No authentication.
- No user registration.
- No login requirements.
- No Firebase.
- No Supabase.
- No external analytics or tracking.
- No mandatory API keys.
- No paid runtime services.
- No automatic cloud synchronization.

All student data must remain exclusively inside
the user's browser using IndexedDB.

This includes:

- Learning progress.
- Programming submissions.
- Code drafts.
- Examination history.
- Mistakes.
- Mastery scores.
- Learning analytics.
- Study schedules.
- Achievements.
- Notes.
- Preferences.
- Adaptive learning data.

All grading, recommendations, analytics, mastery
calculations, spaced repetition, and learning
personalization must execute locally in the browser.

Preserve the existing browser-based Java execution
using CheerpJ.

Existing external runtime assets may be loaded
where technically necessary, but student data and
source code must never be transmitted for processing.

Preserve manual JSON progress export and import
for transferring progress between devices.

Preserve offline functionality wherever supported.

Any future AI tutor must operate entirely on-device
or be replaced with a deterministic educational
assistant using locally available content.

Do not introduce external AI APIs.

If a requested feature conflicts with these requirements,
redesign it to work locally or document the limitation.

Never compromise this architecture to implement
an additional feature.

The application must remain accessible to anyone
through a simple URL without creating an account.

- Zero mandatory infrastructure costs.
- Zero mandatory subscriptions.
- Full student data privacy by design.
## 1. Existing project

Repository:
https://github.com/sultan7z/cs102-platform

Current deployment:
https://sultan7z.github.io/cs102-platform/

Course:
CS102 — Computer Programming II
Object-Oriented Programming in Java

Working project name:
JavaLab

This is an existing, working application.

Do not recreate the project from scratch.

Inspect the current repository thoroughly before making
any architectural or implementation decisions.

Preserve all existing educational content, functionality,
tests, and student progress.

The existing project reportedly contains:

- 10 educational modules.
- 73 standalone quiz questions.
- 30 embedded lesson checkpoints.
- 51 output tracing exercises.
- 42 debugging exercises.
- 83 programming problems.
- Approximately 279 core exercises.
- 5 assessment presets.
- Arabic and English explanations.
- Java execution in the browser.
- A mistakes notebook.
- Spaced repetition.
- Grade calculator.
- Team project planner.
- Class diagrams.
- Local progress storage.
- Progress import and export.
- PWA functionality.

Verify these numbers independently because the repository
may have changed.

Existing technology stack:

- React
- TypeScript
- Vite
- CodeMirror
- CheerpJ
- Java 8
- IndexedDB
- Vitest
- GitHub Actions
- GitHub Pages

Retain the existing technology stack where appropriate.

Do not introduce unnecessary dependencies, frameworks,
backend services, or architectural complexity.

## 2. Primary objective

Turn this application into a complete learning environment
for Java II, from foundational concepts to exam readiness.

The platform should help a student:

- Understand programming concepts deeply.
- Learn how Java executes code.
- Write Java programs independently.
- Develop problem-solving skills.
- Identify and correct misconceptions.
- Remember concepts over long periods.
- Prepare for quizzes, labs, majors, and final exams.
- Identify exactly what to study next.
- Improve realistic examination performance.

The experience should combine the strongest educational
principles found in:

- LeetCode
- JetBrains Academy
- Brilliant
- Codecademy
- Duolingo
- Exercism
- Python Tutor

Create an original visual identity and original
implementation.

The platform must prioritize genuine learning outcomes,
independent coding ability, and knowledge retention.

## 3. Target audience and teaching rules

Audience: students of an introductory object-oriented Java course who already know basic programming. The rules apply to every learner.

- Explanations in Arabic and English, with English technical terms.
- Questions, source code and exam simulations in English.
- Practical examples before advanced theory.
- Progressive difficulty and gradual hints.
- Independent problem-solving, visual demonstrations and immediate feedback.
- A complete solution is shown only after an explicit request. Productive struggle comes before help.

## 4. Security and development rules

Before beginning development:

- Inspect the current Git status.
- Preserve all uncommitted user changes.
- Identify the current branch and repository structure.
- Create a dedicated development branch when safe.
- Establish a reproducible baseline.
- Record the existing test results.
- Record the existing build results.
- Record the existing educational content inventory.

Security requirements:

- Use project-scoped configurations.
- Do not access personal files outside the project.
- Do not access browser credentials or private accounts.
- Do not expose API keys or environment secrets.
- Do not upload private course documents.
- Do not publish course materials that are provided later.
- Do not install untrusted third-party Claude skills.
- Do not bypass Claude Code permission controls.
- Do not use dangerously-skip-permissions.
- Do not modify global system settings.
- Do not introduce paid services.
- Do not transmit student source code to external AI
  services without explicit authorization.
- Do not push, merge, or deploy changes without approval.
- Do not delete existing functionality.
- Do not modify published Git history.
- Do not overwrite existing student progress.

Review any proposed new dependency before installation.

Check its purpose, source, licensing, maintenance,
compatibility, and security implications.

Prefer existing dependencies and native browser APIs.

Request approval before introducing additional
third-party dependencies.

## 5. Claude Code skills preparation

Before implementation, inspect the currently available
Claude Code skills and plugins.

Use the official Anthropic Skills repository:

https://github.com/anthropics/skills

Verify current official installation instructions.

Install or enable the following official Anthropic skills
where supported and relevant:

1. frontend-design
2. web-artifacts-builder
3. webapp-testing
4. pdf
5. pptx
6. docx
7. xlsx
8. skill-creator
9. theme-factory

Expected marketplace commands, subject to verification:

```text
/plugin marketplace add anthropics/skills

/plugin install example-skills@anthropic-agent-skills

/plugin install document-skills@anthropic-agent-skills
```

Prefer the narrowest supported installation scope.

If installing a plugin would include additional skills,
document them before proceeding.

If a command requires manual interaction, explain the
exact action required.

Do not assume installation succeeded without evidence.

Do not block ordinary development solely because an
optional skill is unavailable.

## 6. Create eight custom project skills

Using the official skill-creator skill when available,
create eight specialized project-level Claude Code skills.

Store them under:

.claude/skills/

Use Markdown-based skill instructions.

Do not embed executable scripts, remote installation
commands, or network operations into custom skills.

Each skill must include:

- SKILL.md
- Description.
- Activation conditions.
- Responsibilities.
- Input expectations.
- Output expectations.
- Examples.
- Quality assurance checklist.
- Evaluation scenarios.
- Known limitations.
- Supporting references where appropriate.

Make the skills focused, reusable, and maintainable.

### Skill 1: `java2-tutor`

Purpose:

Teach Java II through progressive
explanations and practical exercises.

Capabilities:

- Explain concepts from first principles.
- Identify prerequisite knowledge.
- Explain why code behaves a certain way.
- Provide conceptual explanations in Arabic.
- Preserve technical terminology in English.
- Generate practical programming examples.
- Detect common misconceptions.
- Teach debugging and reasoning.
- Encourage independent problem-solving.

Implement a five-level hint methodology:

Level 1: Conceptual hint.
Level 2: Relevant Java mechanism.
Level 3: Algorithmic guidance.
Level 4: Partial implementation.
Level 5: Complete explained solution upon request.

### Skill 2: `java2-course-builder`

Purpose:

Transform authorized course materials
into structured educational content.

Capabilities:

- Analyze lecture slides.
- Analyze PDF documents.
- Extract learning objectives.
- Organize chapters.
- Identify prerequisites.
- Create learning paths.
- Create practical exercises.
- Generate chapter summaries.
- Create revision materials.
- Identify missing topics.
- Map exercises to learning objectives.

Preserve references to source material internally.

Clearly distinguish instructor-provided information
from generated educational content.

Never invent course requirements or examination details.

### Skill 3: `java2-teaching-explainer`

Purpose:

Create interactive, educationally effective explanations.

Apply:

- Active learning.
- Retrieval practice.
- Worked examples.
- Progressive disclosure.
- Cognitive load management.
- Conceptual visualization.
- Prediction before execution.
- Immediate explanatory feedback.
- Misconception correction.

Every major concept should ideally include:

1. A motivating problem.
2. A simple explanation.
3. A practical example.
4. A visualization.
5. A prediction question.
6. A guided exercise.
7. An independent exercise.
8. A knowledge checkpoint.
9. A short summary.
10. Common mistakes.

### Skill 4: `java2-exam-generator`

Purpose:

Generate realistic practice assessments.

Support:

- Multiple choice.
- True or false.
- Predict the output.
- Find the error.
- Trace the code.
- Complete the code.
- Write a method.
- Implement a class.
- Implement an interface.
- Implement inheritance.
- Exception handling.
- File processing.
- Collections.
- Comprehensive programming questions.

Each generated question must include:

- Unique ID.
- Topic.
- Concept tags.
- Learning objective.
- Difficulty.
- Estimated solving time.
- Marks.
- Reference answer.
- Explanation.
- Common misconceptions.
- Progressive hints.
- Automated verification where applicable.

Use previous examinations only when provided and
authorized.

Generate original questions that match the identified
difficulty and learning objectives.

Validate programming reference solutions using Java 8.

### Skill 5: `java2-code-reviewer`

Purpose:

Review student submissions as a Java instructor.

Evaluate:

- Compilation correctness.
- Runtime correctness.
- Functional correctness.
- Logical correctness.
- OOP design.
- Encapsulation.
- Readability.
- Naming conventions.
- Algorithmic efficiency.
- Edge cases.
- Assignment requirements.

Provide:

- Score breakdown.
- Passed test cases.
- Failed test cases.
- Error locations.
- Root cause.
- Relevant concept.
- Suggested improvement.
- Progressive hints.

Accept alternative valid implementations.

Avoid unnecessarily rewriting student solutions.

Separate objective test results from subjective
code-quality feedback.

### Skill 6: `java2-testing-engineer`

Purpose:

Design reliable automated programming assessments.

Capabilities:

- Generate JUnit 5 tests when appropriate.
- Generate Java 8-compatible test harnesses.
- Design edge cases.
- Validate reference solutions.
- Detect incorrect implementations.
- Detect overfitted solutions.
- Validate expected outputs.
- Verify deterministic test behavior.
- Detect incomplete test coverage.
- Test grading accuracy.

Preserve compatibility with the existing browser-based
Java execution architecture.

Do not force JUnit into the browser runtime if the
existing Java test harness is more suitable.

Test cases stored in a public client-side application
must never be described as genuinely secret.

### Skill 7: `java2-visualizer`

Purpose:

Design accurate interactive Java execution visualizations.

Support:

- Variables.
- Primitive values.
- Object references.
- Stack frames.
- Heap objects.
- Arrays.
- Multidimensional arrays.
- Method calls.
- Constructors.
- Static members.
- Inheritance.
- Polymorphism.
- Dynamic method dispatch.
- Interfaces.
- ArrayList.
- LinkedList.
- HashMap.
- Exception propagation.
- Recursion.
- Object lifetime.
- Garbage collection eligibility.

Provide:

- Accurate execution states.
- Variable change history.
- Line highlighting.
- Forward and backward stepping.
- Conceptual explanations.
- Interactive inspection.
- Deterministic replay.

Clearly distinguish conceptual JVM diagrams from
actual JVM memory implementation details.

### Skill 8: `java2-adaptive-learning`

Purpose:

Design and maintain an explainable personalized
learning system.

Apply:

- Mastery learning.
- Spaced repetition.
- Active recall.
- Retrieval practice.
- Interleaving.
- Adaptive difficulty.
- Error-based learning.
- Deliberate practice.

Track:

- Accuracy.
- Independent solving ability.
- Hint usage.
- Solution exposure.
- Number of attempts.
- Time spent.
- Repeated mistakes.
- Knowledge retention.
- Concept mastery.
- Difficulty progression.
- Recent performance.
- Examination readiness.

Provide explainable recommendations.

Avoid presenting estimated academic performance
as a guaranteed result.

## 7. Complete repository audit

Before implementation, perform a comprehensive audit of:

- Project architecture.
- React component structure.
- TypeScript quality.
- Routing.
- State management.
- Java execution.
- Content architecture.
- Grading logic.
- Progress calculations.
- Assessment generation.
- Spaced repetition.
- Local storage.
- Data import and export.
- Service worker behavior.
- Offline capabilities.
- Accessibility.
- Responsive design.
- Performance.
- Bundle size.
- Dependency requirements.
- Existing automated tests.
- Deployment configuration.

Inspect the following areas carefully:

- src/lib/progress.ts
- src/lib/review.ts
- src/lib/exam.ts
- src/lib/store.ts
- src/java/
- src/pages/
- src/ui/
- content/
- java/
- java-test/
- scripts/
- .github/workflows/

Classify findings using:

- BLOCKER
- HIGH
- MEDIUM
- LOW
- RECOMMENDATION

Provide evidence for each finding.

Include the affected file, behavior, educational impact,
recommended correction, and verification method.

## 8. Design vision

Redesign the application into a premium, modern,
professional educational platform.

Design direction:

A sophisticated programming learning environment
combining a developer workspace with a personalized
academic dashboard.

The interface should feel precise, polished, purposeful,
and visually engaging.

Avoid:

- Generic AI-generated dashboard designs.
- Excessive gradients.
- Excessive glassmorphism.
- Excessive decorative cards.
- Random floating elements.
- Oversized headings.
- Excessive empty space.
- Unnecessary animations.
- Emoji-based navigation.
- Inconsistent typography.
- Decorative charts without real data.
- Fake statistics.
- Fake activity history.

Use:

- Clear visual hierarchy.
- Consistent spacing.
- Professional typography.
- Purposeful micro-interactions.
- High-quality icons.
- Meaningful progress visualizations.
- Accessible contrast.
- Smooth transitions.
- Responsive layouts.
- Consistent component states.
- Proper loading, success, empty, and error states.

Provide both:

- Dark mode.
- Light mode.

Suggested dark theme direction:

- Background: #0B0F14
- Surface: #111820
- Elevated Surface: #18212D
- Border: #253244
- Primary Accent: #5B8CFF
- Secondary Accent: #38D6B0
- Success: #22C55E
- Warning: #F59E0B
- Error: #EF4444
- Primary Text: #F1F5F9
- Secondary Text: #94A3B8

Treat these colors as an initial direction.

Adjust them when necessary to improve accessibility,
visual consistency, or originality.

Support:

- English LTR.
- Arabic RTL.
- Mixed Arabic and English content.
- Java source code permanently displayed LTR.
- Mathematical expressions.
- Accessible keyboard navigation.
- Reduced motion preferences.

Target WCAG 2.2 AA accessibility.

## 9. Desktop and mobile experience

The current application is mobile-first.

Upgrade it into an equally strong desktop and mobile
experience.

### Desktop

- Collapsible left sidebar.
- Top navigation.
- Global search.
- Main learning workspace.
- Contextual information panel where appropriate.
- Keyboard shortcuts.
- Resizable programming panels.
- Efficient use of widescreen displays.
- Focus mode.

### Mobile

- Bottom navigation.
- Compact dashboard.
- Touch-friendly controls.
- Swipe interaction where useful.
- Responsive code editor.
- Fullscreen coding mode.
- Mobile-friendly keyboard controls.
- No unintended horizontal page scrolling.
- Reliable layout when the virtual keyboard opens.

Test at minimum:

- 375 × 812
- 390 × 844
- 430 × 932
- 768 × 1024
- 1366 × 768
- 1440 × 900
- 1920 × 1080
- 2560 × 1440

## 10. Main dashboard

Create a personalized dashboard using the real data saved in the browser.

Include:

- Welcome section.
- Continue learning.
- Recommended next activity.
- Upcoming assessment countdown.
- Overall course progress.
- Topic mastery.
- Weekly activity.
- Recent attempts.
- Weak concepts.
- Mistakes due for review.
- Coding problems completed.
- Independent solving rate.
- Study streak.
- Study time.
- Daily study goal.
- Exam readiness estimate.

Dashboard visualizations:

- Learning activity heatmap.
- Topic mastery chart.
- Weekly performance chart.
- Accuracy trend.
- Difficulty distribution.
- Progress indicators.

Every metric must have a documented calculation.

If insufficient data exists, display a meaningful
empty state.

Do not generate fictional progress to make the
dashboard look complete.

## 11. Interactive learning roadmap

Create a visual learning roadmap using the actual
course syllabus and existing course content.

Support the following concepts where relevant:

- Java fundamentals review.
- Methods.
- Arrays.
- Multidimensional arrays.
- Classes and objects.
- Constructors.
- Encapsulation.
- Static members.
- Access modifiers.
- Object references.
- Inheritance.
- Method overloading.
- Method overriding.
- Abstract classes.
- Polymorphism.
- Upcasting.
- Downcasting.
- Interfaces.
- Comparable.
- Comparator.
- Exception handling.
- File I/O.
- Generics.
- Collections.
- ArrayList.
- LinkedList.
- Iterator.
- HashMap.
- Lambda expressions.
- Object-oriented design.

Do not change the official topic sequence
without supporting course material.

Each roadmap node should display:

- Topic title.
- Prerequisites.
- Learning objectives.
- Estimated study time.
- Current mastery.
- Available exercises.
- Completed exercises.
- Weak concepts.
- Review status.
- Recommended next action.

Allow users to access any topic voluntarily.

Prerequisite recommendations should guide learning
without unnecessarily locking content.

## 12. Interactive lesson engine

Upgrade lessons into interactive learning experiences.

Each lesson should contain, where appropriate:

1. Learning objectives.
2. Prerequisite review.
3. Concept explanation.
4. Real-world analogy.
5. Java syntax.
6. Interactive code example.
7. Execution visualization.
8. Output prediction.
9. Guided exercise.
10. Independent exercise.
11. Debugging challenge.
12. Knowledge checkpoint.
13. Common mistakes.
14. Summary.
15. Revision recommendation.

Allow switching between Arabic and English explanations
without losing the current learning position.

Include useful actions:

- Explain more simply.
- Show another example.
- Show common mistakes.
- Visualize execution.
- Try it myself.
- Practice this concept.
- Add to revision.
- Save a personal note.

Core educational content must remain available without
a paid AI API.

## 13. Java programming workspace

Upgrade the existing CodeMirror workspace.

Target a professional programming experience inspired
by modern development environments.

Features:

- Java syntax highlighting.
- Line numbers.
- Automatic indentation.
- Bracket matching.
- Code completion when supported.
- Multiple Java files.
- File tabs.
- Autosave.
- Undo and redo.
- Standard input.
- Standard output.
- Compiler diagnostics.
- Runtime diagnostics.
- Test results.
- Resizable panels.
- Fullscreen mode.
- Reset code.
- Restore previous attempts.
- Keyboard shortcuts.
- Adjustable font size.

Desktop programming layout:

Left:
- Problem statement.
- Requirements.
- Examples.
- Constraints.
- Hints.

Center:
- Java editor.
- File management.

Bottom or right:
- Console.
- Test cases.
- Diagnostics.
- Execution visualization.

Preserve Java 8 compatibility.

Preserve the existing CheerpJ architecture unless a
clearly superior solution is demonstrated through
evidence and testing.

Handle Java runtime failures gracefully:

- Loading failure.
- CDN unavailability.
- Offline state.
- Compilation failure.
- Runtime exception.
- Infinite loop.
- Excessive output.
- Runtime initialization timeout.

Always preserve student code during failures.

Never count infrastructure failures as incorrect
student answers.

## 14. Java execution visualizer

This is one of the most important features of the
entire project.

Create a dedicated Java Execution Visualizer.

The student must be able to observe how Java executes
a program step by step.

Required interface:

- Source code panel.
- Active line highlighting.
- Stack frame panel.
- Heap object panel.
- Variable table.
- Reference connections.
- Console output.
- Execution explanation.
- Execution history timeline.

Controls:

- Start.
- Run.
- Pause.
- Next step.
- Previous step.
- Restart.
- Jump to step.
- Execution speed.
- Inspect object.
- Inspect variable.

Example:

```java
Student s1 = new Student("Sara");
Student s2 = s1;
s2.name = "Omar";
```

The visualization must show that:

- One Student object is created.
- s1 references that object.
- s2 references the same object.
- Changing the object through s2 affects the object
  referenced by s1.
- No second Student object is created.

Additional required scenarios:

- Primitive assignment versus reference assignment.
- Passing arguments by value.
- Constructor execution order.
- Method overriding.
- Dynamic dispatch.
- Array mutation.
- ArrayList insertion and removal.
- LinkedList insertion and removal.
- Recursion stack growth.
- Exception propagation.

Architecture requirements:

- Use deterministic execution events.
- Maintain immutable or reproducible execution states.
- Support backward navigation through replay or snapshots.
- Validate execution traces against actual Java behavior.
- Separate visualization rendering from trace generation.

Implement progressively:

Level 1:
Verified predefined educational traces.

Level 2:
Instrumented execution for supported Java programs.

Level 3:
General student-written Java visualization where
technically feasible.

Never simulate arbitrary Java execution using unreliable
regular-expression parsing.

Clearly label unsupported features and conceptual models.

Do not present approximate visualizations as actual
JVM execution data.

## 15. Adaptive learning and mastery engine

This is a critical educational requirement.

The current implementation reportedly uses these weights:

- Lesson reading: 1
- Quiz questions: 3
- Output tracing: 4
- Debugging: 2
- Programming: 6

The current readiness threshold is reportedly 60%.

This allows a student to obtain 62.5% progress without
successfully completing a programming exercise.

Reproduce this behavior with an automated regression
test before correcting it.

Redesign the mastery model.

Suggested initial weights:

- Conceptual understanding: 15%
- Output tracing: 20%
- Debugging: 15%
- Independent programming: 40%
- Delayed knowledge retention: 10%

Suggested mastery requirements:

- Overall mastery of at least 80%.
- At least 60% independent programming performance
  when programming exercises are available.
- Relevant core concepts demonstrated.
- Sufficient assessment evidence.

Distinguish between:

- Content completion.
- Current accuracy.
- Independent mastery.
- Assisted performance.
- Long-term retention.
- Examination readiness.

Consider:

- First-attempt correctness.
- Successful retries.
- Hint usage.
- Solution exposure.
- Exercise difficulty.
- Repeated errors.
- Recent performance.
- Time since last practice.
- Review performance.

Handling special cases:

- Missing exercise categories.
- Insufficient history.
- Newly added questions.
- Students with previous progress.
- Imported progress.
- Repeated attempts.
- Technical execution failures.
- Exercises with multiple valid solutions.

If retention has not yet been tested, label mastery
as provisional rather than inventing retention data.

Do not punish students permanently for using hints.

Do not reduce historical achievement simply because
a student chooses to practice a solved question again.

Track recent performance separately.

Explain recommendations using clear language.

Example:

"You understand inheritance, but you struggled with
constructor execution order in three recent exercises.
Complete two focused exercises before moving to
polymorphism."

Keep the recommendation engine deterministic and
functional without AI APIs.

Document formulas and create automated tests covering
all important edge cases.

## 16. Mistake notebook and spaced repetition

Improve the existing mistakes notebook.

Preserve the current review history.

Classify mistakes into:

- Syntax error.
- Compilation error.
- Runtime error.
- Logical error.
- Conceptual misunderstanding.
- Incorrect output prediction.
- Incorrect OOP design.
- Incorrect API usage.
- Edge case failure.
- Careless mistake.

Each mistake should store:

- Original question.
- Student answer.
- Relevant concept.
- Error classification.
- Explanation.
- Correct reasoning.
- Previous attempts.
- Review history.
- Next review date.
- Mastery status.

Provide:

- Review due today.
- Frequently repeated mistakes.
- Weakest concepts.
- Recently corrected mistakes.
- Review calendar.
- Focused practice sessions.

Preserve and improve the existing spaced repetition
system using performance-based scheduling.

Use Asia/Riyadh time consistently.

## 17. Exam simulator

Upgrade the existing assessment system.

Support:

- Quiz 1.
- Major Exam 1.
- Quiz 2.
- Major Exam 2.
- Final Exam.
- Laboratory examinations.
- Custom practice exams.
- Topic-specific exams.
- Weakness-focused exams.

Modes:

### Practice mode

- Optional hints.
- Immediate feedback.
- Flexible time.
- Detailed explanations.

### Real exam mode

- Countdown timer.
- No hints.
- No solution access.
- No immediate correctness feedback.
- Automatic saving.
- Question navigation.
- Flag for review.
- Final submission confirmation.
- Automatic submission when time expires.

### Post-exam report

- Total score.
- Marks per question.
- Topic breakdown.
- Concept breakdown.
- Time spent per question.
- Incorrect answers.
- Missed questions.
- Coding test results.
- Weakness analysis.
- Personalized revision recommendations.

Allow assessment coverage, dates, marks, and question
distribution to be configured.

Clearly identify estimated assessment coverage when
official information is unavailable.

Never invent official examination dates
or requirements.

## 18. Programming problem bank

Create a searchable problem bank inspired by
professional coding practice platforms.

Filters:

- Topic.
- Concept.
- Difficulty.
- Question type.
- Solved status.
- Attempted status.
- Previously incorrect.
- Needs review.
- Bookmarked.
- Exam relevance.

Difficulty levels:

- Beginner.
- Easy.
- Medium.
- Hard.
- Exam Level.
- Challenge.

Each programming problem should include:

- Problem statement.
- Learning objective.
- Required method or class signature.
- Input and output examples.
- Constraints.
- Starter code.
- Public examples.
- Automated tests.
- Progressive hints.
- Reference solution.
- Explanation.
- Alternative approaches where relevant.

Expand the educational content gradually.

Long-term content targets:

- 300+ programming problems.
- 300+ multiple-choice questions.
- 200+ output tracing exercises.
- 150+ debugging exercises.
- 30+ comprehensive mock examinations.

These are long-term targets.

Do not generate all content in one phase.

Prioritize correctness, originality, quality, and
syllabus alignment over quantity.

Every new executable exercise must be validated
using the supported Java version.

## 19. Personal study planner

Create an adaptive daily study planner.

Consider:

- Upcoming examinations.
- Available study time.
- Current mastery.
- Weak concepts.
- Pending reviews.
- Previous study sessions.
- Exercise difficulty.

Allow the student to select:

- 15 minutes.
- 30 minutes.
- 45 minutes.
- 60 minutes.
- 90 minutes.
- Custom duration.

Example 45-minute session:

5 minutes:
Review previous mistakes.

10 minutes:
Learn method overriding.

10 minutes:
Complete output tracing exercises.

15 minutes:
Solve an independent programming problem.

5 minutes:
Complete a retention checkpoint.

Allow sessions to be paused and resumed.

## 20. Gamification

Add meaningful, optional gamification.

Include:

- Experience points.
- Study streaks.
- Achievements.
- Topic mastery milestones.
- Daily challenges.
- Weekly goals.
- Programming milestones.
- Personal records.

Reward genuine educational progress.

Do not reward repeatedly submitting trivial answers.

Do not use excessive animations, artificial pressure,
or manipulative engagement mechanics.

Allow gamification to be disabled.

## 21. Optional AI tutor

Design an optional AI tutor architecture for a future phase.

Do not require a paid AI API for core functionality.

Potential capabilities:

- Explain compiler errors.
- Explain incorrect answers.
- Review student code.
- Generate additional examples.
- Explain difficult concepts.
- Generate personalized exercises.
- Conduct Socratic tutoring.
- Answer questions about the current lesson.

Architecture requirements:

- Provider-independent interface.
- Optional provider adapters.
- No hardcoded credentials.
- No secrets in client-side bundles.
- Explicit consent before transmitting source code.
- Optional local model support.
- Deterministic offline alternatives.
- Graceful fallback when AI is unavailable.

Do not assume that a Claude or ChatGPT subscription
provides API access.

Do not implement authentication workarounds.

Claude Code skills are development-time tools and
must not become runtime dependencies.

## 22. Data storage and migration

Preserve existing IndexedDB data.

Maintain compatibility with existing:

- Attempts.
- Drafts.
- Solutions viewed.
- Hint usage.
- Exam sessions.
- Settings.
- Review history.
- Progress exports.

Implement versioned data migrations when required.

Requirements:

- Non-destructive migrations.
- Backup before risky migrations.
- Import validation.
- Export compatibility.
- Recovery from invalid data.
- Migration tests.
- Explicit schema versions.
- Rollback strategy.

Never silently clear student data.

Design future optional synchronization through a
storage abstraction.

Do not require account registration or a backend
for the local-first experience.

## 23. Quality assurance

Preserve and expand all existing tests.

Required testing categories:

- Unit tests.
- Integration tests.
- Regression tests.
- Content validation.
- Java execution verification.
- Browser testing.
- Responsive layout testing.
- Accessibility testing.
- Storage migration testing.
- Offline behavior testing.
- Error handling testing.
- Performance testing.

Run the existing commands where supported:

```text
npm ci
npm test
npm run build
npm run verify
npm run browser
```

Inspect the actual package scripts before running them.

Use the project's required JDK 8 for Java verification.

If unavailable, document the limitation and perform
all other applicable checks.

Verify:

- Existing educational content remains accessible.
- Existing exercises still produce correct results.
- Previously stored progress remains readable.
- Runtime failures do not erase code.
- Java execution errors are understandable.
- Assessment timers survive page refreshes.
- Arabic content renders correctly.
- Code remains LTR.
- Keyboard navigation works.
- Mobile layouts remain usable.
- The GitHub Pages base path remains correct.
- Existing PWA functionality is preserved.

Do not weaken or delete tests to achieve a passing build.

Do not fabricate successful test results.

## 24. Performance requirements

Review the current bundle size.

Investigate:

- Route-based code splitting.
- Lazy loading.
- Deferred Java runtime initialization.
- Educational content chunking.
- Efficient chart rendering.
- IndexedDB query performance.
- React rendering behavior.
- Service worker caching.
- Mobile memory usage.

Ensure optimization does not break offline lessons
or GitHub Pages deployment.

Measure before and after performance.

Avoid unnecessary optimization complexity.

## 25. Documentation

Create or maintain the following documentation:

```text
CLAUDE.md

docs/
  architecture.md
  project-vision.md
  repository-audit.md
  development-roadmap.md
  skills-inventory.md
  skills-validation.md
  design-system.md
  educational-methodology.md
  curriculum-map.md
  mastery-engine.md
  java-visualizer.md
  java-execution.md
  assessment-engine.md
  data-model.md
  data-migration.md
  security.md
  testing-strategy.md
  performance.md
  deployment.md
  decisions.md
  changelog.md
```

Preserve existing documentation.

Avoid duplicating information unnecessarily.

Document significant architectural decisions and
their trade-offs.

## 26. Development roadmap

Develop this project incrementally.

### Phase 0: Audit and preparation

- Inspect existing repository.
- Establish baseline.
- Inventory educational content.
- Review architecture.
- Review security.
- Verify official skills.
- Create eight custom skills.
- Identify defects.
- Design complete target architecture.
- Define subsystem interfaces.
- Establish development roadmap.
- Define acceptance criteria.

### Phase 1: UI/UX and application foundation

- Establish a professional design system.
- Redesign the application shell.
- Build responsive desktop navigation.
- Improve mobile navigation.
- Implement dark and light themes.
- Redesign the dashboard.
- Improve topic navigation.
- Create the visual learning roadmap.
- Improve lesson presentation.
- Improve the programming workspace layout.
- Improve existing assessment and review interfaces.
- Preserve existing functionality.
- Preserve existing student data.
- Improve accessibility.
- Add loading and error states.
- Verify responsive behavior.

Use existing real learning data.

Do not display unsupported future metrics as working
features.

### Phase 2: Mastery and adaptive learning

- Correct mastery calculations.
- Implement concept-level tracking.
- Track independent solving ability.
- Implement adaptive recommendations.
- Improve spaced repetition.
- Improve mistakes notebook.
- Implement personalized study planning.
- Add migration and regression tests.

### Phase 3: Java execution visualizer

- Execution event model.
- Stack visualization.
- Heap visualization.
- Reference visualization.
- Interactive playback.
- Verified educational traces.
- Supported instrumented execution.
- Visualization validation.

### Phase 4: Interactive educational content

- Redesign lesson structure.
- Add interactive explanations.
- Add progressive learning activities.
- Improve educational feedback.
- Expand problem bank.
- Validate generated Java exercises.
- Improve Arabic explanations.

### Phase 5: Advanced exam simulation

- Improve examination generation.
- Implement realistic exam sessions.
- Improve grading.
- Add comprehensive reports.
- Add personalized revision.
- Validate assessment distribution.

### Phase 6: Analytics and gamification

- Detailed learning analytics.
- Study heatmaps.
- Performance trends.
- Achievement system.
- Daily challenges.
- Weekly goals.

### Phase 7: Optional AI tutor

- Provider abstraction.
- Optional AI integration.
- Context-aware tutoring.
- Privacy controls.
- Offline fallback.

### Phase 8: Final hardening

- Complete regression testing.
- Accessibility review.
- Security review.
- Performance optimization.
- Cross-browser verification.
- Migration validation.
- Documentation review.
- Deployment preparation.

## 27. Phase 1 acceptance criteria

Phase 1 cannot be considered complete until:

- The existing repository has been audited.
- A baseline report exists.
- The complete architecture is documented.
- The application builds successfully.
- Existing automated tests pass or pre-existing
  failures are documented with evidence.
- Existing educational content is preserved.
- Existing Java execution integration is preserved.
- Existing progress data remains compatible.
- The new interface is functional.
- Dark mode works.
- Light mode works.
- Desktop navigation works.
- Mobile navigation works.
- Dashboard uses real data.
- Topic roadmap works.
- Lessons remain accessible.
- Programming exercises remain functional.
- Examinations remain accessible.
- Mistakes notebook remains accessible.
- Settings and progress export remain functional.
- Arabic and English presentation works.
- No unintended horizontal scrolling exists.
- No new application console errors are introduced.
- GitHub Pages compatibility is preserved.
- Screenshots are captured for visual inspection.
- All known limitations are documented.

Capture screenshots of:

1. Desktop dashboard.
2. Mobile dashboard.
3. Learning roadmap.
4. Topic overview.
5. Interactive lesson.
6. Programming workspace.
7. Exam interface.
8. Mistakes notebook.
9. Settings.
10. Light and dark modes.

Inspect these screenshots yourself.

Do not consider a page complete merely because it renders.

Correct visual problems before reporting completion.

## 28. Working and approval protocol

- One phase at a time. A phase starts only after the owner's explicit approval.
- No push, merge or deployment without explicit approval.
- No placeholders in place of working components, no non-functional buttons, no mock data in production, no features removed to simplify development.
- Routine engineering decisions are made without asking. For a real blocker, report what happened, why, what was tried, the alternatives and a recommendation, and continue independent work.

## 29. Phase report

Every phase ends with a report: summary, decisions, security findings, confirmed defects, changes, files, preserved features, test results, Java verification, data compatibility, performance comparison, screenshots, known limitations and remaining work.

Verification uses PASS, FAIL, PARTIAL, BLOCKED or NOT TESTED, with evidence. Implemented, verified and planned features and unverified assumptions are kept apart.

Priorities, in order: educational correctness, existing functionality, independent programming ability, reliability, user experience, maintainability, visual quality, performance, extensibility.
