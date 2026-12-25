import { describe, expect, it } from 'vitest'
import { topics } from '../../content/index.ts'
import { minutesLeft, nextPart, recentDays, solvedProblems, streak, weakSpots } from './stats.ts'
import { itemsOf } from './content.ts'
import type { Attempt, Draft } from './store.ts'

const NOW = Date.parse('2026-12-28T10:00:00+03:00')
const DAY = 86_400_000
const answer = (daysAgo: number, item: string, correct = true, kind: Attempt['kind'] = 'question'): Attempt => ({ at: NOW - daysAgo * DAY, topic: 'arrays-2d', kind, item, correct })
const draft = (id: string, seen?: number): Record<string, Draft> => ({ [id]: { id, files: {}, hints: 0, tried: [], seen } })

describe('last seven days', () => {
  it('shows every day, also without work', () => {
    expect(recentDays([], NOW)).toHaveLength(7)
    expect(recentDays([], NOW).every((d) => d.right + d.missed === 0)).toBe(true)
  })
  it('counts an exercise once a day with its last answer', () => {
    const days = recentDays([answer(0, 'q1', false), answer(0, 'q1'), answer(0, 'q2', false), answer(1, 'q1')], NOW)
    expect(days.at(-1)).toMatchObject({ right: 1, missed: 1 })
    expect(days.at(-2)).toMatchObject({ right: 1, missed: 0 })
  })
  it('does not count a finished lesson as an exercise', () => expect(recentDays([answer(0, 'lesson', true, 'lesson')], NOW).at(-1)).toMatchObject({ right: 0 }))
  it('changes the day at midnight in Riyadh', () => {
    const late = { ...answer(0, 'q1'), at: Date.parse('2026-12-27T20:59:00Z') }
    expect(recentDays([late], NOW).at(-2)?.right).toBe(1)
    expect(recentDays([{ ...late, at: late.at + 60_000 }], NOW).at(-1)?.right).toBe(1)
  })
})

describe('days in a row', () => {
  it('is zero without answers', () => expect(streak([], NOW)).toBe(0))
  it('does not end while today is still empty', () => expect(streak([answer(1, 'a'), answer(2, 'b')], NOW)).toBe(2))
  it('ends after a day without work', () => expect(streak([answer(0, 'a'), answer(2, 'b')], NOW)).toBe(1))
})

describe('solved problems', () => {
  const attempts = [answer(2, 'p1', false, 'problem'), answer(1, 'p1', true, 'problem'), answer(0, 'p1', true, 'problem')]
  it('counts a problem once', () => expect(solvedProblems(attempts, {})).toEqual({ solved: 1, alone: 1 }))
  it('knows when the solution was opened first', () => expect(solvedProblems(attempts, draft('arrays-2d/p1', NOW - 1.5 * DAY)).alone).toBe(0))
  it('allows looking at the solution afterwards', () => expect(solvedProblems(attempts, draft('arrays-2d/p1', NOW)).alone).toBe(1))
})

describe('topics', () => {
  const topic = topics.find((t) => t.id === 'arrays-2d')!
  const all = [answer(0, 'lesson', true, 'lesson'), ...itemsOf(topic).map((i) => answer(0, i.item.id, true, i.kind))]
  it('estimates no work for a finished topic', () => {
    expect(minutesLeft(topic, [])).toBeGreaterThan(60)
    expect(minutesLeft(topic, all)).toBe(0)
  })
  it('starts with the lesson and ends with nothing', () => {
    expect(nextPart(topic, [])?.kind).toBe('lesson')
    expect(nextPart(topic, all)).toBeUndefined()
  })
  it('puts the topic with most open mistakes first', () => {
    const review = (id: string) => ({ content: { topic: id } }) as Parameters<typeof weakSpots>[0][number]
    expect(weakSpots([review('a'), review('b'), review('b')])).toEqual([{ topic: 'b', open: 2 }, { topic: 'a', open: 1 }])
  })
})
