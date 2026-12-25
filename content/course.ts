import type { TopicInfo } from './types.ts'

/** Reorder this list to change the course order everywhere in the app. */
export const outline: TopicInfo[] = [
  { id: 'cs101-review', title: 'CS101 review', className: 'Cs101Review', weeks: 'Week 1', summary: 'Types, strings, loops, methods and arrays' },
  { id: 'arrays-2d', title: '2D arrays', className: 'Arrays2D', weeks: 'Week 2', summary: 'Declaration, access and traversal' },
  { id: 'class-design-1', title: 'Class design I', className: 'ClassDesign1', weeks: 'Week 3', summary: 'Fields, methods and constructors' },
  { id: 'class-design-2', title: 'Class design II', className: 'ClassDesign2', weeks: 'Week 4', summary: 'this, encapsulation, static, access and abstract classes' },
  { id: 'inheritance-1', title: 'Inheritance I', className: 'Inheritance1', weeks: 'Week 5', summary: 'Object, extends and super' },
  { id: 'inheritance-2', title: 'Inheritance II', className: 'Inheritance2', weeks: 'Weeks 6-7', summary: 'Superclass references, instanceof and protected' },
  { id: 'polymorphism', title: 'Polymorphism and interfaces', className: 'Polymorphism', weeks: 'Week 8', summary: 'Casting, abstract methods, Comparable and Comparator' },
  { id: 'collections', title: 'Collections', className: 'Collections', weeks: 'Weeks 9-11', summary: 'Lists, sets, maps, queues and iterators' },
  { id: 'generics', title: 'Generics', className: 'Generics', weeks: 'Weeks 12-13', summary: 'Generic types, methods and classes' },
  { id: 'exceptions-files-lambdas', title: 'Exceptions, files and lambdas', className: 'ExceptionsFilesLambdas', weeks: 'Not in the weekly schedule', summary: 'Exception handling, text files and lambda expressions', confirmTiming: true },
]

export interface Assessment {
  id: string
  title: string
  /** Local time in Asia/Riyadh, which is UTC+3 all year. */
  start: string
  timeNote: string
  minutes: number
  /** The syllabus gives the end time too, so `minutes` is a fact and not an assumption. */
  timed?: true
  weight: number
  covers: string[]
  mix: { questions: number; traces: number; bugs: number; problems: number }
}

const through = (id: string) => outline.slice(0, outline.findIndex((t) => t.id === id) + 1).map((t) => t.id)

/** Dates and weights come from the syllabus. Minutes for quizzes, coverage and question mix are assumptions. */
export const assessments: Assessment[] = [
  { id: 'quiz-1', title: 'Quiz 1', start: '2027-01-06T08:00:00+03:00', timeNote: 'during class', minutes: 20, weight: 5, covers: through('class-design-2'), mix: { questions: 8, traces: 2, bugs: 1, problems: 1 } },
  { id: 'major-1', title: 'Major Exam 1', start: '2027-01-16T12:00:00+03:00', timeNote: '12:00-13:30', minutes: 90, timed: true, weight: 15, covers: through('inheritance-1'), mix: { questions: 15, traces: 5, bugs: 3, problems: 3 } },
  { id: 'quiz-2', title: 'Quiz 2', start: '2027-03-31T08:00:00+03:00', timeNote: 'during class', minutes: 20, weight: 5, covers: ['inheritance-2', 'polymorphism', 'collections'], mix: { questions: 8, traces: 2, bugs: 1, problems: 1 } },
  { id: 'major-2', title: 'Major Exam 2', start: '2027-04-10T12:00:00+03:00', timeNote: '12:00-13:30', minutes: 90, timed: true, weight: 15, covers: ['inheritance-2', 'polymorphism', 'collections'], mix: { questions: 15, traces: 5, bugs: 3, problems: 3 } },
  { id: 'final', title: 'Final exam', start: '2027-05-02T12:30:00+03:00', timeNote: '12:30, comprehensive', minutes: 120, weight: 40, covers: outline.map((t) => t.id), mix: { questions: 20, traces: 6, bugs: 4, problems: 4 } },
]

/** Everything that counts towards the grade. The weights add up to 100. */
export const gradeParts: { id: string; title: string; weight: number }[] = [
  { id: 'labs', title: 'Labs', weight: 5 },
  { id: 'attendance', title: 'Attendance', weight: 5 },
  { id: 'project', title: 'Project', weight: 10 },
  ...assessments,
]
