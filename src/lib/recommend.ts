import { conceptById, exercises, exercisesOf, type Exercise, type ExerciseKind } from './concepts.ts'
import { last, KEPT_DAYS, type Works } from './evidence.ts'
import { atLeast, WEAK, type ConceptState, type Condition, type Mastery, type TopicState } from './mastery.ts'
import { riyadhDay } from './progress.ts'
import { pickFor, type Queue } from './review.ts'
import { MINUTES } from './stats.ts'
import type { Kind } from './store.ts'

/**
 * Why something is recommended. Each one becomes a sentence with the numbers of the student in ui/Reason.tsx.
 * Everything here is a fixed rule. The same answers at the same time always give the same list.
 */
export type Why =
  | { id: 'review'; count: number; overdue: number }
  | { id: 'prerequisite'; for: string; tried: number; right: number }
  | { id: 'weak'; tried: number; right: number; missed: number }
  | { id: 'code'; quality: number; alone: number; tried: number }
  | { id: 'helped'; helped: number }
  | { id: 'forgotten'; tried: number }
  | { id: 'check'; days: number }
  | { id: 'start' }
  | { id: 'first' }
  | { id: 'continue'; done: number; total: number }
  | { id: 'condition'; need: 'shown' | 'alone' | 'evidence'; value: number }
  | { id: 'mixed'; days: number }
  | { id: 'deepen' }

export interface Recommendation {
  /** The same for the same advice, so that "not now" can remember it for today. */
  id: string
  why: Why
  topic?: string
  concept?: string
  kind: Kind | 'section' | 'review' | 'exam'
  item?: string
  minutes: number
  level?: 'easy' | 'medium' | 'exam'
  link: string
  rank: number
}

export const minutesFor = (e: Pick<Exercise, 'kind' | 'level'>) => (e.kind === 'problem' ? MINUTES.problem[e.level ?? 'medium'] : MINUTES[e.kind])
/** Exactly this exercise, also a question of a lesson or a guide. `exerciseAt` in routes.ts reads it back. */
export const linkTo = (topic: string, kind: Kind | 'section', item?: string) => (kind === 'section' ? `#/t/${topic}/lesson/${item}` : kind === 'lesson' ? `#/t/${topic}/lesson` : `#/t/${topic}/${kind}/${item}`)

/** Where a student works on this now. Code that was solved before starts from an empty file, because the same code again shows nothing. */
export const practiceLink = (e: Exercise, works: Works) => (e.kind === 'problem' && works.get(e.key)?.events.some((x) => x.correct && x.exam === undefined) ? `#/review/${e.topic}/problem/${e.id}` : linkTo(e.topic, e.kind, e.id))

export interface Situation {
  mastery: Mastery
  works: Works
  queue: Queue
  /** Topics of the next assessment in course order, or all topics when none is left. */
  plan: string[]
  exam?: { id: string; day: number }
  lastExamDay?: number
  /** Lessons that were read. */
  lessons: Set<string>
  /** Topics where something was answered. */
  visited: Set<string>
  /** Topic of the newest answer. */
  lastTopic?: string
  /** Advice the student did not want, with the day. */
  skipped: { [id: string]: number }
  now: number
}

const right = (s: ConceptState) => s.works.filter((w) => last(w)!.ok).length
const LEVELS = ['easy', 'medium', 'exam'] as const

/**
 * Exercises of a concept that make sense now: not answered in the last days, not above the level that was reached by more than one step.
 * New ones come first, then the ones that were not seen for longest.
 */
export function nextFor(concept: string, { works, now, visited }: Pick<Situation, 'works' | 'now' | 'visited'>, kinds: ExerciseKind[], taken: Set<string> = new Set()): Exercise | undefined {
  const today = riyadhDay(now)
  const recent = (e: Exercise) => { const w = works.get(e.key); return !!w && !w.open && today - w.events.at(-1)!.day < KEPT_DAYS }
  // A later topic may also train this concept, but not before the student has been there.
  const early = (e: Exercise) => e.topic !== conceptById.get(concept)!.topic && !visited.has(e.topic)
  const no = (e: Exercise) => taken.has(e.key) || recent(e) || early(e)
  for (const kind of kinds) {
    const solved = exercisesOf(concept).main.filter((e) => e.kind === kind && works.get(e.key)?.seen.at(-1)?.ok)
    const reached = Math.max(-1, ...solved.map((e) => LEVELS.indexOf(e.level ?? 'easy')))
    const tooHard = (e: Exercise) => !!e.level && LEVELS.indexOf(e.level) > reached + 1
    const pick = pickFor(concept, works, (e) => no(e) || tooHard(e), [kind]) ?? pickFor(concept, works, no, [kind])
    if (pick) return pick
  }
  return undefined
}

