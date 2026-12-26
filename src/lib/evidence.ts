import { exercises, type Exercise } from './concepts.ts'
import { kindOfError, type ErrorKind } from './errors.ts'
import { riyadhDay } from './progress.ts'
import type { Attempt } from './store.ts'

/** After this many days without an exercise, a right answer shows memory and not only that the solution was just read. */
export const KEPT_DAYS = 3

/** How much help an answer had. `unknown` is an old answer without a record, which is not the same as no help. */
export type Help = 'none' | 'hints' | 'steps' | 'solution' | 'unknown'
/** Worth of a right answer. Design decisions, see docs/mastery-engine.md. */
export const CREDIT: Record<Help, number> = { none: 1, unknown: 0.8, hints: 0.7, steps: 0.5, solution: 0.2 }
/** Right again soon after a wrong answer or after the solution was read. */
const SOON = 0.7
/** The last hint of a problem describes the steps of the program. The ones before it name the idea. */
const STEP_HINT = 3

/** One answer with everything that can be said about it. Only `Attempt` is saved, the rest is worked out here. */
export interface LearningEvent {
  id: string
  at: number
  day: number
  exercise: Exercise
  correct: boolean
  /** 1 for the first answer to this exercise ever. */
  number: number
  help: Help
  hints?: number
  /** Days since the solution was last open. */
  shownDaysAgo?: number
  /** The code had already passed, so it is not evidence. */
  again: boolean
  exam?: string
  review: boolean
  session?: string
  seconds?: number
  error?: ErrorKind
  /** From before Phase 2. */
  old: boolean
}

function helpOf(a: Attempt, daysAgo: number | undefined): Help {
  if (a.kind !== 'problem' || a.exam !== undefined) return 'none'
  if (daysAgo === 0) return 'solution'
  if (a.hints === undefined) return 'unknown'
  return a.hints >= STEP_HINT ? 'steps' : a.hints > 0 ? 'hints' : 'none'
}

/** All answers to exercises that exist, oldest first. */
export function learningEvents(attempts: Attempt[]): LearningEvent[] {
  const count = new Map<string, number>()
  const ordered = attempts.every((a, i) => !i || attempts[i - 1].at <= a.at) ? attempts : [...attempts].sort((a, b) => a.at - b.at)
  return ordered.flatMap((a) => {
    const exercise = exercises.get(`${a.topic}/${a.item}`)
    if (!exercise || exercise.kind !== a.kind) return []
    const number = (count.get(exercise.key) ?? 0) + 1
    count.set(exercise.key, number)
    const day = riyadhDay(a.at)
    const shownDaysAgo = a.shown === undefined ? undefined : Math.max(0, day - riyadhDay(a.shown))
    return [{
      id: a.id ?? `${a.at}-${exercise.key}`, at: a.at, day, exercise, correct: a.correct, number, help: helpOf(a, shownDaysAgo), hints: a.hints, shownDaysAgo,
      again: !!a.again, exam: a.exam, review: !!a.review, session: a.session, seconds: a.seconds, error: kindOfError(a), old: a.id === undefined,
    }]
  })
}

/** What one day says about one exercise. Several tries on one day are one piece of evidence. */
export interface Observation {
  day: number
  at: number
  ok: boolean
  /** 0 for wrong, up to 1 for right without any help. */
  credit: number
  help: Help
  /** The exercise had been right before and was not touched for KEPT_DAYS. */
  kept: boolean
  exam: boolean
  error?: ErrorKind
}

/** Everything known about one exercise. */
export interface Work {
  exercise: Exercise
  events: LearningEvent[]
  seen: Observation[]
  /** Last three observations, the newest counts most. */
  strength: number
  /** A problem that is being worked on today, or that never passed. It is unfinished and not a failure. */
  open: boolean
}

export const last = (r: Work): Observation | undefined => r.seen[r.seen.length - 1]
/** Solved by itself: the newest right answer had no help. */
export const alone = (r: Work) => { const o = r.seen.findLast((x) => x.ok); return !!o && o.help === 'none' && o.credit === 1 }

export function strengthOf(seen: Observation[]) {
  const newest = seen.slice(-3).reverse()
  const weights = [3, 2, 1].slice(0, newest.length)
  return newest.reduce((sum, o, i) => sum + o.credit * weights[i], 0) / (weights.reduce((a, b) => a + b, 0) || 1)
}

