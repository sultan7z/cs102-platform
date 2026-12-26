import { conceptById, exercises, exercisesOf, type Exercise } from './concepts.ts'
import type { Item } from './content.ts'
import { kindOfError, type ErrorKind } from './errors.ts'
import { alone, helpReader, last, type Works } from './evidence.ts'
import type { ConceptState } from './mastery.ts'
import { riyadhDay } from './progress.ts'
import type { Attempt } from './store.ts'

/** Days to wait before each review. Every right answer on time moves to the next wait, and a wrong one starts over. */
export const WAITS = [1, 3, 7, 14]
/** Something missed again and again comes back sooner. */
export const HARD_WAITS = [1, 2, 5, 10]
export const HARD_AFTER = 3
/** Days until a problem that was solved with help comes back with an empty file. */
export const REDO_AFTER = 3
/** Days after which something that went well is checked again. After the last one it is left alone. */
export const CHECK_WAITS = [7, 14, 30]
/** When nothing was solved alone yet, the first check comes earlier. */
const CHECK_SOON = 5
/** More than this is not asked for on one day. The rest waits, and the most urgent comes first. */
export const PER_DAY = 12
const CODE_PER_DAY = 3
const CHECKS_PER_DAY = 3
/** An assessment closer than this pulls its reviews forward, to this many days before it. */
const BEFORE_EXAM = 2
const EXAM_IS_NEAR = 14

/**
 * mistake  something that was wrong
 * redo     a problem that was solved with help
 * check    a concept that went well, to see whether it is still there
 */
export type Reason = 'mistake' | 'redo' | 'check'

export interface Review {
  key: string
  reason: Reason
  content: Item
  misses: number
  stage: number
  due: number
  /** Day of the last answer. */
  lastDay: number
  waits: number[]
  /** What happened on each day, oldest first. */
  days: { day: number; right: boolean; error?: ErrorKind }[]
  error?: ErrorKind
  /** The assessment that pulled this review forward. */
  before?: string
  concept?: string
}

const byDay = (all: Attempt[]) => {
  const days: Attempt[][] = []
  for (const a of all) {
    const now = days[days.length - 1]
    if (now && riyadhDay(now[0].at) === riyadhDay(a.at)) now.push(a)
    else days.push([a])
  }
  return days
}

/**
 * Builds the notebook from the saved answers. An item leaves after a right answer at the last stage.
 * Compared with Phase 1 an item can only come back earlier or leave sooner, so a finished one never returns.
 */
export function notebook(attempts: Attempt[]): Review[] {
  const byItem = new Map<string, Attempt[]>()
  for (const a of attempts) {
    // A run of code that had already passed is playing and not an answer.
    if (a.kind === 'lesson' || a.again) continue
    const key = `${a.topic}/${a.kind}/${a.item}`
    const own = byItem.get(key)
    if (own) own.push(a)
    else byItem.set(key, [a])
  }
  const reviews: Review[] = []
  for (const [key, all] of byItem) {
    if (all.every((a) => a.correct)) continue
    const exercise = exercises.get(`${all[0].topic}/${all[0].item}`)
    if (exercise?.kind !== all[0].kind) continue
    let review: Review | undefined
    let misses = 0
    const days: Review['days'] = []
    const ordered = [...all].sort((x, y) => x.at - y.at)
    const read = helpReader()
    const help = new Map(ordered.map((a) => [a, read(a)]))
    for (const tries of byDay(ordered)) {
      const day = riyadhDay(tries[0].at)
      // Test runs are part of writing code, so only the last run of a day counts.
      for (const a of exercise.kind === 'problem' ? tries.slice(-1) : tries) {
        if (!a.correct) {
          misses++
          const waits = misses >= HARD_AFTER ? HARD_WAITS : WAITS
          const error = kindOfError(a)
          review = { key, reason: 'mistake', content: exercise.content, misses, stage: 0, due: day + waits[0], waits, lastDay: day, days, error }
        } else if (review && day >= review.due) {
          // Old answers keep their old rule, so that a schedule finished before Phase 2 stays finished.
          const helped = a.id !== undefined && help.get(a)!.fresh
          // Remembered for longer than the next wait: that one is already proven.
          const jump = day - review.lastDay >= (review.waits[review.stage + 1] ?? Infinity) ? 2 : 1
          const stage: number = helped ? review.stage : review.stage + jump
          review = stage < review.waits.length ? { ...review, stage, due: day + review.waits[stage], lastDay: day } : undefined
        }
      }
      const right = tries.at(-1)!.correct && (exercise.kind === 'problem' || tries.every((a) => a.correct))
      days.push({ day, right, error: tries.map(kindOfError).find((x) => x) })
    }
    if (review) reviews.push(review)
  }
  return reviews.sort((a, b) => a.due - b.due || b.misses - a.misses)
}