const PRACTICE: ExerciseKind[] = ['trace', 'bug', 'question', 'problem']
/** The kind that says most about a concept comes first: what was tried least, starting with the ones that ask for less. */
const kindsFor = (s: ConceptState) => [...PRACTICE].sort((a, b) => s.kinds.find((k) => k.kind === a)!.enough - s.kinds.find((k) => k.kind === b)!.enough || PRACTICE.indexOf(a) - PRACTICE.indexOf(b))

/** What helps with one open condition of a topic: an exercise, a part of a lesson, or waiting until a day. */
export type Step = { topic: string; concept?: string } & ({ kind: ExerciseKind | 'section'; item: string; link: string } | { kind: 'wait'; day: number })

export function stepFor(t: TopicState, c: Condition, s: Pick<Situation, 'mastery' | 'works' | 'visited'>, now: number, taken: Set<string> = new Set()): Step | undefined {
  const today = riyadhDay(now)
  const place = { works: s.works, visited: s.visited, now }
  const open = (e: Exercise): Step => ({ topic: e.topic, concept: e.main[0], kind: e.kind, item: e.id, link: practiceLink(e, s.works) })
  const about = (state: ConceptState | undefined, kinds = state && kindsFor(state)): Step | undefined => {
    const e = state && nextFor(state.concept.id, place, kinds!, taken)
    return e && { ...open(e), concept: state.concept.id }
  }
  const read = (state?: ConceptState): Step | undefined => (state?.concept.section ? { topic: state.concept.topic, concept: state.concept.id, kind: 'section', item: String(state.concept.section), link: linkTo(state.concept.topic, 'section', String(state.concept.section)) } : undefined)
  const first = <A>(all: ConceptState[], get: (x: ConceptState) => A | undefined) => { for (const x of all) { const found = get(x); if (found) return found } return undefined }
  const own = [...exercises.values()].filter((e) => e.topic === t.topic.id)
  /** The first day on which one of these was not touched for long enough. */
  const later = (list: Exercise[]): Step | undefined => {
    const days = list.flatMap((e) => { const w = s.works.get(e.key); return w?.events.length ? [w.events.at(-1)!.day + KEPT_DAYS] : [] })
    return days.length ? { topic: t.topic.id, kind: 'wait', day: Math.max(today + 1, Math.min(...days)) } : undefined
  }
  const named = c.concepts.map((id) => s.mastery.concepts.get(id)!)
  switch (c.id) {
    case 'alone': {
      const problems = own.filter((e) => e.kind === 'problem')
      return first([...t.concepts].filter((x) => x.code.offered).sort((a, b) => a.code.alone - b.code.alone), (x) => about(x, ['problem'])) ?? later(problems)
    }
    case 'evidence': return first(named, (x) => {
      const e = exercisesOf(x.concept.id).main.find((m) => m.topic === t.topic.id && !s.works.get(m.key)?.seen.length && !taken.has(m.key))
      return e && { ...open(e), concept: x.concept.id }
    })
    case 'kept': {
      const old = own.filter((e) => { const w = s.works.get(e.key); return w && last(w)?.ok && today - w.events.at(-1)!.day >= KEPT_DAYS }).sort((a, b) => Number(a.kind === 'problem') - Number(b.kind === 'problem') || s.works.get(a.key)!.events.at(-1)!.at - s.works.get(b.key)!.events.at(-1)!.at)
      return old[0] ? open(old[0]) : later(own) ?? (own[0] && open(own[0]))
    }
    default: {
      const weakest = [...named].sort((a, b) => a.shown - b.shown)
      return first(weakest, about) ?? first(weakest, read)
    }
  }
}

const settled = (t: TopicState) => t.standing === 'provisional' || t.standing === 'mastered'

