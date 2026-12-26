import { outline } from '../../content/course.ts'
import type { Concept } from '../../content/concepts.ts'
import type { Topic } from '../../content/types.ts'
import { conceptById, conceptsOf, exercisesOf, type Exercise, type ExerciseKind } from './concepts.ts'
import { topicContent } from './content.ts'
import { alone, KEPT_DAYS, last, type Observation, type Work, type Works } from './evidence.ts'
import { topicProgress } from './progress.ts'
import type { Attempt } from './store.ts'

/*
 * All numbers here are design decisions and not measurements. docs/mastery-engine.md explains each one with an example.
 */

/** Share of each kind of evidence. Remembering after a pause has the last tenth. */
export const SHARES: { [K in ExerciseKind]: number } & { kept: number } = { question: 0.15, trace: 0.2, bug: 0.15, problem: 0.4, kept: 0.1 }
/** So many different exercises of a kind are enough for a concept. Fewer are needed when the topic has fewer. */
export const ENOUGH: { [K in ExerciseKind]: number } = { question: 2, trace: 1, bug: 1, problem: 2 }
const ENOUGH_KEPT = 2
/** An exercise that only uses a concept counts this much for it, and all of these fill at most half of a kind. */
export const USED = 0.35
const LEVEL_WEIGHT = { easy: 1, medium: 1.5, exam: 2 }

export const MASTERED = 0.8
export const ALONE = 0.6
/** Below this, tried exercises of a concept go badly. */
export const WEAK = 0.6
/** Solving so many problems of a topic alone is enough to judge it. */
export const ENOUGH_ALONE = 5

export const KINDS: ExerciseKind[] = ['question', 'trace', 'bug', 'problem']
export type Confidence = 'none' | 'limited' | 'developing' | 'strong'
const CONFIDENCE: Confidence[] = ['none', 'limited', 'developing', 'strong']
export const atLeast = (c: Confidence, min: Confidence) => CONFIDENCE.indexOf(c) >= CONFIDENCE.indexOf(min)

/**
 * new          nothing tried
 * unclear      too little to say anything
 * weak         tried enough, and it goes badly
 * growing      on the way
 * limited      everything that is there goes well, but it is too little to speak about the whole concept. This is about the app and not about the student
 * provisional  everything needed is shown, except that nobody knows yet whether it stays
 * mastered     also shown after a pause
 */
export type Standing = 'new' | 'unclear' | 'weak' | 'growing' | 'limited' | 'provisional' | 'mastered'

/**
 * Why there is too little evidence.
 * activity  the topic has exercises that were not tried yet
 * later     everything of the topic was tried, and a later topic has more
 * content   the app has no more exercises
 */
export type Gap = 'activity' | 'later' | 'content'
/** What would make the picture of a concept better. */
export type Want = 'retry' | 'code' | 'harder' | 'more' | 'pause' | 'again'

export interface KindEvidence {
  kind: ExerciseKind
  /** Different exercises that were tried, and right at the last try. */
  tried: number
  right: number
  /** How well the tried ones go. Undefined when nothing was tried. */
  quality?: number
  /** How much of what is needed has been tried, from 0 to 1. */
  enough: number
  /** The topic of this concept has exercises of this kind. */
  offered: boolean
}

export interface ConceptState {
  concept: Concept
  kinds: KindEvidence[]
  /** What was shown so far out of what its topic offers, from 0 to 1. Missing evidence keeps it low without being a mistake. */
  shown: number
  /** The same number, once there are enough different exercises to speak about the concept. One exercise never says that. */
  mastery?: number
  /** How well it goes on what was tried. Undefined when nothing was tried. */
  performance?: number
  confidence: Confidence
  /** Only when there is too little evidence. */
  gap?: Gap
  standing: Standing
  /** Empty when nothing is left to do now. */
  wants: Want[]
  /** Answers after a pause of KEPT_DAYS or more, how good they were, and on how many days. */
  kept: { tried: number; quality?: number; days: number }
  /** `known` leaves out old solutions of which nobody knows how much help they had. */
  code: { offered: number; tried: number; known: number; alone: number }
  /** Main exercises whose newest answer was wrong. */
  wrong: Work[]
  works: Work[]
  /** Day of the last practice. */
  lastDay?: number
}

const share = (sum: number, of: number) => (of > 0 ? Math.min(1, Math.max(0, sum / of)) : 0)
const helpUnknown = (w: Work) => w.seen.findLast((o) => o.ok)?.help === 'unknown'
const weightOf = (e: Exercise) => (e.level ? LEVEL_WEIGHT[e.level] : 1)

/** The newest answer after a pause for each exercise. The pause can be of that exercise or of the whole concept. Repeating one exercise stays one answer. */
function keptAnswers(works: Work[]) {
  const all = works.flatMap((w) => w.seen.map((o) => ({ ...o, key: w.exercise.key }))).sort((a, b) => a.at - b.at)
  const kept = new Map<string, Observation>()
  const days = new Set<number>()
  let day: number | undefined
  let known = false
  for (const o of all) {
    if (o.kept || (known && day !== undefined && o.day - day >= KEPT_DAYS)) { kept.delete(o.key); kept.set(o.key, o); days.add(o.day) }
    known ||= o.ok
    day = o.day
  }
  return { newest: [...kept.values()].slice(-8), days: days.size }
}

