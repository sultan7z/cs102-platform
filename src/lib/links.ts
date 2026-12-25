import type { Kind } from './store.ts'

const SINGLE = ['trace', 'bug', 'problem']

/** The page of one part of a topic. Lessons and quizzes have one page, everything else has one for each item. */
export const partLink = (topic: string, kind: Kind, item?: string) => `#/t/${topic}/${kind}${item && SINGLE.includes(kind) ? `/${item}` : ''}`

export const PART_NAMES: Record<Kind, string> = { lesson: 'Lesson', question: 'Quiz', trace: 'Tracing', bug: 'Find the bug', problem: 'Write code' }
export const ACTIONS: Record<Kind, string> = { lesson: 'Read the lesson', question: 'Take the quiz', trace: 'Trace a program', bug: 'Find a bug', problem: 'Write some code' }
export const LEVELS = { easy: 'Easy', medium: 'Medium', exam: 'Exam level' }
