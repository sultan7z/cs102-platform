import type { Assessment } from '../../content/course.ts'
import type { Topic } from '../../content/types.ts'
import { itemsOf, topicContent } from './content.ts'
import type { Attempt, Kind, Settings } from './store.ts'

const WEIGHTS: Record<Kind, number> = { lesson: 1, question: 3, trace: 4, bug: 2, problem: 6 }
export const READY = 0.6

export const latest = (attempts: Attempt[]) => new Map(attempts.map((a) => [`${a.topic}/${a.item}`, a]))

export type Status = 'right' | 'wrong' | 'open'
export interface Group { kind: Kind; cells: Status[] }

/** The latest result of every item, grouped by kind. */
export function statuses(topic: Topic, attempts: Attempt[]): Group[] {
  const last = latest(attempts)
  const status = (id: string): Status => { const a = last.get(`${topic.id}/${id}`); return !a ? 'open' : a.correct ? 'right' : 'wrong' }
  const items = itemsOf(topic)
  return [{ kind: 'lesson', cells: [status('lesson')] }, ...(['question', 'trace', 'bug', 'problem'] as const).map((kind) => ({ kind, cells: items.filter((i) => i.kind === kind).map((i) => status(i.item.id)) }))]
}

export interface Part { kind: Kind; done: number; total: number; next?: string }

export function topicProgress(topic: Topic, attempts: Attempt[]) {
  const last = latest(attempts)
  const correct = (id: string) => last.get(`${topic.id}/${id}`)?.correct === true
  const parts: Part[] = [{ kind: 'lesson', done: correct('lesson') ? 1 : 0, total: 1, next: 'lesson' }]
  for (const kind of ['question', 'trace', 'bug', 'problem'] as const) {
    const ids = itemsOf(topic).filter((i) => i.kind === kind).map((i) => i.item.id)
    if (!ids.length) continue
    const open = ids.filter((id) => !correct(id))
    parts.push({ kind, done: ids.length - open.length, total: ids.length, next: open.find((id) => !last.has(`${topic.id}/${id}`)) ?? open[0] })
  }
  const weight = parts.reduce((sum, p) => sum + WEIGHTS[p.kind], 0)
  const mastery = parts.reduce((sum, p) => sum + (WEIGHTS[p.kind] * p.done) / p.total, 0) / weight
  return { parts, mastery }
}

export const riyadhDay = (t: number) => Math.floor((t + 3 * 3600_000) / 86_400_000)
export const daysUntil = (iso: string, now: number) => riyadhDay(Date.parse(iso)) - riyadhDay(now)

/** An assessment stays "next" until the end of its day in Riyadh. */
export const nextAssessment = (all: Assessment[], now: number) => all.find((a) => daysUntil(a.start, now) >= 0)

export interface Suggestion { topic: string; kind: Kind; item?: string; mastery: number; reason: 'start' | 'continue' | 'weakest' }

/** Picks the first covered topic that is not ready yet, or the weakest one once all are ready. */
export function suggest(covered: Topic[], attempts: Attempt[]): Suggestion | undefined {
  const scored = covered.map((topic) => ({ topic, ...topicProgress(topic, attempts) }))
  const weakest = [...scored].sort((a, b) => a.mastery - b.mastery)[0]
  const focus = scored.find((s) => s.mastery < READY) ?? weakest
  if (!focus || focus.mastery >= 1) return undefined
  const part = focus.parts[0].done === 0 ? focus.parts[0] : focus.parts.filter((p) => p.done < p.total).sort((a, b) => a.done / a.total - b.done / b.total)[0]
  const reason = focus.mastery === 0 ? 'start' : focus.mastery < READY ? 'continue' : 'weakest'
  return { topic: focus.topic.id, kind: part.kind, item: part.next, mastery: focus.mastery, reason }
}

/** Topics of the next assessment, and what to do next in them. */
export function planFor(next: Assessment | undefined, presets: Settings['presets'], attempts: Attempt[]) {
  const covers = next ? presets[next.id]?.covers ?? next.covers : []
  const covered = covers.map(topicContent).filter((t): t is Topic => !!t)
  return { covered, suggestion: suggest(covered, attempts) }
}

export const pathOf = (s: Suggestion) => `t/${s.topic}/${s.kind}${s.item && ['trace', 'bug', 'problem'].includes(s.kind) ? `/${s.item}` : ''}`

export function compareOutput(expected: string, given: string) {
  const clean = (s: string) => s.replace(/\r/g, '').trimEnd().split('\n').map((l) => l.trimEnd())
  const want = clean(expected)
  const got = given.trim() ? clean(given) : []
  const lines = Array.from({ length: Math.max(want.length, got.length) }, (_, i) => ({ want: want[i], got: got[i], same: want[i] === got[i] }))
  return { lines, correct: lines.every((l) => l.same) }
}