export function readConcept(concept: Concept, works: Works): ConceptState {
  const { main, also } = exercisesOf(concept.id)
  // What is asked for comes only from the topic of the concept. Exercises of other topics make the picture better and are never demanded.
  const home = main.filter((e) => e.topic === concept.topic)
  const tried = (list: Exercise[]) => list.flatMap((e) => { const w = works.get(e.key); return w?.seen.length ? [w] : [] })
  const mine = tried(main)
  const used = tried(also)
  const kinds = KINDS.map((kind): KindEvidence => {
    const there = home.filter((e) => e.kind === kind).length
    const own = mine.filter((w) => w.exercise.kind === kind)
    const others = used.filter((w) => w.exercise.kind === kind)
    const need = Math.min(ENOUGH[kind], there) || 1
    const weighted = [...own.map((w) => [weightOf(w.exercise), w.strength]), ...others.map((w) => [weightOf(w.exercise) * USED, w.strength])]
    const total = weighted.reduce((n, [w]) => n + w, 0)
    return {
      kind, tried: own.length, right: own.filter((w) => last(w)!.ok).length,
      quality: total ? weighted.reduce((n, [w, s]) => n + w * s, 0) / total : undefined,
      enough: share(own.length + Math.min(others.length * USED, need / 2), need),
      offered: there > 0,
    }
  })
  // A kind that the topic does not have can't be asked for. Its share goes to the others.
  const counted = kinds.filter((k) => k.offered || k.tried > 0)
  const offered = counted.reduce((n, k) => n + SHARES[k.kind], 0)
  const points = counted.reduce((n, k) => n + SHARES[k.kind] * (k.quality ?? 0) * k.enough, 0)
  const { newest: pauses, days: checked } = keptAnswers(mine)
  const keptQuality = pauses.length ? pauses.reduce((n, o) => n + o.credit, 0) / pauses.length : undefined
  const shown = share(points, offered) * (1 - SHARES.kept) + (keptQuality ?? 0) * share(pauses.length, Math.min(ENOUGH_KEPT, home.length)) * SHARES.kept
  const rated = kinds.filter((k) => k.quality !== undefined)
  const performance = rated.length ? rated.reduce((n, k) => n + SHARES[k.kind] * k.quality! * k.enough, 0) / rated.reduce((n, k) => n + SHARES[k.kind] * k.enough, 0) : undefined

  const programs = mine.filter((w) => w.exercise.kind === 'problem')
  const code = { offered: home.filter((e) => e.kind === 'problem').length, tried: programs.length, known: programs.filter((w) => !helpUnknown(w)).length, alone: programs.filter(alone).length }
  const days = new Set(mine.flatMap((w) => w.seen.map((o) => o.day)))
  const different = mine.length + Math.min(used.length * USED, 1)
  const confidence: Confidence = !mine.length && !used.length ? 'none'
    : different < 3 || (kinds.filter((k) => k.tried).length < 2 && counted.length > 1) ? 'limited'
      : (different >= 5 || (main.length >= 3 && mine.length === main.length)) && days.size >= 2 && pauses.length > 0 && (!code.offered || code.tried > 0) ? 'strong' : 'developing'

  const untried = (e: Exercise) => !works.get(e.key)?.seen.length
  const sure = atLeast(confidence, 'developing')
  const gap: Gap | undefined = sure ? undefined : home.some(untried) ? 'activity' : main.some(untried) ? 'later' : 'content'
  const codeShown = !code.offered || code.alone / Math.max(Math.min(ENOUGH.problem, code.offered), code.known) >= ALONE
  const harder = home.some((e) => e.level && e.level !== 'easy')
  const beyondEasy = !harder || mine.some((w) => w.exercise.level !== undefined && w.exercise.level !== 'easy' && last(w)!.ok)
  const forgotten = keptQuality !== undefined && keptQuality < WEAK
  const good = shown >= MASTERED && codeShown && beyondEasy && !forgotten
  const standing: Standing = confidence === 'none' ? 'new'
    : good && sure ? (keptQuality === undefined ? 'provisional' : 'mastered')
      : good && gap !== 'activity' && mine.length ? 'limited'
        : mine.length < 2 ? 'unclear' : performance! < WEAK ? 'weak' : 'growing'
  const wrong = mine.filter((w) => !last(w)!.ok)
  const wants: Want[] = [
    ...(wrong.length ? ['retry' as const] : []), ...(codeShown ? [] : ['code' as const]), ...(beyondEasy ? [] : ['harder' as const]),
    ...(home.some(untried) && !(good && sure) ? ['more' as const] : []), ...(forgotten || standing === 'provisional' ? ['pause' as const] : []),
  ]
  return {
    concept, kinds, shown, mastery: sure ? shown : undefined, performance, confidence, gap, standing, code, works: mine, wrong,
    wants: wants.length || good ? wants : ['again'],
    kept: { tried: pauses.length, quality: keptQuality, days: checked },
    lastDay: days.size ? Math.max(...days) : undefined,
  }
}