/** Exercises that were wrong once and left the notebook, the newest first. */
export function solvedMistakes(attempts: Attempt[], open: Review[]) {
  const still = new Set(open.map((r) => r.key))
  const solved = new Map<string, { content: Item; at: number }>()
  const missed = new Set<string>()
  for (const a of attempts) {
    const key = `${a.topic}/${a.kind}/${a.item}`
    if (a.kind === 'lesson' || a.again || still.has(key)) continue
    if (!a.correct) missed.add(key)
    else if (missed.has(key)) {
      const exercise = exercises.get(`${a.topic}/${a.item}`)
      if (exercise?.kind === a.kind) solved.set(key, { content: exercise.content, at: a.at })
    }
  }
  return [...solved].map(([key, x]) => ({ key, ...x })).sort((a, b) => b.at - a.at)
}

/** Open mistakes by concept, only concepts with mistakes in at least two different exercises. */
export function repeatedConcepts(reviews: Review[]) {
  const concepts = new Map<string, Review[]>()
  for (const r of reviews) for (const c of conceptsOfReview(r)) concepts.set(c.id, [...concepts.get(c.id) ?? [], r])
  return [...concepts].map(([id, all]) => ({ concept: conceptById.get(id)!, reviews: all })).filter((x) => x.reviews.length > 1)
    .sort((a, b) => b.reviews.length - a.reviews.length || (a.concept.id < b.concept.id ? -1 : 1))
}

export const dueNow = (reviews: Review[], now: number) => reviews.filter((r) => r.due <= riyadhDay(now))

const keyOf = (e: Exercise) => `${e.topic}/${e.kind}/${e.id}`

/** Problems whose only solutions had help. They come back once in a while until one works alone. */
export function redos(works: Works, busy: Set<string>): Review[] {
  return [...works.values()].flatMap((w) => {
    const ok = w.seen.findLast((o) => o.ok)
    const key = keyOf(w.exercise)
    if (w.exercise.kind !== 'problem' || !ok || alone(w) || ok.help === 'unknown' || busy.has(key)) return []
    const { day } = last(w)!
    // The number of answers makes a new empty file for each repeat.
    return [{ key, reason: 'redo' as const, content: w.exercise.content, misses: w.seen.length, stage: 9, due: day + REDO_AFTER, waits: [REDO_AFTER], lastDay: day, days: w.seen.map((o) => ({ day: o.day, right: o.ok, error: o.error })) }]
  })
}

/** An exercise to look at a concept again: one that is still new, at the level reached so far, or else the one that was not seen for longest. */
export function pickFor(concept: string, works: Works, avoid: (e: Exercise) => boolean, kinds?: string[]): Exercise | undefined {
  const all = exercisesOf(concept).main.filter((e) => !avoid(e) && (!kinds || kinds.includes(e.kind)))
  const fresh = all.find((e) => !works.get(e.key)?.events.length)
  if (fresh) return fresh
  return all.filter((e) => !works.get(e.key)!.open).sort((a, b) => works.get(a.key)!.events.at(-1)!.at - works.get(b.key)!.events.at(-1)!.at)[0]
}

