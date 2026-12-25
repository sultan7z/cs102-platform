import { outline } from '../../content/course.ts'
import { topics } from '../../content/index.ts'
import type { Bug, Problem, Question, Topic, Trace } from '../../content/types.ts'

export interface RecordedTrace { output: string; steps: { file: string; line: number; output: string }[] }
export interface RecordedBug { file: string; line: number; expected: string; actual: string }
export interface RecordedProblem { tests: string[] }

const recorded = import.meta.glob<Record<string, unknown>>('../../content/recorded/*.json', { eager: true, import: 'default' })

const facts = <T>(topic: string, item: string) => recorded[`../../content/recorded/${topic}.json`]?.[item] as T

export const exampleOutput = (topic: string) => facts<{ output: string }>(topic, 'example').output
export const traceFacts = (topic: string, id: string) => facts<RecordedTrace>(topic, id)
export const bugFacts = (topic: string, id: string) => facts<RecordedBug>(topic, id)
export const problemFacts = (topic: string, id: string) => facts<RecordedProblem>(topic, id)

const byId = new Map(topics.map((t) => [t.id, t]))
export const topicContent = (id: string): Topic | undefined => byId.get(id)
export const topicInfo = (id: string) => outline.find((t) => t.id === id)!

export const allQuestions = (t: Topic): Question[] => [...t.lesson.check, ...t.quiz]

export type Item =
  | { kind: 'question'; topic: string; item: Question }
  | { kind: 'trace'; topic: string; item: Trace }
  | { kind: 'bug'; topic: string; item: Bug }
  | { kind: 'problem'; topic: string; item: Problem }

export const itemsOf = (t: Topic): Item[] => [
  ...allQuestions(t).map((item) => ({ kind: 'question' as const, topic: t.id, item })),
  ...t.traces.map((item) => ({ kind: 'trace' as const, topic: t.id, item })),
  ...t.bugs.map((item) => ({ kind: 'bug' as const, topic: t.id, item })),
  ...t.problems.map((item) => ({ kind: 'problem' as const, topic: t.id, item })),
]