/** One thing that a topic needs before it counts as mastered. */
export interface Condition { id: 'shown' | 'alone' | 'evidence' | 'needs' | 'kept'; met: boolean; concepts: string[]; value?: number }

export interface TopicState {
  topic: Topic
  /** A. Finished work out of all work. */
  completion: number
  /** B. Tried exercises whose newest answer is right. */
  accuracy?: number
  /** C. Problems solved without help, out of the tried ones, or out of ENOUGH_ALONE when fewer were tried. Undefined when nobody knows how much help there was. */
  independent?: number
  code: { offered: number; tried: number; alone: number; helped: number; unknown: number }
  /** D. How good the answers with help are, for problems only. */
  assisted?: number
  /** E. Answers after a pause. */
  kept: { tried: number; quality?: number }
  /** F. The average of what was shown of the main concepts. */
  mastery: number
  performance?: number
  confidence: Confidence
  standing: Standing
  conditions: Condition[]
  concepts: ConceptState[]
  /** Main concepts where everything of the topic was tried and that is still too little to be sure. */
  thin: string[]
}

const mean = (all: number[]) => (all.length ? all.reduce((a, b) => a + b, 0) / all.length : undefined)

export function readTopic(topic: Topic, attempts: Attempt[], works: Works, states: Map<string, ConceptState>): TopicState {
  const concepts = conceptsOf(topic.id).map((c) => states.get(c.id)!)
  const core = concepts.filter((c) => !c.concept.extra)
  const own = [...works.values()].filter((w) => w.exercise.topic === topic.id)
  const tried = own.filter((w) => w.seen.length)
  const problems = tried.filter((w) => w.exercise.kind === 'problem')
  const offered = topic.problems.length
  const done = problems.filter((w) => w.seen.some((o) => o.ok))
  const own1 = done.filter(alone).length
  const unknown = done.filter(helpUnknown).length
  const helped = done.length - own1 - unknown
  const known = problems.length - unknown
  const independent = known ? own1 / Math.max(Math.min(ENOUGH_ALONE, offered), known) : undefined
  const { newest: pauses } = keptAnswers(tried)
  const kept = { tried: pauses.length, quality: mean(pauses.map((o) => o.credit)) }
  const mastery = mean(core.map((c) => c.shown)) ?? 0
  const before = [...new Set(concepts.flatMap((c) => c.concept.needs))].filter((id) => conceptById.get(id)!.topic !== topic.id)
  const weakBefore = before.filter((id) => states.get(id)!.standing === 'weak')
  const unsure = core.filter((c) => c.gap === 'activity')
  const conditions: Condition[] = [
    { id: 'shown', met: mastery >= MASTERED, value: mastery, concepts: core.filter((c) => c.shown < MASTERED).map((c) => c.concept.id) },
    { id: 'alone', met: !offered || (independent ?? 0) >= ALONE, value: independent ?? 0, concepts: [] },
    { id: 'evidence', met: !unsure.length, concepts: unsure.map((c) => c.concept.id) },
    { id: 'needs', met: !weakBefore.length, concepts: weakBefore },
    { id: 'kept', met: kept.tried >= ENOUGH_KEPT && kept.quality! >= WEAK, value: kept.quality, concepts: [] },
  ]
  const strong = core.filter((c) => c.confidence === 'strong').length
  const solid = core.filter((c) => atLeast(c.confidence, 'developing')).length
  const confidence: Confidence = !tried.length ? 'none' : solid < core.length / 2 ? 'limited' : strong < core.length * 0.7 ? 'developing' : 'strong'
  const rated = concepts.filter((c) => c.performance !== undefined && c.works.length)
  const performance = mean(rated.map((c) => c.performance!))
  const forgotten = kept.tried >= ENOUGH_KEPT && kept.quality! < WEAK
  const full = conditions.every((c) => c.met || c.id === 'kept') && !forgotten
  const standing: Standing = !tried.length ? 'new' : full ? (conditions.at(-1)!.met ? 'mastered' : 'provisional')
    : tried.length < 3 ? 'unclear' : performance! < WEAK ? 'weak' : 'growing'
  return {
    topic, completion: topicProgress(topic, attempts).completion, accuracy: tried.length ? tried.filter((w) => last(w)!.ok).length / tried.length : undefined,
    independent, code: { offered, tried: problems.length, alone: own1, helped, unknown },
    assisted: mean(done.filter((w) => !alone(w)).map((w) => w.seen.findLast((o) => o.ok)!.credit)),
    kept, mastery, performance, confidence, standing, conditions, concepts, thin: core.filter((c) => c.gap === 'later' || c.gap === 'content').map((c) => c.concept.id),
  }
}

export function readMastery(attempts: Attempt[], works: Works) {
  const concepts = new Map([...conceptById.values()].map((c) => [c.id, readConcept(c, works)]))
  const topics = new Map(outline.flatMap((o) => { const topic = topicContent(o.id); return topic ? [[o.id, readTopic(topic, attempts, works, concepts)] as const] : [] }))
  return { concepts, topics }
}
export type Mastery = ReturnType<typeof readMastery>
