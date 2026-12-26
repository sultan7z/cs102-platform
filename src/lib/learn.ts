import { assessments, outline, type Assessment } from '../../content/course.ts'
import { readWork } from './evidence.ts'
import { readMastery } from './mastery.ts'
import { daysUntil, nextAssessment, riyadhDay } from './progress.ts'
import { recommend } from './recommend.ts'
import { checks, notebook, redos, schedule, solvedMistakes } from './review.ts'
import { useStore, type State } from './store.ts'

type Input = Pick<State, 'attempts' | 'exams' | 'settings' | 'learning'>

/** The assessments of the course and the ones the student added, by date. */
export const allAssessments = (custom: State['settings']['custom'] = []): (Assessment & { own?: true })[] =>
  [...assessments, ...custom.map((c) => ({ ...c, timeNote: '', weight: 0, own: true as const }))].sort((a, b) => Date.parse(a.start) - Date.parse(b.start))

export const titleOfExam = (id: string, custom?: State['settings']['custom']) => allAssessments(custom).find((a) => a.id === id)?.title ?? 'Exam'

/** Everything the app works out from the answers. It is the only place where the parts meet, and it saves nothing. */
export function learn({ attempts, exams, settings, learning }: Input, now: number) {
  const works = readWork(attempts, now)
  const mastery = readMastery(attempts, works)
  const next = nextAssessment(allAssessments(settings.custom), now)
  const covers = next ? settings.presets[next.id]?.covers ?? next.covers : outline.map((o) => o.id)
  const plan = outline.map((o) => o.id).filter((id) => covers.includes(id) && mastery.topics.has(id))
  const exam = next && { id: next.id, day: riyadhDay(now) + daysUntil(next.start, now), covers: plan }
  const mistakes = notebook(attempts)
  const repeats = [...mistakes, ...redos(works, new Set(mistakes.map((r) => r.key)))]
  const queue = schedule([...repeats, ...checks(mastery.concepts.values(), works, repeats)], now, exam)
  const lessons = new Set(attempts.filter((a) => a.kind === 'lesson').map((a) => a.topic))
  const visited = new Set([...works.values()].map((w) => w.exercise.topic))
  const finished = exams.filter((e) => e.finishedAt)
  const advice = recommend({ mastery, works, queue, plan, exam, lessons, visited, lastTopic: attempts.at(-1)?.topic, now, skipped: learning.skipped, lastExamDay: finished.length ? Math.max(...finished.map((e) => riyadhDay(e.finishedAt!))) : undefined })
  const resolved = solvedMistakes(attempts, mistakes)
  return { works, mastery, mistakes, resolved, queue, next, plan, visited, lessons, advice }
}
export type Learned = ReturnType<typeof learn>

let memory: { input: Input; day: number; result: Learned } | undefined

/** The same answers on the same day give the same result, so the work is done once for all parts of a page. */
export function learnOnce(input: Input, now: number): Learned {
  const day = riyadhDay(now)
  if (memory?.day === day && memory.input.attempts === input.attempts && memory.input.exams === input.exams && memory.input.settings === input.settings && memory.input.learning === input.learning) return memory.result
  const result = learn(input, now)
  memory = { input, day, result }
  return result
}

export const useLearning = () => learnOnce(useStore(), Date.now())
