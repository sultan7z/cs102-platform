import { topics } from '../../content/index.ts'
import { conceptById, exercises, type Exercise, type ExerciseKind } from './concepts.ts'
import { learningEvents } from './evidence.ts'
import type { Learned } from './learn.ts'
import type { Standing } from './mastery.ts'
import { riyadhDay } from './progress.ts'
import { linkTo, minutesFor, nextFor } from './recommend.ts'
import { MINUTES } from './stats.ts'
import type { Attempt, StudySession, StudyStep } from './store.ts'

/** What a step is for. The order is the order inside a session. */
export const ROLES = {
  review: 'Repeat what is due',
  refresh: 'Refresh what it builds on',
  explain: 'Read the explanation',
  predict: 'Predict the output',
  debug: 'Find the bug',
  code: 'Write code alone',
  check: 'Final check',
} as const
export type Role = keyof typeof ROLES
export const LENGTHS = [10, 15, 30, 45, 60, 90]

const SECTION_MINUTES = MINUTES.section + 1
/** At most this part of a session goes to repeats, so that there is always something new. */
const REVIEW_SHARE = 0.35
const CHECK_QUESTIONS = 2
const DONE: Standing[] = ['mastered', 'provisional', 'limited']

/**
 * Builds a session from exercises that exist, for about this many minutes. Times are estimates.
 * It starts with what is due, then works on the most useful concepts, from reading to writing code, and ends with mixed questions.
 */
export function planSession(minutes: number, learned: Learned, now: number, focus?: string): StudyStep[] {
  const { works, queue, advice, mastery, plan, visited, lessons } = learned
  const situation = { works, now, visited }
  const taken = new Set<string>()
  const steps: StudyStep[] = []
  let left = minutes
  const push = (role: Role, step: Omit<StudyStep, 'role'>) => { steps.push({ role, ...step }); left -= step.minutes }
  const exercise = (role: Role, e: Exercise | undefined, concept?: string, room = left) => {
    if (!e || taken.has(e.key) || minutesFor(e) > room) return false
    taken.add(e.key)
    push(role, { topic: e.topic, kind: e.kind, item: e.id, concept: concept ?? e.main[0], minutes: minutesFor(e) })
    return true
  }
  const check = Math.min(CHECK_QUESTIONS * MINUTES.question, minutes / 5)
  left -= check

  const room = minutes * REVIEW_SHARE
  for (const r of queue.today) exercise('review', exercises.get(`${r.content.topic}/${r.content.item.id}`), r.concept, room - (minutes - check - left))

  /** The wanted concept first, then what the recommendations name, then the plan in order. */
  const wanted = [...new Set([focus, ...advice.filter((r) => r.why.id !== 'check').map((r) => r.concept), ...plan.flatMap((id) => mastery.topics.get(id)!.concepts.filter((c) => !c.concept.extra && !DONE.includes(c.standing)).map((c) => c.concept.id)), ...plan.flatMap((id) => mastery.topics.get(id)!.concepts.map((c) => c.concept.id))])].filter((id) => id !== undefined)
  const explained = new Set<string>()
  for (const id of wanted) {
    if (left < MINUTES.question) break
    const { concept, standing } = mastery.concepts.get(id)!
    if (!visited.has(concept.topic) && !plan.includes(concept.topic)) continue
    const before = concept.needs.map((n) => mastery.concepts.get(n)!).find((c) => c.standing === 'weak')
    if (before) exercise('refresh', nextFor(before.concept.id, situation, ['question', 'trace', 'bug'], taken), before.concept.id)
    const place = `${concept.topic}/${concept.section}`
    const unread = !lessons.has(concept.topic) || standing === 'weak' || standing === 'new'
    if (concept.section && unread && !explained.has(place) && left >= SECTION_MINUTES + MINUTES.question) {
      explained.add(place)
      push('explain', { topic: concept.topic, kind: 'section', item: String(concept.section), concept: id, minutes: SECTION_MINUTES })
    }
    const one = (role: Role, ...kinds: ExerciseKind[]) => exercise(role, nextFor(id, situation, kinds, taken), id)
    if (!one('predict', 'trace')) one('predict', 'question')
    one('debug', 'bug')
    // Writing code needs the most time. It comes last for a concept and only when it fits.
    if (left >= MINUTES.problem.easy) one('code', 'problem')
  }

  left += check
  /** Questions of different topics that were already visited, and not one of this session. */
  const pool = topics.filter((t) => visited.has(t.id) || steps.some((s) => s.topic === t.id)).flatMap((t) => mastery.topics.get(t.id)!.concepts)
    .map((c) => ({ c, e: nextFor(c.concept.id, situation, ['question'], taken) })).filter((x) => x.e)
    .sort((a, b) => a.c.shown - b.c.shown || (a.c.concept.id < b.c.concept.id ? -1 : 1))
  const from = new Set<string>()
  for (const { e } of [...pool.filter(({ c }) => (from.has(c.concept.topic) ? false : from.add(c.concept.topic))), ...pool]) {
    if (steps.filter((s) => s.role === 'check').length >= CHECK_QUESTIONS) break
    exercise('check', e, undefined, Math.max(left, 0))
  }
  return steps
}

export const newSession = (minutes: number, steps: StudyStep[], now: number): StudySession => ({ id: `s${now.toString(36)}`, startedAt: now, minutes, steps, seconds: 0 })
export const running = (sessions: StudySession[]) => sessions.findLast((s) => s.endedAt === undefined && s.steps.some((x) => !x.state))
export const placeOf = (s: StudySession) => s.steps.findIndex((x) => !x.state)
export const stepLink = (s: StudyStep) => linkTo(s.topic, s.kind, s.item)

export interface SessionSummary { done: number; skipped: number; total: number; answered: number; right: number; helped: number; alone: number; concepts: string[]; weak: string[]; minutes: number }

/** What really happened, counted from the answers of the session. */
export function summarise(session: StudySession, attempts: Attempt[], learned: Pick<Learned, 'mastery'>): SessionSummary {
  const events = learningEvents(attempts).filter((e) => e.session === session.id)
  const byExercise = new Map<string, typeof events>()
  for (const e of events) byExercise.set(e.exercise.key, [...byExercise.get(e.exercise.key) ?? [], e])
  const all = [...byExercise.values()].map((own) => ({ e: own[0].exercise, right: own[0].exercise.kind === 'problem' ? own.find((x) => x.correct) : own.every((x) => x.correct) ? own[0] : undefined }))
  const code = all.filter((x) => x.e.kind === 'problem' && x.right)
  const concepts = [...new Set(session.steps.filter((s) => s.state === 'done' && s.kind !== 'section').flatMap((s) => s.concept ?? []))].filter((id) => conceptById.has(id))
  return {
    done: session.steps.filter((s) => s.state === 'done').length, skipped: session.steps.filter((s) => s.state === 'skipped').length, total: session.steps.length,
    answered: all.length, right: all.filter((x) => x.right).length, alone: code.filter((x) => x.right!.help === 'none').length, helped: code.filter((x) => x.right!.help !== 'none' && x.right!.help !== 'unknown').length,
    concepts, weak: concepts.filter((id) => all.some((x) => !x.right && x.e.main.includes(id)) || learned.mastery.concepts.get(id)!.standing === 'weak'), minutes: Math.round(session.seconds / 60),
  }
}

export const studiedToday = (sessions: StudySession[], now: number) => sessions.filter((s) => riyadhDay(s.startedAt) === riyadhDay(now)).reduce((n, s) => n + s.seconds, 0)
