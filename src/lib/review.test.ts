import { describe, expect, it } from 'vitest'
import { riyadhDay } from './progress.ts'
import { learn } from './learn.ts'
import { NOW, Student } from './profiles.fixture.ts'
import { CHECK_WAITS, dueNow, HARD_AFTER, HARD_WAITS, notebook, PER_DAY, REDO_AFTER, schedule, WAITS } from './review.ts'
import { readSettings, type Attempt, type Kind } from './store.ts'

const START = Date.parse('2027-01-01T18:00:00+03:00')
const on = (day: number, correct: boolean, kind: Kind = 'question', item = 'q1', hour = 0): Attempt =>
  ({ at: START + day * 86_400_000 + hour * 3_600_000, kind, topic: 'arrays-2d', item, correct })
const dueIn = (attempts: Attempt[]) => notebook(attempts).map((r) => r.due - riyadhDay(START))

describe('notebook', () => {
  it('stays empty while every answer is right', () => expect(notebook([on(0, true), on(1, true, 'trace', 't1')])).toEqual([]))
  it('brings a mistake back the next day', () => {
    const list = notebook([on(0, false)])
    expect(dueIn([on(0, false)])).toEqual([1])
    expect(dueNow(list, START)).toEqual([])
    expect(dueNow(list, Date.parse('2027-01-02T00:00:00+03:00'))).toHaveLength(1)
  })
  it('waits longer after each right answer and then lets the item go', () => {
    let day = 0
    const attempts = [on(0, false)]
    for (const [i, wait] of WAITS.entries()) {
      day += wait
      expect(dueIn(attempts)).toEqual([day])
      expect(notebook(attempts)[0].stage).toBe(i)
      attempts.push(on(day, true))
    }
    expect(notebook(attempts)).toEqual([])
  })
  it('does not count a right answer before the due day', () => {
    expect(dueIn([on(0, false), on(0, true, 'question', 'q1', 1)])).toEqual([1])
    expect(dueIn([on(0, false), on(1, true), on(2, true)])).toEqual([1 + WAITS[1]])
  })
  it('counts a late review from the day it happened', () => expect(dueIn([on(0, false), on(2, true)])).toEqual([2 + WAITS[1]]))
  it('skips a wait that is already proven, because it was remembered for longer', () => {
    expect(notebook([on(0, false), on(9, true)])[0]).toMatchObject({ stage: 2 })
    expect(dueIn([on(0, false), on(9, true)])).toEqual([9 + WAITS[2]])
  })
  it('starts over after a wrong answer', () => {
    const list = notebook([on(0, false), on(1, true), on(4, true), on(11, false)])
    expect(list[0]).toMatchObject({ stage: 0, misses: 2 })
    expect(dueIn([on(0, false), on(1, true), on(4, true), on(11, false)])).toEqual([12])
  })
  it('uses only the last test run of a day for code', () => {
    const tries = [on(0, false, 'problem', 'p1'), on(0, false, 'problem', 'p1', 1)]
    expect(notebook([...tries, on(0, true, 'problem', 'p1', 2)])).toEqual([])
    expect(notebook(tries)[0].misses).toBe(1)
  })
  it('puts the longest overdue first and ignores items that no longer exist', () => {
    const list = notebook([on(3, false, 'bug', 'b1'), on(0, false), { ...on(0, false), item: 'gone' }, { ...on(0, false), topic: 'gone' }, on(0, false, 'lesson', 'lesson')])
    expect(list.map((r) => r.key)).toEqual(['arrays-2d/question/q1', 'arrays-2d/bug/b1'])
  })
})

