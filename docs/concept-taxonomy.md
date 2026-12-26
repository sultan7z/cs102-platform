# Concepts

A topic is too coarse to say what somebody can do. Each topic is therefore split into concepts, 90 in total. They are in `content/concepts.ts`, and `content/concept-map.ts` says which exercise trains which concept.

**Source:** the list was written from the lessons and exercises of this app. It is not a list from the instructor or the syllabus. It says nothing about what an exam contains.

## What a concept has

| Field | Meaning |
|---|---|
| `id` | Never changes. Study sessions use it |
| `topic` | The topic where it is taught |
| `title` | English, like the titles of topics |
| `about`, `goal` | One explanation and one goal that can be tested, in English and Arabic |
| `needs` | Concepts that come first. Never one from a later topic |
| `section` | The part of the lesson that explains it |
| `extra` | A side point. The topic can be mastered without it |

Exercise types, levels and available evidence are not written down twice. `src/lib/concepts.ts` derives them from the map and the content.

## Main and other concepts

In the map, `'a b + c'` means that the exercise trains `a` and `b`, and only uses `c`. A main concept gets the full weight of an answer. The others get a weight of 0.35, and all of them together can fill at most half of what a kind of exercise needs. So a concept can never be mastered by accident. An exercise has one to three main concepts.

## Checks

`src/lib/concepts.test.ts` fails for an unknown or repeated id, a circle in the prerequisites, a prerequisite from a later topic, a lesson part that does not exist, an exercise without a concept, a concept without an exercise, and a map entry without an exercise. Each of these checks is itself tested with a damaged list.

## All concepts

The numbers are main exercises: questions, tracing, bugs, code. A star marks a side point.

### 1. CS101 review

| Concept | Id | Needs | Q / T / B / C | Levels |
|---|---|---|---|---|
| Integer division and casting | `int-division` | - | 1 / 1 / 1 / 1 | easy |
| Expressions, ++ and joining text | `expressions` | - | 2 / 0 / 0 / 0 | questions only |
| equals and == for text | `string-equality` | `expressions` | 1 / 1 / 1 / 1 | medium |
| Characters and parts of a String | `string-methods` | `loops` | 1 / 0 / 1 / 3 | easy, medium, exam |
| Loops | `loops` | `expressions` | 1 / 1 / 1 / 3 | easy, medium, exam |
| Methods and return values | `methods-return` | `expressions` | 1 / 1 / 1 / 1 | easy, exam |
| Methods get copies | `parameter-passing` | `methods-return` | 1 / 1 / 0 / 0 | medium |
| Working through an array | `array-basics` | `loops` | 1 / 0 / 0 / 2 | easy, medium |
| Array variables are references | `array-references` | `array-basics` | 1 / 0 / 0 / 0 | questions only |
| Reading from the keyboard * | `console-input` | `loops` | 0 / 0 / 0 / 1 | exam |

### 2. 2D arrays

| Concept | Id | Needs | Q / T / B / C | Levels |
|---|---|---|---|---|
| Creating a two-dimensional array | `2d-create` | `array-basics` | 5 / 1 / 1 / 2 | easy, medium |
| Rows, columns and nested loops | `2d-traverse` | `2d-create` | 2 / 2 / 2 / 4 | easy, medium, exam |
| Rows of different lengths | `2d-jagged` | `2d-traverse` | 1 / 1 / 0 / 1 | easy, medium |
| A row is an array | `2d-rows` | `2d-create`, `array-references` | 2 / 1 / 0 / 2 | easy, medium, exam |
| Diagonals, columns and neighbours | `2d-index-patterns` | `2d-traverse` | 1 / 1 / 1 / 5 | easy, medium, exam |

### 3. Class design I

