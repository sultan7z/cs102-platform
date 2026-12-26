import { topics } from '../../content/index.ts'
import oldBackup from './backup-v1.json'
import { itemsOf, topicContent } from './content.ts'
import type { ExerciseKind } from './concepts.ts'
import { stampOld } from './migrate.ts'
import type { Attempt, Draft } from './store.ts'

/** Invented students for tests and screenshots. The app never loads this file. */
export const NOW = Date.parse('2026-12-28T18:00:00+03:00')
const DAY = 86_400_000
/** The topics that Quiz 1 may cover. */
export const QUIZ_TOPICS = ['cs101-review', 'arrays-2d', 'class-design-1', 'class-design-2']

type How = Partial<Pick<Attempt, 'hints' | 'shown' | 'again' | 'error' | 'review' | 'exam' | 'seconds'>> & { correct?: boolean; old?: boolean }

export class Student {
  attempts: Attempt[] = []
  drafts: Draft[] = []
  private at = 0
  private n = 0
  /** Work happens on this day, counted backwards from NOW. */
  day(ago: number) { this.at = NOW - ago * DAY - 6 * 3600_000; return this }
  answer(topic: string, kind: Attempt['kind'], item: string, { correct = true, old, ...how }: How = {}) {
    this.at += 60_000
    // The hints of a new answer are always known, those of an old one are not.
    this.attempts.push({ at: this.at, kind, topic, item, correct, ...(!old && { id: `e${this.n++}`, seconds: 60 }), ...(!old && kind === 'problem' && { hints: 0 }), ...how })
    return this
  }
  lesson(topic: string, how: How = {}) {
    for (const q of topicContent(topic)!.lesson.check) this.answer(topic, 'question', q.id, how)
    return this.answer(topic, 'lesson', 'lesson', { old: how.old })
  }
  /** The first `count` exercises of these kinds. `how` may decide for each one. */
  do(topic: string, kinds: ExerciseKind[], how: How | ((i: number, level?: string) => How) = {}, count = 99) {
    for (const kind of kinds) itemsOf(topicContent(topic)!).filter((i) => i.kind === kind).slice(0, count).forEach((i, n) => this.answer(topic, kind, i.item.id, typeof how === 'function' ? how(n, 'level' in i.item ? i.item.level : undefined) : how))
    return this
  }
  get now() { return { attempts: [...this.attempts].sort((a, b) => a.at - b.at), drafts: Object.fromEntries(this.drafts.map((d) => [d.id, d])) } }
}

const THEORY: ExerciseKind[] = ['question', 'trace', 'bug']
const ALL: ExerciseKind[] = [...THEORY, 'problem']
const opened = (s: Student) => ({ shown: s.attempts.at(-1)!.at })

export const profiles = {
  A: { name: 'New, no history', make: () => new Student() },
  B: { name: 'Every question right, no code', make: () => { const s = new Student(); QUIZ_TOPICS.slice(0, 2).forEach((t, i) => s.day(8 - i * 3).lesson(t).do(t, THEORY)); return s } },
  C: { name: 'Strong theory, weak code', make: () => {
    const s = new Student()
    QUIZ_TOPICS.slice(0, 3).forEach((t, i) => s.day(9 - i * 2).lesson(t).do(t, THEORY).do(t, ['problem'], (n) => (n % 3 ? { correct: false, error: 'logic' } : { hints: 3 }), 6))
    return s
  } },
  D: { name: 'Strong code, weak concepts', make: () => {
    const s = new Student()
    QUIZ_TOPICS.slice(0, 3).forEach((t, i) => s.day(9 - i * 2).lesson(t, { correct: i === 0 }).do(t, ['problem']).do(t, THEORY, (n) => ({ correct: n % 3 === 0 })))
    return s
  } },
  E: { name: 'Opens solutions', make: () => {
    const s = new Student()
    QUIZ_TOPICS.slice(0, 2).forEach((t, i) => { s.day(6 - i * 2).lesson(t).do(t, THEORY, (n) => ({ correct: n % 4 !== 1 })).do(t, ['problem'], () => ({ hints: 3, ...opened(s) })) })
    return s
  } },
  F: { name: 'Hints first, later alone', make: () => {
    const s = new Student()
    const t = 'arrays-2d'
    s.day(20).lesson(t).do(t, THEORY).day(18).do(t, ['problem'], { hints: 2 })
    return s.day(9).do(t, ['problem'], { review: true }).day(4).do(t, THEORY).day(1).do(t, ['problem'], { review: true })
  } },
  G: { name: 'Strong start, forgets', make: () => { const s = new Student(); const t = 'class-design-1'; return s.day(16).lesson(t).do(t, ALL).day(5).do(t, THEORY, (n) => ({ correct: n % 4 === 0 })) } },
  H: { name: 'Repeats one easy exercise', make: () => { const s = new Student(); for (let d = 14; d >= 0; d--) for (let i = 0; i < 10; i++) s.day(d).answer('arrays-2d', 'question', 'q1'); return s } },
  I: { name: 'Back after 30 days', make: () => { const s = new Student(); QUIZ_TOPICS.slice(0, 2).forEach((t, i) => s.day(36 - i * 3).lesson(t).do(t, ALL)); return s } },
  // Java that fails is never saved as an answer, so this student has only what worked.
  J: { name: 'Java failed again and again', make: () => { const s = new Student(); return s.day(2).lesson('cs101-review').do('cs101-review', THEORY) } },
  K: { name: 'Old backup without details', make: () => { const s = new Student(); s.drafts = oldBackup.drafts as Draft[]; s.attempts = stampOld(oldBackup.attempts as Attempt[], s.drafts); return s } },
  L: { name: 'Other valid solutions', make: () => { const s = new Student(); const t = 'class-design-1'; return s.day(9).lesson(t).do(t, THEORY).day(5).do(t, ['problem'], (n) => ({ correct: n > 1 })).day(4).do(t, ['problem'], {}, 2).day(1).do(t, THEORY) } },
} satisfies Record<string, { name: string; make: () => Student }>
export type ProfileId = keyof typeof profiles

export const topicsWithData = (attempts: Attempt[]) => topics.filter((t) => attempts.some((a) => a.topic === t.id))
