import { describe, expect, it } from 'vitest'
import { topics } from '../../content/index.ts'
import { alone, learningEvents, readWork } from './evidence.ts'
import { summary } from './exam.ts'
import { readMastery } from './mastery.ts'
import { stampOld } from './migrate.ts'
import { NOW } from './profiles.fixture.ts'
import { knownHelp } from './record.ts'
import type { Attempt, Draft, Exam } from './store.ts'

const T = 'arrays-2d'
const HOUR = 3600_000
const time = (iso: string) => Date.parse(`${iso}+03:00`)
const code = (at: number, more: Partial<Attempt> = {}, item = 'p1'): Attempt => ({ id: `${at}${item}`, at, kind: 'problem', topic: T, item, correct: true, hints: 0, ...more })
const work = (...attempts: Attempt[]) => readWork(attempts, NOW).get(`${T}/p1`)!
const topic = (attempts: Attempt[]) => readMastery(attempts, readWork(attempts, NOW)).topics.get(T)!
const EXAM = { exam: 'quiz-1-1' }
const contexts: [string, Partial<Attempt>][] = [['practice', {}], ['a study session', { session: 's1' }], ['a repeat', { review: true }], ['an exam', EXAM]]

describe.each(contexts)('a solution that was open before %s', (_, context) => {
  const noon = time('2026-12-20T12:00:00')
  const after = (hours: number) => work(code(noon + hours * HOUR, { shown: noon, ...context }))
  it('counts very little on the same day', () => {
    expect(after(2)).toMatchObject({ seen: [{ ok: true, credit: 0.2, help: 'solution' }] })
    expect(alone(after(2))).toBe(false)
  })
  it('is as fresh a few minutes later when midnight is between them', () => {
    const w = work(code(time('2026-12-21T00:10:00'), { shown: time('2026-12-20T23:50:00'), ...context }))
    expect(w).toMatchObject({ seen: [{ ok: true, credit: 0.2, help: 'solution' }] })
    expect(alone(w)).toBe(false)
  })
  it('is not independent for two more days, and then it is', () => {
    expect(after(26)).toMatchObject({ seen: [{ credit: 0.7, help: 'recent' }] })
    expect(alone(after(26))).toBe(false)
    expect(alone(after(50))).toBe(false)
    expect(after(74)).toMatchObject({ seen: [{ credit: 1, help: 'none' }] })
    expect(alone(after(74))).toBe(true)
  })
  it('is remembered from an earlier answer to the same problem', () => {
    const w = work(code(noon, { shown: noon - HOUR }), code(noon + HOUR, context))
    expect(alone(w)).toBe(false)
    expect(w.strength).toBeLessThan(0.3)
  })
  it('does not count when it was opened afterwards', () => {
    expect(alone(work(code(noon, context), code(noon + HOUR, { shown: noon + 0.5 * HOUR, again: true })))).toBe(true)
  })
})

describe('an exam', () => {
  const day = (ago: number) => NOW - ago * 24 * HOUR
  const problems = topics.find((t) => t.id === T)!.problems.map((p) => p.id)
  it.each([[3, {}], [3, EXAM], [8, {}], [8, EXAM]])('gives no independence for %i problems whose solution was open the same day %o', (n, context) => {
    const s = topic(problems.slice(0, n).map((id) => code(day(2), { shown: day(2) - HOUR, ...context }, id)))
    expect(s).toMatchObject({ independent: 0, accuracy: 1, code: { alone: 0, helped: n } })
  })
  it('gives it back after a pause, by the same problems or by others', () => {
    const copied = problems.slice(0, 4).map((id) => code(day(9), { shown: day(9) - HOUR, ...EXAM }, id))
    expect(topic(copied).independent).toBe(0)
    expect(topic([...copied, ...problems.slice(0, 4).map((id) => code(day(4), { shown: day(9) - HOUR, exam: 'quiz-1-2' }, id))])).toMatchObject({ independent: 0.8, code: { alone: 4, helped: 0 } })
    expect(topic([...copied, ...problems.slice(4, 8).map((id) => code(day(8), EXAM, id))])).toMatchObject({ independent: 0.5, code: { alone: 4, helped: 4 } })
  })
  it('keeps its marks and its answers, whatever was open before', () => {
    const exam: Exam = { id: EXAM.exam, preset: 'quiz-1', startedAt: day(2), finishedAt: day(2) + HOUR, minutes: 60, items: [{ kind: 'problem', topic: T, item: 'p1', points: 4, score: 4, files: {} }] }
    const answers = [code(day(2), { shown: day(2) - HOUR, ...EXAM })]
    expect(summary(exam)).toMatchObject({ score: 4, points: 4 })
    expect(learningEvents(answers)[0]).toMatchObject({ correct: true, help: 'solution' })
    expect(topic(answers)).toMatchObject({ accuracy: 1, independent: 0, code: { tried: 1, helped: 1 } })
  })
  it('sees hints that were open shortly before, and forgets them after three days', () => {
    const with2 = (hours: number, hints = 2) => work(code(day(2), { hints, hinted: day(2) - hours * HOUR, ...EXAM } as Partial<Attempt>))
    expect(with2(1)).toMatchObject({ seen: [{ help: 'hints', credit: 0.7 }] })
    expect(with2(1, 3)).toMatchObject({ seen: [{ help: 'steps', credit: 0.5 }] })
    expect(alone(with2(80))).toBe(true)
    // The hints are known from the practice before the exam.
    expect(alone(work(code(day(2), { hints: 2 }), code(day(2) + HOUR, EXAM)))).toBe(false)
  })
  it('says that nobody knows when nothing was recorded', () => {
    const w = work({ at: day(9), kind: 'problem', topic: T, item: 'p1', correct: true, ...EXAM })
    expect(w).toMatchObject({ seen: [{ help: 'unknown', credit: 0.8 }] })
    expect(topic(w.events.map((e) => ({ at: e.at, kind: 'problem', topic: T, item: 'p1', correct: true, ...EXAM })))).toMatchObject({ independent: undefined, code: { unknown: 1, helped: 0 } })
  })
  it('that was failed stays a failure with or without help', () => expect(work(code(day(2), { correct: false, shown: day(2) - HOUR, ...EXAM }))).toMatchObject({ seen: [{ ok: false, credit: 0 }] }))
})