| Concept | Id | Needs | Q / T / B / C | Levels |
|---|---|---|---|---|
| Classes and objects | `classes-objects` | `methods-return` | 1 / 0 / 0 / 5 | easy, medium |
| Constructors | `constructors` | `classes-objects` | 1 / 2 / 2 / 3 | easy, medium, exam |
| The default constructor | `default-constructor` | `constructors` | 1 / 0 / 1 / 0 | easy |
| Constructor overloading | `constructor-overloading` | `constructors` | 2 / 1 / 0 / 1 | easy |
| Object references | `object-references` | `classes-objects`, `parameter-passing` | 2 / 1 / 1 / 2 | medium, exam |
| Default values and null | `default-values` | `classes-objects` | 3 / 0 / 1 / 0 | medium |
| Local variable or field | `variable-scope` | `constructors` | 1 / 1 / 2 / 0 | easy, medium, exam |
| Objects inside arrays | `objects-in-arrays` | `object-references`, `array-basics` | 0 / 1 / 1 / 2 | medium, exam |
| Objects that hold objects | `composition` | `object-references` | 0 / 1 / 0 / 1 | exam |
| Reading a class diagram * | `class-diagrams` | `classes-objects` | 1 / 0 / 0 / 0 | questions only |

### 4. Class design II

| Concept | Id | Needs | Q / T / B / C | Levels |
|---|---|---|---|---|
| this for fields | `this-keyword` | `variable-scope` | 0 / 0 / 2 / 1 | easy, medium |
| this(...) between constructors | `constructor-this-call` | `this-keyword`, `constructor-overloading` | 1 / 1 / 0 / 1 | easy, medium |
| Encapsulation | `encapsulation` | `classes-objects` | 2 / 1 / 0 / 4 | easy, medium, exam |
| Getters and setters | `getters-setters` | `encapsulation`, `this-keyword` | 1 / 1 / 1 / 2 | easy, medium |
| Static variables | `static-fields` | `classes-objects` | 2 / 1 / 1 / 2 | easy, exam |
| Static methods | `static-methods` | `static-fields` | 1 / 0 / 0 / 2 | easy, medium |
| Access modifiers | `access-modifiers` | `encapsulation` | 3 / 0 / 0 / 0 | questions only |
| toString() | `to-string` | `classes-objects` | 1 / 0 / 0 / 2 | easy, exam |
| Abstract classes | `abstract-classes` | `overriding-basics` | 2 / 1 / 1 / 3 | easy, medium, exam |
| Replacing an inherited method | `overriding-basics` | `classes-objects` | 0 / 1 / 1 / 2 | medium, exam |
| Static blocks and first values * | `initialization-order` | `static-fields`, `constructors` | 0 / 1 / 0 / 0 | exam |

### 5. Inheritance I

| Concept | Id | Needs | Q / T / B / C | Levels |
|---|---|---|---|---|
| Superclass, subclass and extends | `inheritance-basics` | `encapsulation` | 0 / 0 / 1 / 4 | easy, medium, exam |
| Private members of a superclass | `inherited-private` | `inheritance-basics`, `access-modifiers` | 1 / 1 / 1 / 2 | medium, exam |
| super(...) | `super-constructor` | `inheritance-basics`, `constructors` | 2 / 2 / 1 / 3 | easy, medium |
| Constructor execution order | `constructor-order` | `super-constructor` | 1 / 3 / 0 / 0 | easy, medium, exam |
| Method overriding | `method-overriding` | `inheritance-basics`, `overriding-basics` | 2 / 1 / 2 / 4 | easy, medium, exam |
| super.method() | `super-method` | `method-overriding` | 2 / 3 / 1 / 5 | easy, medium, exam |
| The class Object | `object-class` | `inheritance-basics`, `to-string` | 2 / 0 / 1 / 0 | medium |
| Is a or has a | `is-a-has-a` | `inheritance-basics`, `composition` | 1 / 0 / 0 / 0 | questions only |
| Two fields with one name * | `field-hiding` | `inheritance-basics`, `variable-scope` | 1 / 2 / 0 / 0 | exam |

### 6. Inheritance II

