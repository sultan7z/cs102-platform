import { describe, expect, it } from 'vitest'
import { assessments } from '../../content/course.ts'
import { changed, fingerprint } from '../java/check.ts'
import { shuffled } from '../ui/Question.tsx'
import { bugFacts, itemsOf, topicContent, traceFacts } from './content.ts'
import { codeScore, contentOf, gradeItem, pickItems, summary } from './exam.ts'
import type { ExamItem } from './store.ts'

const quiz = assessments[0]
const topics = quiz.covers.map((t) => topicContent(t)!)
const key = (i: ExamItem) => `${i.topic}/${i.item}`

describe('pickItems', () => {
  const runs = Array.from({ length: 200 }, () => pickItems(quiz, topics, new Set()))
  it('follows the mix and never repeats an item', () => {
    for (const items of runs) {
      const count = (kind: string) => items.filter((i) => i.kind === kind).length
      expect([count('question'), count('trace'), count('bug'), count('problem')]).toEqual([8, 2, 1, 1])
      expect(new Set(items.map(key)).size).toBe(12)
    }
  })
  it('gives every covered topic a fair share of the points', () => {
    for (const items of runs) {
      const load = topics.map((t) => items.filter((i) => i.topic === t.id).reduce((n, i) => n + i.points, 0))
      expect(Math.min(...load)).toBeGreaterThanOrEqual(3)
      expect(Math.max(...load) - Math.min(...load)).toBeLessThanOrEqual(2)
    }
  })
  it('keeps exam-level code out of a short quiz', () => {
    const levels = runs.flatMap((items) => items.filter((i) => i.kind === 'problem').map((i) => (contentOf(i).item as { level: string }).level))
    expect(new Set(levels)).toEqual(new Set(['easy', 'medium']))
  })
  it('uses new items before items from earlier exams', () => {
    const [first] = topics
    const questions = itemsOf(first).filter((i) => i.kind === 'question').map((i) => `${first.id}/${i.item.id}`)
    const seen = new Set(questions.slice(0, 7))
    const picked = pickItems({ ...quiz, mix: { questions: 3, traces: 0, bugs: 0, problems: 0 } }, [first], seen)
    expect(picked.map(key).sort()).toEqual(questions.slice(7).sort())
  })
  it('stops when the topics have no more items', () => {
    expect(pickItems({ ...quiz, mix: { questions: 0, traces: 99, bugs: 0, problems: 0 } }, [topics[0]], new Set())).toHaveLength(5)
  })
})

describe.each(assessments.slice(1).filter((a) => a.covers.every((t) => topicContent(t))))('$title', (exam) => {
  const covered = exam.covers.map((t) => topicContent(t)!)
  const runs = Array.from({ length: 100 }, () => pickItems(exam, covered, new Set()))
  it('has the full mix, spread evenly over its topics', () => {
    for (const items of runs) {
      expect(items).toHaveLength(Object.values(exam.mix).reduce((n, m) => n + m, 0))
      expect(new Set(items.map((i) => `${i.topic}/${i.kind}/${i.item}`)).size).toBe(items.length)
      const load = covered.map((t) => items.filter((i) => i.topic === t.id).reduce((n, i) => n + i.points, 0))
      expect(Math.max(...load) - Math.min(...load)).toBeLessThanOrEqual(4)
    }
  })
  it('includes exam-level code only when there is time for it', () => {
    const levels = runs.flatMap((items) => items.filter((i) => i.kind === 'problem').map((i) => (contentOf(i).item as { level: string }).level))
    expect(levels.includes('exam')).toBe(exam.minutes > 30)
  })
})

describe('grading', () => {
  const item = (kind: ExamItem['kind'], id: string, points: number, answer?: string): ExamItem => ({ kind, topic: 'arrays-2d', item: id, points, answer })
  it('grades multiple choice', () => {
    expect(gradeItem(item('question', 'q1', 1, '1')).score).toBe(1)
    expect(gradeItem(item('question', 'q1', 1, '0')).score).toBe(0)
    expect(gradeItem(item('question', 'q1', 1)).score).toBe(0)
  })
  it('does not accept a missing answer when option 0 is right', () => expect(gradeItem(item('question', 'q4', 1)).score).toBe(0))
  it('gives part of the points for part of a trace', () => {
    const { output } = traceFacts('arrays-2d', 't4')
    expect(gradeItem(item('trace', 't4', 2, output)).score).toBe(2)
    expect(gradeItem(item('trace', 't4', 2, output.split('\n').slice(0, 2).join('\n'))).score).toBe(1)
    expect(gradeItem(item('trace', 't4', 2)).score).toBe(0)
  })
  it('grades the line of a bug', () => {
    const { file, line } = bugFacts('arrays-2d', 'b1')
    expect(gradeItem(item('bug', 'b1', 1, `${file}:${line}`)).score).toBe(1)
    expect(gradeItem(item('bug', 'b1', 1, `${file}:${line + 1}`)).score).toBe(0)
  })
  it('leaves code ungraded until tests have run', () => {
    const code = item('problem', 'p1', 4)
    expect(gradeItem(code).score).toBeUndefined()
    expect(codeScore(code, 2, 3).score).toBe(2.5)
  })
  it('puts the weakest topic first and leaves out ungraded items', () => {
    const exam = { id: 'x', preset: 'quiz-1', startedAt: 0, minutes: 20, items: [
      { ...item('question', 'q1', 1), score: 1 },
      { ...item('question', 'q1', 1), topic: 'class-design-1', score: 0 },
      item('problem', 'p1', 4),
    ] }
    const s = summary(exam)
    expect([s.score, s.points, s.ungraded]).toEqual([1, 2, 1])
    expect(s.topics.map((t) => t.topic)).toEqual(['class-design-1', 'arrays-2d'])
  })
})

describe('attempts', () => {
  const { starter, solution } = topicContent('cs101-review')!.problems[0]
  const file = starter['Main.java']
  it('needs real changes, not spaces or comments', () => {
    expect(changed(starter, starter)).toBe(false)
    expect(changed(starter, { 'Main.java': file.replace('return 0;', '// think\n\n   return 0;') })).toBe(false)
    expect(changed(starter, solution)).toBe(true)
  })
  it('recognises the same version', () => {
    expect(fingerprint(starter)).toBe(fingerprint({ 'Main.java': file.replaceAll('    ', '\t') }))
    expect(fingerprint(starter)).not.toBe(fingerprint(solution))
  })
})

it('puts every option in every place about equally often', () => {
  const places = [0, 0, 0, 0]
  for (let seed = 0; seed < 4000; seed++) places[shuffled(4, 1.7e12 + seed * 7919).indexOf(0)]++
  for (const n of places) expect(n).toBeGreaterThan(850)
})