it('after a failed exam the same problem can be solved on the same day, and the other way round', () => {
  const noon = time('2026-12-20T12:00:00')
  const oks = (...all: Attempt[]) => work(...all).seen.map((o) => o.ok)
  expect(oks(code(noon, { correct: false, ...EXAM }), code(noon + HOUR))).toEqual([false, true])
  expect(oks(code(noon), code(noon + HOUR, { correct: false, ...EXAM }))).toEqual([true, false])
})

it('one problem in several contexts is one piece of evidence with the help of all of them', () => {
  const noon = time('2026-12-10T12:00:00')
  const all = [code(noon, { hints: 1, session: 's1' }), code(noon + HOUR, { shown: noon + 0.5 * HOUR, review: true }), code(noon + 2 * HOUR, EXAM), code(noon + 3 * HOUR)]
  expect(work(...all).seen).toHaveLength(1)
  expect(alone(work(...all))).toBe(false)
  expect(alone(work(...all, code(noon + 6 * 24 * HOUR, { exam: 'quiz-1-2' })))).toBe(true)
})

describe('what is saved with an answer', () => {
  const at = NOW
  const draft = (id: string, more: Partial<Draft> = {}): Draft => ({ id, files: {}, hints: 0, tried: [], ...more })
  const normal = `${T}/p1`
  const repeat = `review/${T}/problem/p1/1-0`
  it('takes the newest look at the solution from every draft', () => {
    expect(knownHelp([draft(normal, { seen: at - 9, looked: at - 5 }), draft(repeat, { seen: at - 7 })], undefined)).toMatchObject({ shown: at - 5, hints: 0 })
    expect(knownHelp([], undefined)).toEqual({ hints: 0 })
  })
  it('takes open hints of this draft, and the last time for hints of another one', () => {
    const other = draft(normal, { hints: 3, hinted: at - 50 } as Partial<Draft>)
    expect(knownHelp([other], other)).toEqual({ hints: 3 })
    expect(knownHelp([other, draft(repeat)], draft(repeat))).toEqual({ hints: 3, hinted: at - 50 })
    expect(knownHelp([other], undefined)).toEqual({ hints: 3, hinted: at - 50 })
  })
  it('leaves the hints out when nobody knows when they were open', () => expect(knownHelp([draft(normal, { hints: 2 })], undefined)).toEqual({}))
})

it('old exam answers get only the help that the saved code proves', () => {
  const at = time('2026-12-10T12:00:00')
  const old: Attempt = { at, kind: 'problem', topic: T, item: 'p1', correct: true, ...EXAM }
  const help = (more: Partial<Draft>[]) => learningEvents(stampOld([old], more.map((d) => ({ id: `${T}/p1`, files: {}, hints: 0, tried: [], ...d }))))[0].help
  expect(help([])).toBe('unknown')
  expect(help([{}])).toBe('none')
  expect(help([{ hints: 1 }])).toBe('unknown')
  expect(help([{ seen: at - HOUR }])).toBe('solution')
  // Opened long ago, and nobody knows whether it was opened again.
  expect(help([{ seen: at - 200 * HOUR }])).toBe('unknown')
  expect(help([{ seen: at + HOUR }])).toBe('none')
})