| Concept | Id | Needs | Q / T / B / C | Levels |
|---|---|---|---|---|
| Reference type and object type | `superclass-references` | `method-overriding`, `object-references` | 2 / 0 / 0 / 0 | questions only |
| Dynamic dispatch | `dynamic-dispatch` | `superclass-references` | 3 / 3 / 0 / 2 | easy, medium, exam |
| One array for the whole family | `superclass-arrays` | `dynamic-dispatch`, `objects-in-arrays` | 0 / 1 / 0 / 4 | easy, medium, exam |
| instanceof | `instanceof` | `superclass-references` | 2 / 1 / 1 / 4 | easy, medium, exam |
| protected | `protected-access` | `inherited-private` | 1 / 1 / 2 / 2 | easy, medium |
| equals(Object) | `equals-method` | `object-class`, `instanceof` | 0 / 0 / 1 / 2 | medium, exam |
| Overloading compared with overriding | `method-overloading` | `method-overriding` | 1 / 1 / 2 / 0 | medium, exam |
| Planning a hierarchy | `hierarchy-design` | `method-overriding`, `is-a-has-a` | 1 / 0 / 0 / 4 | medium, exam |
| final methods * | `final-methods` | `method-overriding` | 1 / 0 / 0 / 0 | questions only |

### 7. Polymorphism and interfaces

| Concept | Id | Needs | Q / T / B / C | Levels |
|---|---|---|---|---|
| Downcasting and ClassCastException | `downcasting` | `instanceof` | 1 / 1 / 1 / 1 | easy, medium, exam |
| getClass() and the type of the object | `runtime-type` | `dynamic-dispatch` | 1 / 1 / 0 / 1 | easy, medium |
| Working with abstract types | `abstract-references` | `abstract-classes`, `dynamic-dispatch` | 1 / 1 / 0 / 2 | easy, exam |
| Interfaces | `interfaces` | `abstract-classes` | 2 / 1 / 1 / 2 | easy, exam |
| Interface references | `interface-references` | `interfaces`, `dynamic-dispatch` | 1 / 1 / 1 / 0 | easy, exam |
| Default methods * | `default-methods` | `interfaces` | 1 / 1 / 1 / 0 | exam |
| Comparable | `comparable` | `interfaces` | 1 / 2 / 2 / 3 | easy, medium, exam |
| Comparator | `comparator` | `comparable` | 1 / 1 / 1 / 2 | easy, medium, exam |
| Interfaces with one method | `functional-interfaces` | `interfaces` | 1 / 0 / 0 / 1 | medium |

### 8. Collections

| Concept | Id | Needs | Q / T / B / C | Levels |
|---|---|---|---|---|
| ArrayList | `arraylist` | `arrays-to-lists`, `object-references` | 2 / 1 / 0 / 3 | easy, medium, exam |
| Element types and wrapper classes | `arrays-to-lists` | `array-basics` | 1 / 0 / 1 / 0 | easy |
| Removing while looping | `removing-elements` | `arraylist` | 0 / 0 / 1 / 2 | easy, medium |
| Iterator and ListIterator | `iterators` | `arraylist` | 2 / 1 / 0 / 2 | easy, medium |
| Sorting and binary search | `sorting-searching` | `arraylist` | 2 / 0 / 1 / 1 | medium |
| LinkedList | `linkedlist` | `arraylist` | 1 / 1 / 0 / 1 | medium, exam |
| HashSet and set operations | `sets` | `arraylist` | 1 / 1 / 1 / 1 | easy, exam |
| TreeSet | `treeset` | `sets`, `comparable` | 2 / 1 / 0 / 1 | exam |
| HashMap | `hashmap` | `arraylist` | 2 / 1 / 1 / 2 | easy, medium, exam |
| PriorityQueue | `priority-queue` | `comparable` | 1 / 1 / 0 / 1 | medium |
| equals with hashCode | `hash-code` | `equals-method`, `sets` | 0 / 0 / 1 / 1 | exam |
| Choosing a collection | `choosing-collections` | `linkedlist`, `treeset`, `hashmap`, `priority-queue` | 13 / 0 / 0 / 0 | questions only |

### 9. Generics

