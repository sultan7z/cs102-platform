import { describe, expect, it } from 'vitest'
import { alone, CREDIT, KEPT_DAYS, learningEvents, readWork, type Help } from './evidence.ts'
import { NOW, Student } from './profiles.fixture.ts'

const T = 'arrays-2d'
const work = (build: (s: Student) => Student, item = 'p1') => readWork(build(new Student()).now.attempts, NOW).get(`${T}/${item}`)!
const credits = (build: (s: Student) => Student, item?: string) => work(build, item).seen.map((o) => o.credit)

describe('events', () => {
  it('add what the content knows to a saved answer', () => {
    const [first, second] = learningEvents(new Student().day(3).answer(T, 'problem', 'p2', { correct: false, hints: 1 }).answer(T, 'problem', 'p2', { hints: 3, exam: 'x' }).now.attempts)
    expect(first).toMatchObject({ number: 1, correct: false, help: 'hints', hints: 1, error: 'unknown', exercise: { key: 'arrays-2d/p2', level: 'easy', main: ['2d-rows', '2d-index-patterns'] } })
    expect(second).toMatchObject({ number: 2, exam: 'x', help: 'steps' })
  })
  it('leave out lessons and exercises that do not exist', () => expect(learningEvents(new Student().day(1).answer(T, 'lesson', 'lesson').answer(T, 'question', 'gone').now.attempts)).toEqual([]))
  it('mark old answers and never invent their help', () => expect(learningEvents(new Student().day(1).answer(T, 'problem', 'p1', { old: true }).now.attempts)[0]).toMatchObject({ old: true, help: 'unknown', hints: undefined, seconds: undefined }))
})

describe('questions, tracing and bugs', () => {
  it('count once a day, however often they are repeated', () => {
    expect(credits((s) => { s.day(2); for (let i = 0; i < 20; i++) s.answer(T, 'trace', 't1'); return s }, 't1')).toEqual([1])
  })
  it('do not become right by answering again after the answer was shown', () => {
    expect(credits((s) => s.day(2).answer(T, 'trace', 't1', { correct: false }).answer(T, 'trace', 't1'), 't1')).toEqual([0])
  })
  it('are worth less soon after a mistake, and everything after a pause', () => {
    expect(credits((s) => s.day(9).answer(T, 'bug', 'b1', { correct: false }).day(8).answer(T, 'bug', 'b1').day(8 - KEPT_DAYS).answer(T, 'bug', 'b1'), 'b1')).toEqual([0, 0.7, 1])
  })
  it('show memory only after a pause', () => {
    const kept = (gap: number, correct = true) => work((s) => s.day(12).answer(T, 'question', 'q1').day(12 - gap).answer(T, 'question', 'q1', { correct }), 'q1').seen.map((o) => o.kept)
    expect(kept(KEPT_DAYS - 1)).toEqual([false])
    expect(kept(KEPT_DAYS)).toEqual([false, true])
    expect(kept(KEPT_DAYS, false)).toEqual([false, true])
  })
  it('change the day at midnight in Riyadh', () => {
    const at = (iso: string, correct: boolean) => ({ id: iso, at: Date.parse(iso), kind: 'question' as const, topic: T, item: 'q1', correct })
    const seen = (second: string) => readWork([at('2026-12-20T23:58:00+03:00', false), at(second, true)], NOW).get(`${T}/q1`)!.seen.map((o) => o.credit)
    expect(seen('2026-12-20T23:59:59+03:00')).toEqual([0])
    expect(seen('2026-12-21T00:00:00+03:00')).toEqual([0, 0.7])
  })
})

describe('code', () => {
  const P = [T, 'problem', 'p1'] as const
  it.each<[Help, object]>([
    ['none', { hints: 0 }], ['hints', { hints: 1 }], ['hints', { hints: 2 }], ['steps', { hints: 3 }], ['unknown', { old: true }],
    ['solution', { hints: 0, shown: NOW - 2 * 86_400_000 - 5 * 3600_000 }],
  ])('has the worth of its help: %s %o', (help, how) => {
    const w = work((s) => s.day(2).answer(...P, how))
    expect(w.seen).toMatchObject([{ help, credit: CREDIT[help] }])
    expect(alone(w)).toBe(help === 'none')
  })
  it('loses nothing by debugging, also over several days', () => {
    const w = work((s) => { s.day(3); for (let i = 0; i < 9; i++) s.answer(...P, { correct: false }); return s.day(2).answer(...P, { correct: false }).answer(...P) })
    expect(w).toMatchObject({ strength: 1, open: false })
    expect(alone(w)).toBe(true)
  })
  it('is unfinished and not failed on the same day', () => expect(work((s) => s.day(0).answer(...P, { correct: false }))).toMatchObject({ open: true, seen: [] }))
  it('counts once as not solved when the day is over', () => expect(work((s) => s.day(3).answer(...P, { correct: false }).day(2).answer(...P, { correct: false }))).toMatchObject({ open: true, strength: 0, seen: [{ ok: false }] }))
  it('counts a failure in an exam at once', () => expect(work((s) => s.day(0).answer(...P, { correct: false, exam: 'x' })).seen).toMatchObject([{ ok: false, exam: true }]))
  it('gains nothing from the same code again', () => {
    expect(credits((s) => { s.day(9).answer(...P, { hints: 3 }); for (let d = 8; d >= 0; d--) s.day(d).answer(...P, { again: true }); return s })).toEqual([0.5])
    expect(credits((s) => s.day(9).answer(...P).day(4).answer(...P, { again: true, correct: false }))).toEqual([1])
  })
  it('gives almost nothing for copying a solution, today or tomorrow', () => {
    const shown = NOW - 6 * 86_400_000 - 6 * 3600_000
    expect(credits((s) => s.day(6).answer(...P, { shown }))).toEqual([0.2])
    expect(credits((s) => s.day(5).answer(...P, { shown }))).toEqual([0.7])
    expect(credits((s) => s.day(3).answer(...P, { shown }))).toEqual([1])
  })
  it('gets back to independent after help, by a repeat from an empty file', () => {
    const w = work((s) => s.day(8).answer(...P, { hints: 3 }).day(1).answer(...P, { review: true }))
    expect(w.seen).toMatchObject([{ credit: 0.5 }, { credit: 1, kept: true }])
    expect(alone(w)).toBe(true)
    expect(w.strength).toBeCloseTo((3 * 1 + 2 * 0.5) / 5)
  })
  it('counts a failed repeat', () => expect(work((s) => s.day(8).answer(...P).day(1).answer(...P, { correct: false, review: true })).seen).toMatchObject([{ ok: true }, { ok: false, kept: true }]))
})