/** Concepts that went well are checked a few times with growing waits, and then never again. */
export function checks(states: Iterable<ConceptState>, works: Works, reviews: Review[]): Review[] {
  const visited = new Set([...works.values()].map((w) => w.exercise.topic))
  const open = new Set(reviews.flatMap((r) => exercises.get(`${r.content.topic}/${r.content.item.id}`)!.main))
  const taken = new Set<string>()
  const found: Review[] = []
  for (const s of states) {
    const { concept, kept, lastDay, performance, code } = s
    if (lastDay === undefined || open.has(concept.id) || (performance ?? 0) < 0.6 || kept.days >= CHECK_WAITS.length) continue
    const wait = kept.days === 0 && code.offered > 0 && code.alone === 0 ? CHECK_SOON : CHECK_WAITS[kept.days]
    // Reading an answer is quick. Code comes back through the notebook and the recommendations.
    const avoid = (e: Exercise) => taken.has(e.key) || !visited.has(e.topic)
    const pick = pickFor(concept.id, works, avoid, ['question', 'trace', 'bug']) ?? pickFor(concept.id, works, avoid)
    if (!pick) continue
    taken.add(pick.key)
    found.push({ key: keyOf(pick), reason: 'check', content: pick.content, concept: concept.id, misses: 0, stage: kept.days, due: lastDay + wait, waits: CHECK_WAITS, lastDay, days: [] })
  }
  return found
}

export interface Queue { today: Review[]; /** Due, but more than a day should hold. */ waiting: Review[]; later: Review[] }

/** Orders all reviews. An assessment that comes soon pulls the ones of its topics forward, once. */
export function schedule(all: Review[], now: number, exam?: { id: string; day: number; covers: string[] }): Queue {
  const today = riyadhDay(now)
  const near = exam && exam.day >= today && exam.day - today <= EXAM_IS_NEAR
  const timed = all.map((r) => {
    const target = near ? Math.max(today, exam.day - BEFORE_EXAM) : 0
    const pull = near && r.reason !== 'check' && exam.covers.includes(r.content.topic) && r.due > target && r.lastDay < target - 1
    return pull ? { ...r, due: target, before: exam.id } : r
  })
  const covered = (r: Review) => (near && exam.covers.includes(r.content.topic) ? 1 : 0)
  /** Overdue days, misses and the next assessment all make a review more urgent. */
  const value = (r: Review) => Math.min(today - r.due, 14) + r.misses * 2 * (r.reason === 'mistake' ? 1 : 0) + covered(r) * 5 + (r.reason === 'check' ? -20 : r.reason === 'redo' ? -5 : 0)
  const due = timed.filter((r) => r.due <= today).sort((a, b) => value(b) - value(a) || (a.key < b.key ? -1 : 1))
  let programs = 0
  const some = due.filter((r) => r.reason !== 'check' && (r.content.kind !== 'problem' || ++programs <= CODE_PER_DAY))
  const checking = due.filter((r) => r.reason === 'check')
  const chosen = [...some.slice(0, PER_DAY), ...checking.slice(0, Math.min(CHECKS_PER_DAY, Math.max(0, PER_DAY - some.length)))]
  return { today: chosen, waiting: due.filter((r) => !chosen.includes(r)), later: timed.filter((r) => r.due > today).sort((a, b) => a.due - b.due || b.misses - a.misses || (a.key < b.key ? -1 : 1)) }
}

/** The last statement of the program, because many questions share the same prompt. */
export const clueOf = ({ kind, item }: Item) => (kind === 'question' ? item.code?.split('\n').map((l) => l.trim()).filter((l) => /\w/.test(l)).at(-1) : undefined)
export const titleOf = ({ item }: Item) => ('title' in item ? item.title : item.prompt)
export const conceptsOfReview = (r: Review) => exercises.get(`${r.content.topic}/${r.content.item.id}`)!.main.map((id) => conceptById.get(id)!)