/** Puts one more right day behind the others, or nothing if it shows nothing new. */
function rightDay(seen: Observation[], e: LearningEvent, base: number): Observation[] {
  const before = seen[seen.length - 1]
  const gap = before ? e.day - before.day : Infinity
  const kept = gap >= KEPT_DAYS && seen.some((o) => o.ok)
  let credit = base
  if (e.shownDaysAgo !== undefined && e.shownDaysAgo > 0 && e.shownDaysAgo < KEPT_DAYS) credit = Math.min(credit, SOON)
  // The answer of everything except code is shown after a try. For code only help makes a success smaller.
  if (before && gap < KEPT_DAYS && before.credit < 1 && (before.ok || e.exercise.kind !== 'problem')) credit = Math.min(credit, SOON)
  // Right today and right again tomorrow is the same knowledge. It counts only when it is better than before.
  if (before?.ok && gap < KEPT_DAYS && credit <= before.credit) return seen
  return [...seen, { day: e.day, at: e.at, ok: true, credit, help: e.help, kept, exam: e.exam !== undefined }]
}

const wrongDay = (seen: Observation[], e: LearningEvent): Observation[] => {
  const before = seen[seen.length - 1]
  const kept = !!before && e.day - before.day >= KEPT_DAYS && seen.some((o) => o.ok)
  return [...seen, { day: e.day, at: e.at, ok: false, credit: 0, help: e.help, kept, exam: e.exam !== undefined, error: e.error }]
}

const byDay = (events: LearningEvent[]) => {
  const days: LearningEvent[][] = []
  for (const e of events) {
    const now = days[days.length - 1]
    if (now && now[0].day === e.day) now.push(e)
    else days.push([e])
  }
  return days
}

/** The answer is shown after every try, so only a day without any mistake is a right day. */
function readAnswers(events: LearningEvent[]) {
  let seen: Observation[] = []
  for (const day of byDay(events)) {
    const wrong = day.find((e) => !e.correct)
    seen = wrong ? wrongDay(seen, wrong) : rightDay(seen, day[0], 1)
  }
  return { seen, open: false }
}

/**
 * Writing code means trying. Runs that fail before the first success are part of the work and cost nothing.
 * A failure counts in an exam, in a repeat, or when a day ends and the problem was never solved.
 */
function readCode(all: LearningEvent[], today: number) {
  const days = byDay(all.filter((e) => !e.again))
  let seen: Observation[] = []
  let open = false
  days.forEach((day, i) => {
    for (const e of day.filter((x) => x.exam !== undefined)) seen = e.correct ? rightDay(seen, e, 1) : wrongDay(seen, e)
    const runs = day.filter((x) => x.exam === undefined)
    if (!runs.length) return
    const pass = runs.find((e) => e.correct)
    const solved = seen.some((o) => o.ok)
    // An old run after a success may be the same code again, so it can not show that anything was kept.
    if (pass) { if (!(pass.old && solved)) seen = rightDay(seen, pass, CREDIT[pass.help]); return }
    const fail = runs[runs.length - 1]
    const later = days.slice(i + 1).some((d) => d.some((e) => e.correct))
    if (fail.review || (fail.old && solved)) seen = wrongDay(seen, fail)
    else if (!later && !solved) {
      open = true
      if (day[0].day < today) seen = wrongDay(seen, fail)
    }
  })
  // Three days of trying one problem are one unsolved problem and not three failures.
  if (!seen.some((o) => o.ok || o.exam)) seen = seen.slice(-1)
  return { seen, open }
}

export type Works = Map<string, Work>

export function readWork(attempts: Attempt[], now: number): Works {
  const groups = new Map<string, LearningEvent[]>()
  for (const e of learningEvents(attempts)) {
    const own = groups.get(e.exercise.key)
    if (own) own.push(e)
    else groups.set(e.exercise.key, [e])
  }
  const today = riyadhDay(now)
  return new Map([...groups].map(([key, events]) => {
    const { exercise } = events[0]
    const { seen, open } = exercise.kind === 'problem' ? readCode(events, today) : readAnswers(events)
    return [key, { exercise, events, seen, open, strength: strengthOf(seen) }]
  }))
}
