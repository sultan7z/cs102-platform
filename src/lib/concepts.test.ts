import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { conceptMap } from '../../content/concept-map.ts'
import { concepts } from '../../content/concepts.ts'
import { topics } from '../../content/index.ts'
import { conceptProblems, conceptsOf, contentGaps, exercises, exercisesOf } from './concepts.ts'

const change = (id: string, patch: object) => concepts.map((c) => (c.id === id ? { ...c, ...patch } : c))
const problems = (all = concepts, map = conceptMap) => conceptProblems(all, map, topics)

describe('concepts', () => {
  it('are sound: ids, prerequisites, order, lesson parts and exercises', () => expect(problems()).toEqual([]))
  it('cover every exercise of the course', () => {
    expect(exercises.size).toBe(topics.reduce((n, t) => n + t.lesson.check.length + t.quiz.length + t.traces.length + t.bugs.length + t.problems.length + (t.guide?.quiz.length ?? 0), 0))
    expect([...exercises.values()].every((e) => e.main.length >= 1 && e.main.length <= 3)).toBe(true)
  })
  it('give every topic at least four main ones', () => {
    for (const t of topics) expect(conceptsOf(t.id).filter((c) => !c.extra).length).toBeGreaterThanOrEqual(4)
  })
  it('have an explanation and a goal in both languages', () => {
    for (const c of concepts) for (const { en, ar } of [c.about, c.goal]) {
      expect(en, c.id).toMatch(/^[^\u0600-\u06ff]+$/)
      expect(ar, c.id).toMatch(/[\u0600-\u06ff]/)
    }
  })
  it('are all explained in the documentation', () => {
    const doc = readFileSync('docs/concept-taxonomy.md', 'utf8')
    expect(concepts.filter((c) => !doc.includes(`\`${c.id}\``)).map((c) => c.id)).toEqual([])
  })
})

describe('the check of the concepts finds', () => {
  it.each([
    ['a missing prerequisite', change('loops', { needs: ['gone'] }), 'unknown prerequisite gone'],
    ['a circle', change('expressions', { needs: ['loops'] }), 'part of a circle'],
    ['a duplicate', [...concepts, concepts[0]], 'duplicate id'],
    ['a prerequisite that is taught later', change('loops', { needs: ['lambdas'] }), 'taught later'],
    ['a lesson part that does not exist', change('loops', { section: 40 }), 'no lesson part'],
    ['a concept without exercises', [...concepts, { ...concepts[0], id: 'new-one' }], 'new-one: no exercise trains it'],
  ])('%s', (_, all, text) => expect(problems(all).join('\n')).toContain(text))
  it.each([
    ['an exercise without a concept', { c1: '' }, 'arrays-2d/c1: no main concept'],
    ['an unknown concept', { c1: 'gone' }, 'unknown concept gone'],
    ['an exercise that does not exist', { z9: 'loops' }, 'arrays-2d/z9: no such exercise'],
    ['a concept named twice', { c1: '2d-create + 2d-create' }, 'a concept twice'],
  ])('%s', (_, tags, text) => expect(problems(concepts, { ...conceptMap, 'arrays-2d': { ...conceptMap['arrays-2d'], ...tags } }).join('\n')).toContain(text))
})

describe('content gaps', () => {
  it('are listed apart from the student', () => {
    const gaps = contentGaps()
    expect(gaps.find((g) => g.concept.id === 'final-methods')).toMatchObject({ exercises: 1, code: false })
    expect(gaps.some((g) => g.concept.id === 'hashmap')).toBe(false)
    expect(gaps.every((g) => exercisesOf(g.concept.id).main.length > 0)).toBe(true)
  })
})
