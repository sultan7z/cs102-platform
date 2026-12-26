import { describe, expect, it } from 'vitest'
import { topics } from '../../content/index.ts'
import { exercises } from './concepts.ts'
import { learn } from './learn.ts'
import { readWork } from './evidence.ts'
import { NOW, profiles, Student, type ProfileId } from './profiles.fixture.ts'
import { linkTo, practiceLink } from './recommend.ts'
import { exerciseAt } from './routes.ts'
import { planSession, stepLink } from './session.ts'
import { readSettings } from './store.ts'

const routeOf = (link: string) => link.slice(2).split('/')

describe('links to exercises', () => {
  it.each([...exercises.values()].map((e) => [e.key, e] as const))('%s opens exactly this exercise', (_, e) => {
    const link = linkTo(e.topic, e.kind, e.id)
    expect(exerciseAt(routeOf(link))).toEqual({ found: e })
  })
  it('all differ from each other', () => expect(new Set([...exercises.values()].map((e) => linkTo(e.topic, e.kind, e.id))).size).toBe(exercises.size))
  it('reach the questions of a guide and of a lesson', () => {
    expect(linkTo('collections', 'question', 'g1')).toBe('#/t/collections/question/g1')
    expect(exerciseAt(routeOf('#/t/collections/question/g1'))?.found?.main).toContain('choosing-collections')
    expect(exerciseAt(['t', 'arrays-2d', 'question', 'c1'])?.found?.key).toBe('arrays-2d/c1')
  })
  it('of advice and of sessions lead to the exercise they name', () => {
    for (const id of Object.keys(profiles) as ProfileId[]) {
      const l = learn({ attempts: profiles[id].make().now.attempts, exams: [], settings: readSettings(), learning: { version: 2, sessions: [], skipped: {} } }, NOW)
      for (const r of l.advice) if (exercises.has(`${r.topic}/${r.item}`) && r.kind !== 'section') {
        const { found } = exerciseAt(routeOf(r.link.replace('#/review/', '#/t/')))!
        expect(found).toMatchObject({ id: r.item, topic: r.topic, kind: r.kind })
        expect([...found!.main, ...found!.also]).toContain(r.concept)
      }
      for (const s of planSession(60, l, NOW)) if (s.kind !== 'section') expect(exerciseAt(routeOf(stepLink(s)))?.found?.id).toBe(s.item)
    }
  })
})

it('code that was solved before opens as a repeat with an empty file, and nothing else does', () => {
  const p1 = exercises.get('arrays-2d/p1')!
  const works = (build: (s: Student) => Student) => readWork(build(new Student()).now.attempts, NOW)
  expect(practiceLink(p1, works((s) => s))).toBe('#/t/arrays-2d/problem/p1')
  expect(practiceLink(p1, works((s) => s.day(9).answer('arrays-2d', 'problem', 'p1', { correct: false })))).toBe('#/t/arrays-2d/problem/p1')
  expect(practiceLink(p1, works((s) => s.day(9).answer('arrays-2d', 'problem', 'p1', { old: true })))).toBe('#/review/arrays-2d/problem/p1')
  expect(practiceLink(exercises.get('arrays-2d/q1')!, works((s) => s.day(9).answer('arrays-2d', 'question', 'q1')))).toBe('#/t/arrays-2d/question/q1')
})

describe('other routes', () => {
  it('without an id are the pages they were before', () => {
    for (const t of topics) for (const view of ['question', 'lesson', 'trace', 'guide']) expect(exerciseAt(['t', t.id, view])).toBeUndefined()
    expect(exerciseAt(['t', 'collections', 'guide', 'quiz'])).toBeUndefined()
    expect(exerciseAt(['t', 'arrays-2d', 'lesson', '2'])).toBeUndefined()
    expect(exerciseAt(['skills', 'int-division'])).toBeUndefined()
    expect(exerciseAt([])).toBeUndefined()
  })
  it('with an id that does not exist say so', () => {
    for (const route of [['t', 'arrays-2d', 'question', 'zz'], ['t', 'arrays-2d', 'question', 'p1'], ['t', 'arrays-2d', 'trace', 'q1'], ['t', 'arrays-2d', 'problem', '__proto__'], ['t', 'collections', 'bug', '%'], ['t', 'arrays-2d', 'question', 'g1']]) expect(exerciseAt(route)).toEqual({ found: undefined })
  })
})