| Concept | Id | Needs | Q / T / B / C | Levels |
|---|---|---|---|---|
| Generic classes | `generic-classes` | `arraylist` | 2 / 3 / 1 / 4 | easy, medium, exam |
| Generic methods | `generic-methods` | `generic-classes` | 3 / 2 / 1 / 1 | easy, exam |
| Bounds | `bounded-types` | `generic-methods`, `comparable` | 1 / 1 / 1 / 2 | medium, exam |
| A list of dogs is not a list of animals | `generic-inheritance` | `generic-classes`, `superclass-references` | 1 / 0 / 0 / 0 | questions only |
| Wildcards | `wildcards` | `generic-inheritance`, `bounded-types` | 1 / 1 / 0 / 1 | medium, exam |
| What Java forgets at run time | `type-erasure` | `generic-classes`, `static-fields` | 3 / 0 / 1 / 0 | medium |
| Linked nodes | `linked-nodes` | `generic-classes`, `object-references` | 0 / 1 / 0 / 1 | exam |

### 10. Exceptions, files and lambdas

| Concept | Id | Needs | Q / T / B / C | Levels |
|---|---|---|---|---|
| try and catch | `try-catch` | `methods-return`, `inheritance-basics` | 3 / 2 / 1 / 2 | easy, medium |
| finally | `finally-block` | `try-catch` | 2 / 2 / 0 / 0 | easy, exam |
| Checked exceptions and throws | `checked-exceptions` | `try-catch` | 2 / 0 / 1 / 1 | easy, medium |
| Throwing your own exceptions | `throwing` | `checked-exceptions`, `super-constructor` | 2 / 1 / 0 / 2 | easy, medium, exam |
| Writing text files | `file-writing` | `checked-exceptions` | 1 / 1 / 1 / 3 | easy, medium, exam |
| Reading text files | `file-reading` | `checked-exceptions`, `console-input` | 0 / 1 / 1 / 4 | easy, medium, exam |
| Lambda expressions | `lambdas` | `functional-interfaces` | 2 / 1 / 0 / 1 | medium |
| Lambdas with collections | `lambdas-collections` | `lambdas`, `arraylist`, `comparator` | 1 / 0 / 1 / 1 | medium |

## Gaps in the content

These concepts have fewer than three main exercises or no coding exercise. This is about the app and not about the student. The app never reports a gap as a weakness. Where nothing is left to practise, it says that there are not enough exercises to be sure, and that this is a limit of the app. The concepts with one or two exercises stay at "right, but few exercises", see [mastery-engine.md](mastery-engine.md).

| Concept | Main exercises | Coding exercise |
|---|---|---|
| Expressions, ++ and joining text (`expressions`) | 2 | no |
| Methods get copies (`parameter-passing`) | 2 | no |
| Array variables are references (`array-references`) | 1 | no |
| Reading from the keyboard (`console-input`) | 1 | yes |
| The default constructor (`default-constructor`) | 2 | no |
| Default values and null (`default-values`) | 4 | no |
| Local variable or field (`variable-scope`) | 4 | no |
| Objects that hold objects (`composition`) | 2 | yes |
| Reading a class diagram (`class-diagrams`) | 1 | no |
| Access modifiers (`access-modifiers`) | 3 | no |
| Static blocks and first values (`initialization-order`) | 1 | no |
| Constructor execution order (`constructor-order`) | 4 | no |
| The class Object (`object-class`) | 3 | no |
| Is a or has a (`is-a-has-a`) | 1 | no |
| Two fields with one name (`field-hiding`) | 3 | no |
| Reference type and object type (`superclass-references`) | 2 | no |
| Overloading compared with overriding (`method-overloading`) | 4 | no |
| final methods (`final-methods`) | 1 | no |
| Interface references (`interface-references`) | 3 | no |
| Default methods (`default-methods`) | 3 | no |
| Interfaces with one method (`functional-interfaces`) | 2 | yes |
| Element types and wrapper classes (`arrays-to-lists`) | 2 | no |
| equals with hashCode (`hash-code`) | 2 | yes |
| Choosing a collection (`choosing-collections`) | 13 | no |
| A list of dogs is not a list of animals (`generic-inheritance`) | 1 | no |
| What Java forgets at run time (`type-erasure`) | 4 | no |
| Linked nodes (`linked-nodes`) | 2 | yes |
| finally (`finally-block`) | 4 | no |

No exercise was invented to fill a gap. New exercises need a run on JDK 8 and are a content task of their own, see [curriculum-map.md](curriculum-map.md).
