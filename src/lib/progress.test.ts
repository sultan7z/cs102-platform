import { describe, expect, it } from 'vitest'
import { assessments } from '../../content/course.ts'
import { topics } from '../../content/index.ts'
import { itemsOf } from './content.ts'
import { readWork } from './evidence.ts'
import { readMastery } from './mastery.ts'
import { compareOutput, daysUntil, nextAssessment, suggest, topicProgress } from './progress.ts'
import type { Attempt } from './store.ts'

const at = (iso: string) => Date.parse(iso)
const done = (topic: string, item: string, correct = true): Attempt => ({ at: 0, kind: 'question', topic, item, correct })

describe('countdown', () => {
  it('counts calendar days in Riyadh, not in UTC', () => {
    expect(daysUntil(assessments[0].start, at('2027-01-05T20:59:00Z'))).toBe(1)
    expect(daysUntil(assessments[0].start, at('2027-01-05T21:00:00Z'))).toBe(0)
  })
  it('moves to the next assessment the day after', () => {
    expect(nextAssessment(assessments, at('2027-01-06T20:00:00+03:00'))?.id).toBe('quiz-1')
    expect(nextAssessment(assessments, at('2027-01-07T00:00:00+03:00'))?.id).toBe('major-1')
    expect(nextAssessment(assessments, at('2027-05-03T00:00:00+03:00'))).toBeUndefined()
  })
  it('uses syllabus weights that match the exam share of the grade', () => {
    expect(assessments.reduce((sum, a) => sum + a.weight, 0)).toBe(10 + 30 + 40)
  })
})

describe('suggestion', () => {
  const [topic] = topics
  it('starts with the lesson of the first topic', () => {
    expect(suggest(topics, [])).toMatchObject({ topic: topic.id, kind: 'lesson', reason: 'start' })
  })
  it('counts only the latest answer', () => {
    const id = topic.traces[0].id
    const before = topicProgress(topic, [done(topic.id, id)]).completion
    expect(topicProgress(topic, [done(topic.id, id), done(topic.id, id, false)]).completion).toBeLessThan(before)
  })
  it('stops when everything is correct', () => {
    const all = [done(topic.id, 'lesson'), ...itemsOf(topic).map((i) => done(topic.id, i.item.id))]
    expect(suggest([topic], all)).toBeUndefined()
  })
})

describe('compareOutput', () => {
  it('ignores trailing spaces and the last newline', () => expect(compareOutput('a\nb\n', 'a \nb').correct).toBe(true))
  it('is strict about the text itself', () => expect(compareOutput('3.0\n', '3').correct).toBe(false))
  it('reports missing and extra lines', () => {
    expect(compareOutput('a\nb\n', 'a').lines[1]).toEqual({ want: 'b', got: undefined, same: false })
    expect(compareOutput('a\n', 'a\nb').correct).toBe(false)
  })
})

/**
 * Until Phase 1.1 a topic counted as ready at 60%, and everything except code gave 62.5%.
 * The 62.5% are still right as finished work. They must never again be read as knowledge.
 */
describe('progress without writing any code', () => {
  const noCode = (topic: (typeof topics)[number]) => [done(topic.id, 'lesson'), ...itemsOf(topic).filter((i) => i.kind !== 'problem').map((i) => ({ ...done(topic.id, i.item.id), kind: i.kind }))]
  it.each(topics.map((t) => [t.id, t] as const))('%s is 62.5% finished and not mastered', (_, topic) => {
    const attempts = noCode(topic)
    const { completion, parts } = topicProgress(topic, attempts)
    expect(parts.find((p) => p.kind === 'problem')?.done).toBe(0)
    expect(completion).toBeCloseTo(0.625)
    const state = readMastery(attempts, readWork(attempts, 86_400_000)).topics.get(topic.id)!
    expect(state.standing).toBe('growing')
    expect(state.mastery).toBeLessThan(0.8)
    expect(state.conditions.find((c) => c.id === 'alone')?.met).toBe(false)
  })
})