export function recommend(s: Situation): Recommendation[] {
  const { mastery, works, queue, plan, exam, now } = s
  const today = riyadhDay(now)
  const all: Recommendation[] = []
  const taken = new Set<string>()
  const add = (r: Omit<Recommendation, 'id' | 'link'> & { link?: string }) => all.push({ link: r.link ?? linkTo(r.topic!, r.kind as Kind | 'section', r.item), ...r, id: `${r.why.id}/${r.concept ?? r.topic ?? 'all'}` })
  const practise = (state: ConceptState, why: Why, rank: number, kinds: ExerciseKind[]) => {
    const { concept } = state
    const e = nextFor(concept.id, s, kinds, taken)
    if (e) {
      taken.add(e.key)
      add({ why, topic: e.topic, concept: concept.id, kind: e.kind, item: e.id, level: e.level, minutes: minutesFor(e), link: practiceLink(e, works), rank })
    } else if (concept.section) add({ why, topic: concept.topic, concept: concept.id, kind: 'section', item: String(concept.section), minutes: MINUTES.section + 1, rank: rank - 5 })
  }
  const topics = plan.map((id) => mastery.topics.get(id)!).filter(Boolean)
  const states = (t: TopicState) => t.concepts.filter((c) => !c.concept.extra)
  const answered = [...works.values()].reduce((n, w) => n + w.events.length, 0)

  const repeats = queue.today.some((r) => r.reason !== 'check')
  if (repeats) {
    const overdue = Math.max(...queue.today.map((r) => today - r.due))
    add({ why: { id: 'review', count: queue.today.length, overdue }, kind: 'review', minutes: Math.max(1, queue.today.reduce((n, r) => n + minutesFor(exercises.get(`${r.content.topic}/${r.content.item.id}`)!), 0)), link: '#/review/today', rank: 100 })
  }

  // Where the student worked last, while that is unfinished. Otherwise the first topic of the plan that still needs work.
  const unfinished = topics.filter((t) => !settled(t) && t.completion < 1)
  const here = unfinished.find((t) => t.topic.id === s.lastTopic) ?? unfinished[0] ?? topics.find((t) => !settled(t))
  if (here) {
    const before = [...new Set(here.concepts.flatMap((c) => c.concept.needs))].map((id) => mastery.concepts.get(id)!).filter((c) => c.concept.topic !== here.topic.id && c.standing === 'weak')
    for (const c of before.slice(0, 1)) practise(c, { id: 'prerequisite', for: here.topic.id, tried: c.works.length, right: right(c) }, 90, kindsFor(c))
  }

  const weak = topics.flatMap(states).filter((c) => c.standing === 'weak' && !all.some((r) => r.concept === c.concept.id))
    .sort((a, b) => b.wrong.length - a.wrong.length || a.performance! - b.performance!)
  weak.slice(0, 3).forEach((c, i) => practise(c, { id: 'weak', tried: c.works.length, right: right(c), missed: c.wrong.length }, 80 - i * 8, kindsFor(c)))

  // Good on paper, and no code yet that shows it.
  for (const t of topics) {
    const theory = states(t).flatMap((c) => c.works).filter((w) => w.exercise.kind !== 'problem')
    const quality = theory.length ? theory.reduce((n, w) => n + w.strength, 0) / theory.length : 0
    const unmet = !t.conditions.find((c) => c.id === 'alone')!.met
    if (!unmet || !t.code.offered || theory.length < 8 || quality < 0.7) continue
    const c = states(t).filter((x) => x.code.offered > 0).sort((a, b) => a.code.alone - b.code.alone || (b.performance ?? 0) - (a.performance ?? 0) || t.concepts.indexOf(a) - t.concepts.indexOf(b)).find((x) => nextFor(x.concept.id, s, ['problem'], taken))
    if (c) practise(c, t.code.helped > t.code.alone ? { id: 'helped', helped: t.code.helped } : { id: 'code', quality, alone: t.code.alone, tried: t.code.tried }, 74, ['problem'])
    break
  }

  for (const t of topics) {
    if (t.kept.tried < 3 || t.kept.quality! >= WEAK) continue
    const c = states(t).filter((x) => x.kept.tried > 0 && x.kept.quality! < WEAK).sort((a, b) => a.kept.quality! - b.kept.quality!)[0]
    if (c && !all.some((r) => r.concept === c.concept.id)) practise(c, { id: 'forgotten', tried: t.kept.tried }, 70, kindsFor(c))
    break
  }

  // A check is part of the review when there is one anyway.
  const check = repeats ? undefined : queue.today.find((r) => r.reason === 'check')
  if (check) {
    const e = exercises.get(`${check.content.topic}/${check.content.item.id}`)!
    add({ why: { id: 'check', days: today - check.lastDay }, topic: e.topic, concept: check.concept, kind: e.kind, item: e.id, level: e.level, minutes: minutesFor(e), link: `#/review/${check.key}`, rank: 50 + Math.min(20, today - check.due) })
  }

  if (here) {
    const id = here.topic.id
    const parts = here.topic.lesson.sections.length
    if (!s.lessons.has(id)) add({ why: answered < 5 ? { id: 'first' } : { id: 'start' }, topic: id, concept: here.concepts[0].concept.id, kind: 'lesson', minutes: MINUTES.lesson + MINUTES.section * parts, rank: answered < 5 ? 95 : 66 })
    else {
      // Kinds take turns: the one with the smallest finished share comes next, and code waits until something else was tried.
      const own = [...exercises.values()].filter((e) => e.topic === id)
      const kinds = (['question', 'trace', 'bug', 'problem'] as const).map((kind, i) => {
        const list = own.filter((e) => e.kind === kind)
        const done = list.filter((e) => works.get(e.key)?.seen.at(-1)?.ok).length
        return { kind, i, done, total: list.length, next: list.find((e) => !works.get(e.key)?.events.length && !taken.has(e.key)) }
      }).filter((k) => k.next).sort((a, b) => a.done / a.total - b.done / b.total || a.i - b.i)
      const next = kinds[0]
      if (next) {
        const e = next.next!
        taken.add(e.key)
        add({ why: { id: 'continue', done: next.done, total: next.total }, topic: id, concept: e.main[0], kind: e.kind, item: e.id, level: e.level, minutes: minutesFor(e), rank: 62 })
      } else {
        // Everything was tried and something is still open. Then the open condition itself says what helps.
        for (const c of here.conditions) {
          if (c.met || c.id === 'needs' || c.id === 'kept') continue
          const step = stepFor(here, c, s, now, taken)
          if (!step || step.kind === 'wait') continue
          const e = step.kind === 'section' ? undefined : exercises.get(`${step.topic}/${step.item}`)!
          if (e) taken.add(e.key)
          add({ why: { id: 'condition', need: c.id, value: c.value ?? 0 }, topic: step.topic, concept: step.concept, kind: step.kind, item: step.item, level: e?.level, minutes: e ? minutesFor(e) : MINUTES.section + 1, link: step.link, rank: 61 })
          break
        }
      }
    }
  }

  if (exam) {
    const days = exam.day - today
    const known = topics.filter((t) => atLeast(t.confidence, 'developing')).length
    const rested = s.lastExamDay === undefined || today - s.lastExamDay >= 4
    if (days <= 14 && known >= topics.length / 2 && rested) add({ why: { id: 'mixed', days }, kind: 'exam', minutes: 30, link: '#/exam', rank: days <= 4 ? 78 : 56 })
  }

  // Nothing urgent is left. Harder exercises of the weakest part keep things moving.
  if (!all.length) {
    const c = topics.flatMap(states).filter((x) => nextFor(x.concept.id, s, PRACTICE)).sort((a, b) => a.shown - b.shown)[0]
    if (c) practise(c, { id: 'deepen' }, 10, kindsFor(c))
  }

  return balance(all.filter((r) => s.skipped[r.id] !== today).sort((a, b) => b.rank - a.rank || (a.id < b.id ? -1 : 1)))
}

/** The first ones should not all be of one sort, so a second one of the same reason or concept moves behind the others. */
function balance(sorted: Recommendation[]) {
  const first: Recommendation[] = []
  const later: Recommendation[] = []
  for (const r of sorted) (first.some((x) => x.why.id === r.why.id || (r.concept && x.concept === r.concept)) ? later : first).push(r)
  return [...first, ...later]
}

export const objective = (r: Recommendation) => (r.concept ? conceptById.get(r.concept)!.goal : undefined)
