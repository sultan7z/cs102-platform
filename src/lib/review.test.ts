import { describe, expect, it } from 'vitest'
import { riyadhDay } from './progress.ts'
import { dueNow, notebook, WAITS } from './review.ts'
import type { Attempt, Kind } from './store.ts'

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
  it('counts a late review from the day it happened', () => expect(dueIn([on(0, false), on(9, true)])).toEqual([9 + WAITS[1]]))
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
