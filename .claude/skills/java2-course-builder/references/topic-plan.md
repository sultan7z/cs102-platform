# Topic plan template

```markdown
## Topic: <title> (`<id>`)

- Week and source: <week>, <file, page or slide> | assumption
- Needs first: <topic ids>
- Assessed in: <assessment ids> (source | assumption)

### Objectives
1. The student can <verb> ...

### Lesson outline
| Section | One idea | Pattern | Tests objective |

### Practice
| Kind | Count | Levels | Objectives covered |
| question | 7 | 3 easy, 3 medium, 1 exam | 1, 2 |

### Coverage against the sources
| Source item | Location | State in the app | Action |

### Assumptions to confirm
- ...
```

States for the coverage table: covered, partly covered, missing, app only.

## Short example

```markdown
## Topic: Generics (`generics`)

- Week and source: Weeks 12-13, syllabus
- Needs first: `collections`, `inheritance-2`
- Assessed in: `final` (assumption: the final is comprehensive)

### Objectives
1. The student can predict whether an assignment between generic types compiles.
2. The student can write a generic class with one type parameter.
3. The student can write a method with a bounded type parameter and say why the bound is needed.
```

"Understands generics" is not an objective, because nobody can check it. "Predicts whether `List<Animal> x = new ArrayList<Dog>();` compiles" is one.
