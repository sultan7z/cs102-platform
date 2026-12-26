import type { Assessment } from '../../content/course.ts'
import { summary } from './exam.ts'
import type { Learned } from './learn.ts'
import { atLeast, type Confidence, type TopicState } from './mastery.ts'
import { riyadhDay } from './progress.ts'
import type { Exam, ExamChoice } from './store.ts'

/** Share of each part. Design decisions, see docs/exam-readiness.md. */
export const PARTS = { mastery: 0.35, alone: 0.25, coverage: 0.15, kept: 0.1, exams: 0.1, recent: 0.05 } as const
export type Part = keyof typeof PARTS
const RECENT_DAYS = 14
/** Practice exams of the last weeks, the newest ones. */
const EXAMS = 3
const EXAM_DAYS = 45
export const READY = 0.7
export const BUILDING = 0.4

export type Band = 'starting' | 'building' | 'ready'
/** `value` is missing when nobody can know it yet. It is then left out for practice exams, and counts as nothing for the rest. */
export interface ReadinessPart { id: Part; value?: number }
export type Limit = 'topics' | 'code' | 'kept' | 'exams' | 'confidence'

export interface Readiness {
  estimate: number
  band: Band
  confidence: Confidence
  parts: ReadinessPart[]
  /** Best and weakest topic, only among topics with some evidence. */
  strongest?: TopicState
  weakest?: TopicState
  missing: TopicState[]
  limits: Limit[]
}

const mean = (all: number[]) => (all.length ? all.reduce((a, b) => a + b, 0) / all.length : 0)
const ORDER: Confidence[] = ['none', 'limited', 'developing', 'strong']

/** How prepared the practice in this app shows somebody to be for one assessment. It is not a prediction of a grade. */
export function readiness(assessment: Pick<Assessment, 'id'>, choice: ExamChoice, { mastery }: Pick<Learned, 'mastery'>, exams: Exam[], now: number): Readiness {
  const today = riyadhDay(now)
  const topics = choice.covers.flatMap((id) => mastery.topics.get(id) ?? [])
  const code = choice.mix.problems > 0
  const taken = exams.filter((e) => e.preset === assessment.id && e.finishedAt && today - riyadhDay(e.finishedAt) <= EXAM_DAYS).map((e) => summary(e)).filter((s) => s.points > 0 && !s.ungraded).slice(-EXAMS)
  const lastDays = topics.map((t) => Math.max(-Infinity, ...t.concepts.map((c) => c.lastDay ?? -Infinity)))
  const known = topics.filter((t) => t.standing !== 'new')
  const parts: ReadinessPart[] = [
    { id: 'mastery', value: mean(topics.map((t) => t.mastery)) },
    ...(code ? [{ id: 'alone' as const, value: topics.some((t) => t.independent !== undefined) ? mean(topics.map((t) => t.independent ?? 0)) : undefined }] : []),
    { id: 'coverage', value: mean(topics.map((t) => t.completion)) },
    { id: 'kept', value: known.some((t) => t.kept.tried) ? mean(topics.map((t) => t.kept.quality ?? 0)) : undefined },
    { id: 'exams', value: taken.length ? mean(taken.map((s) => s.score / s.points)) : undefined },
    { id: 'recent', value: mean(lastDays.map((d) => (today - d <= RECENT_DAYS ? 1 : 0))) },
  ]
  const counted = parts.filter((p) => p.id !== 'exams' || p.value !== undefined)
  const total = counted.reduce((n, p) => n + PARTS[p.id], 0)
  const estimate = topics.length ? Math.min(1, Math.max(0, counted.reduce((n, p) => n + PARTS[p.id] * (p.value ?? 0), 0) / total)) : 0
  const missing = topics.filter((t) => t.standing === 'new')
  const confidence = topics.length ? ORDER[Math.min(...topics.map((t) => ORDER.indexOf(t.confidence)))] : 'none'
  const sure: Confidence = confidence === 'none' && known.length ? 'limited' : confidence
  const noCode = code && !topics.some((t) => t.code.alone > 0)
  const limits: Limit[] = [
    ...(missing.length ? ['topics' as const] : []), ...(noCode ? ['code' as const] : []),
    ...(parts.find((p) => p.id === 'kept')!.value === undefined ? ['kept' as const] : []), ...(taken.length ? [] : ['exams' as const]),
    ...(atLeast(sure, 'developing') ? [] : ['confidence' as const]),
  ]
  // A high number that rests on little, or on no code of one's own, is not called ready.
  const band: Band = estimate < BUILDING ? 'starting' : estimate < READY || noCode || missing.length > 0 || !atLeast(sure, 'developing') ? 'building' : 'ready'
  const ranked = [...known].sort((a, b) => b.mastery - a.mastery)
  return { estimate, band, confidence: sure, parts, strongest: ranked[0], weakest: ranked.length > 1 ? ranked.at(-1) : undefined, missing, limits }
}
