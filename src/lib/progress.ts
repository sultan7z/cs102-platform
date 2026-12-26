import type { Assessment } from '../../content/course.ts'
import type { Topic } from '../../content/types.ts'
import { itemsOf } from './content.ts'
import type { Attempt, Kind } from './store.ts'

/** Used for completion only. How well something is known is worked out in mastery.ts. */
const WEIGHTS: Record<Kind, number> = { lesson: 1, question: 3, trace: 4, bug: 2, problem: 6 }

/** The newest answer to each exercise. Playing with code that already passed is not an answer. */
export const latest = (attempts: Attempt[]) => {
  const all = new Map<string, Attempt>()
  for (const a of attempts) if (!a.again) all.set(`${a.topic}/${a.item}`, a)
  return all
}

export interface Part { kind: Kind; done: number; total: number; next?: string }

/** How much of a topic is finished. It says nothing about how well: a topic can be 60% finished without any code. */
export function topicProgress(topic: Topic, attempts: Attempt[], last = latest(attempts)) {
  const correct = (id: string) => last.get(`${topic.id}/${id}`)?.correct === true
  const parts: Part[] = [{ kind: 'lesson', done: correct('lesson') ? 1 : 0, total: 1, next: 'lesson' }]
  for (const kind of ['question', 'trace', 'bug', 'problem'] as const) {
    const ids = itemsOf(topic).filter((i) => i.kind === kind).map((i) => i.item.id)
    if (!ids.length) continue
    const open = ids.filter((id) => !correct(id))
    parts.push({ kind, done: ids.length - open.length, total: ids.length, next: open.find((id) => !last.has(`${topic.id}/${id}`)) ?? open[0] })
  }
  const weight = parts.reduce((sum, p) => sum + WEIGHTS[p.kind], 0)
  const completion = parts.reduce((sum, p) => sum + (WEIGHTS[p.kind] * p.done) / p.total, 0) / weight
  return { parts, completion }
}

export const riyadhDay = (t: number) => Math.floor((t + 3 * 3600_000) / 86_400_000)
export const daysUntil = (iso: string, now: number) => riyadhDay(Date.parse(iso)) - riyadhDay(now)

/** An assessment stays "next" until the end of its day in Riyadh. */
export const nextAssessment = <A extends Assessment>(all: A[], now: number) => all.find((a) => daysUntil(a.start, now) >= 0)

export function compareOutput(expected: string, given: string) {
  const clean = (s: string) => s.replace(/\r/g, '').trimEnd().split('\n').map((l) => l.trimEnd())
  const want = clean(expected)
  const got = given.trim() ? clean(given) : []
  const lines = Array.from({ length: Math.max(want.length, got.length) }, (_, i) => ({ want: want[i], got: got[i], same: want[i] === got[i] }))
  return { lines, correct: lines.every((l) => l.same) }
}
