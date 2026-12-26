import type { Topic } from '../../content/types.ts'
import { itemsOf } from './content.ts'
import { latest, riyadhDay, topicProgress, type Part } from './progress.ts'
import type { Review } from './review.ts'
import type { Attempt, Draft } from './store.ts'

const DAY_MS = 86_400_000
const keyOf = (a: Attempt) => `${a.topic}/${a.kind}/${a.item}`

export interface Day { day: number; right: number; missed: number }

/** One entry for each exercise of a day. The last answer of that day decides, so repeating an easy question changes nothing. */
function perDay(attempts: Attempt[]) {
  const days = new Map<number, Map<string, boolean>>()
  for (const a of attempts) {
    if (a.kind === 'lesson') continue
    const day = riyadhDay(a.at)
    if (!days.has(day)) days.set(day, new Map())
    days.get(day)!.set(keyOf(a), a.correct)
  }
  return days
}

/** The last `length` days in Riyadh, oldest first. Days without work are included as zero. */
export function recentDays(attempts: Attempt[], now: number, length = 7): Day[] {
  const days = perDay(attempts)
  const today = riyadhDay(now)
  return Array.from({ length }, (_, i) => {
    const day = today - length + 1 + i
    const results = [...days.get(day)?.values() ?? []]
    const right = results.filter(Boolean).length
    return { day, right, missed: results.length - right }
  })
}

/** Noon in Riyadh on that day, for showing its date. */
export const timeOf = (day: number) => day * DAY_MS + 9 * 3600_000

/** Days in a row with at least one answer. Today may still be empty without ending it. */
export function streak(attempts: Attempt[], now: number) {
  const days = new Set(attempts.map((a) => riyadhDay(a.at)))
  let day = riyadhDay(now)
  if (!days.has(day)) day--
  let length = 0
  while (days.has(day - length)) length++
  return length
}

/** Code problems that passed all tests at least once, and how many of them before the solution was opened. */
export function solvedProblems(attempts: Attempt[], drafts: Record<string, Draft>) {
  const first = new Map<string, number>()
  for (const a of attempts) {
    const id = `${a.topic}/${a.item}`
    if (a.kind === 'problem' && a.correct) first.set(id, Math.min(a.at, first.get(id) ?? Infinity))
  }
  const alone = [...first].filter(([id, at]) => !(drafts[id]?.seen && drafts[id].seen < at)).length
  return { solved: first.size, alone }
}

/** Open mistakes for each topic, most first. */
export function weakSpots(reviews: Review[]) {
  const topics = new Map<string, number>()
  for (const r of reviews) topics.set(r.content.topic, (topics.get(r.content.topic) ?? 0) + 1)
  return [...topics].map(([topic, open]) => ({ topic, open })).sort((a, b) => b.open - a.open)
}

/** Rough working time in minutes. These numbers are assumptions, not measurements. */
export const MINUTES = { lesson: 5, section: 2, question: 1, trace: 4, bug: 3, problem: { easy: 8, medium: 12, exam: 20 } }

export function minutesLeft(topic: Topic, attempts: Attempt[]) {
  const last = latest(attempts)
  const right = { get: (item: string) => last.get(`${topic.id}/${item}`)?.correct }
  const lesson = right.get('lesson') ? 0 : MINUTES.lesson + MINUTES.section * topic.lesson.sections.length
  const items = itemsOf(topic).filter((i) => !right.get(i.item.id))
  const total = items.reduce((sum, i) => sum + (i.kind === 'problem' ? MINUTES.problem[i.item.level] : MINUTES[i.kind]), lesson)
  return Math.ceil(total / 5) * 5
}

/** The next open part of a topic: the lesson first, then the part with the smallest share done. */
export function nextPart(topic: Topic, attempts: Attempt[]): Part | undefined {
  const { parts } = topicProgress(topic, attempts)
  if (!parts[0].done) return parts[0]
  return parts.filter((p) => p.done < p.total).sort((a, b) => a.done / a.total - b.done / b.total)[0]
}