describe('waits that follow the student', () => {
  it('get shorter for something missed again and again', () => {
    const attempts = Array.from({ length: HARD_AFTER }, (_, i) => on(i * 2, false))
    const last = (HARD_AFTER - 1) * 2
    expect(notebook(attempts)[0].waits).toEqual(HARD_WAITS)
    expect(dueIn([...attempts, on(last + 1, true)])).toEqual([last + 1 + HARD_WAITS[1]])
  })
  it('do not grow after a review that needed help', () => {
    const solve = (more: Partial<Attempt>) => notebook([on(0, false, 'problem', 'p1'), { ...on(1, true, 'problem', 'p1'), id: 'x', ...more }])[0].stage
    expect(solve({ hints: 0 })).toBe(1)
    expect(solve({ hints: 1 })).toBe(0)
    expect(solve({ shown: START + 86_400_000 })).toBe(0)
  })
  it('ignore code that had already passed', () => expect(notebook([{ ...on(0, false, 'problem', 'p1'), again: true }])).toEqual([]))
  it('count one answer a day, on each side of midnight in Riyadh', () => {
    const at = (iso: string, correct: boolean): Attempt => ({ at: Date.parse(iso), kind: 'question', topic: 'arrays-2d', item: 'q1', correct })
    const missed = at('2027-01-01T23:59:00+03:00', false)
    expect(notebook([missed, at('2027-01-01T23:59:30+03:00', true)])[0].stage).toBe(0)
    expect(notebook([missed, at('2027-01-02T00:00:00+03:00', true)])[0].stage).toBe(1)
    expect(notebook([missed, at('2027-01-02T00:00:00+03:00', true), at('2027-01-02T20:00:00+03:00', true)])[0].stage).toBe(1)
  })
  it('never bring back what was finished under the rules of Phase 1', () => {
    // Every finished history of Phase 1 has right answers with at least the normal waits between them.
    for (const late of [0, 1, 5, 40]) for (let misses = 1; misses < 6; misses++) {
      const attempts = Array.from({ length: misses }, (_, i) => on(i, false))
      let day = misses - 1
      for (const wait of WAITS) { day += wait + late; attempts.push({ ...on(day, true), hints: 2 }) }
      expect(notebook(attempts)).toEqual([])
    }
  })
})

describe('the queue of a day', () => {
  const at = (s: Student, now = NOW) => learn({ attempts: s.now.attempts, exams: [], settings: readSettings(), learning: { version: 2, sessions: [], skipped: {} } }, now).queue
  const DAY = 86_400_000
  const ALL = ['question', 'trace', 'bug', 'problem'] as const
  it('has a limit and says what waits', () => {
    const q = at(new Student().day(3).do('arrays-2d', [...ALL], { correct: false }).do('cs101-review', [...ALL], { correct: false }))
    expect(q.today).toHaveLength(PER_DAY)
    expect(q.today.filter((r) => r.content.kind === 'problem').length).toBeLessThanOrEqual(3)
    expect(q.waiting.length).toBeGreaterThan(20)
  })
  it('puts repeated mistakes first', () => {
    const s = new Student().day(4).do('arrays-2d', ['question'], { correct: false }).day(3).answer('arrays-2d', 'question', 'q3', { correct: false }).day(2).answer('arrays-2d', 'question', 'q3', { correct: false })
    expect(at(s).today[0].key).toBe('arrays-2d/question/q3')
  })
  it('brings a problem back that was solved with help, until it is solved alone', () => {
    const s = new Student().day(REDO_AFTER).answer('arrays-2d', 'problem', 'p1', { hints: 3 })
    expect(at(s).today).toMatchObject([{ reason: 'redo', key: 'arrays-2d/problem/p1' }])
    expect(at(s, NOW - DAY).today).toEqual([])
    s.day(0).answer('arrays-2d', 'problem', 'p1', { review: true })
    expect([...at(s).today, ...at(s).later].filter((r) => r.reason === 'redo')).toEqual([])
  })
  it('checks what went well a few times and then stops', () => {
    const s = new Student().day(60).do('arrays-2d', [...ALL])
    const wait = (days: number) => at(s, NOW - (60 - days) * DAY).today.length
    expect(wait(CHECK_WAITS[0] - 1)).toBe(0)
    expect(wait(CHECK_WAITS[0])).toBeGreaterThan(0)
    for (const d of [50, 34, 3]) s.day(d).do('arrays-2d', ['question', 'trace', 'bug'])
    expect(at(s, NOW + 400 * DAY).today).toEqual([])
  })
  it('does not flood somebody who was away for a long time', () => {
    const s = new Student().day(300).do('arrays-2d', [...ALL], { correct: false }).do('class-design-1', [...ALL])
    expect(at(s).today.length).toBeLessThanOrEqual(PER_DAY)
  })
  it('moves a review before an assessment, once', () => {
    const [r] = notebook([on(0, false), on(1, true), on(4, true)])
    const day = r.due - 3
    const exam = { id: 'x', day, covers: ['arrays-2d'] }
    const now = START + 5 * DAY
    expect(schedule([r], now, exam).later).toMatchObject([{ due: day - 2, before: 'x' }])
    expect(schedule([r], now, { ...exam, covers: ['generics'] }).later).toMatchObject([{ due: r.due }])
    expect(schedule([{ ...r, lastDay: day - 3 }], now, exam).later[0].before).toBeUndefined()
  })
})
