import { describe, expect, it } from 'vitest'
import { concepts } from '../../content/concepts.ts'
import { topics } from '../../content/index.ts'
import { exercisesOf } from './concepts.ts'
import { readWork } from './evidence.ts'
import { MASTERED, readConcept, readMastery, SHARES } from './mastery.ts'
import { NOW, Student } from './profiles.fixture.ts'

const T = 'arrays-2d'
const read = (s: Student) => { const { attempts } = s.now; return readMastery(attempts, readWork(attempts, NOW)) }
const topic = (s: Student, id = T) => read(s).topics.get(id)!
const met = (s: Student, id = T) => Object.fromEntries(topic(s, id).conditions.map((c) => [c.id, c.met]))
const answered = (id: string, build: (s: Student) => Student) => readConcept(concepts.find((c) => c.id === id)!, readWork(build(new Student()).now.attempts, NOW))

/** The formula with a calculator. 2d-jagged has one question, one trace and one problem of its own topic. */
describe('one concept, step by step', () => {
  const c = (build: (s: Student) => Student) => answered('2d-jagged', build)
  it('starts without a number that looks like a mistake', () => expect(c((s) => s)).toMatchObject({ shown: 0, mastery: undefined, performance: undefined, confidence: 'none', standing: 'new' }))
  it('is the share of what was shown', () => {
    const all = SHARES.question + SHARES.trace + SHARES.problem
    expect(c((s) => s.day(1).answer(T, 'question', 'c2')).shown).toBeCloseTo(0.9 * SHARES.question / all)
    expect(c((s) => s.day(1).answer(T, 'question', 'c2').answer(T, 'problem', 'p1', { hints: 2 })).shown).toBeCloseTo(0.9 * (SHARES.question + SHARES.problem * 0.7) / all)
    expect(c((s) => s.day(1).answer(T, 'question', 'c2').answer(T, 'trace', 't2').answer(T, 'problem', 'p1')).shown).toBeCloseTo(0.9)
  })
  it('gets the last tenth only by remembering', () => {
    const once = (s: Student) => s.day(9).answer(T, 'question', 'c2').answer(T, 'trace', 't2').answer(T, 'problem', 'p1')
    expect(c(once).standing).toBe('provisional')
    const later = c((s) => once(s).day(2).answer(T, 'question', 'c2').answer(T, 'trace', 't2'))
    expect(later).toMatchObject({ mastery: 1, standing: 'mastered' })
  })
  it('gives only a small part for exercises that merely use the concept', () => {
    // q2 uses 2d-jagged, and its main concept is another one.
    const used = c((s) => s.day(1).answer(T, 'question', 'q2'))
    const main = c((s) => s.day(1).answer(T, 'question', 'c2'))
    expect(used.shown).toBeLessThan(main.shown / 2)
    expect(used).toMatchObject({ confidence: 'limited', works: [] })
  })
  it('keeps performance and confidence apart', () => {
    expect(c((s) => s.day(1).answer(T, 'question', 'c2'))).toMatchObject({ performance: 1, confidence: 'limited', standing: 'unclear' })
  })
})

it('gives the numbers of the examples in docs/mastery-engine.md and in the skill', () => {
  const topic = 'inheritance-1'
  const main = exercisesOf('method-overriding').main.filter((e) => e.topic === topic)
  const [question, trace, problem] = [main.find((e) => e.kind === 'question')!, main.find((e) => e.kind === 'trace')!, main.find((e) => e.kind === 'problem' && e.level === 'easy')!]
  const mastery = (s: Student) => readMastery(s.now.attempts, readWork(s.now.attempts, NOW)).concepts.get('method-overriding')!.mastery
  expect(mastery(new Student().day(1).answer(topic, 'question', question.id).answer(topic, 'trace', trace.id).answer(topic, 'problem', problem.id))).toBeCloseTo(0.475)
  expect(mastery(new Student().day(10).answer(topic, 'question', question.id, { correct: false }).day(6).answer(topic, 'question', question.id).answer(topic, 'trace', trace.id).answer(topic, 'problem', problem.id, { hints: 1 }))).toBeCloseTo(0.385)
})

describe('a topic', () => {
  const theory = (s: Student, t = T) => s.lesson(t).do(t, ['question', 'trace', 'bug'])
  it.each(topics.map((t) => [t.id]))('%s is never mastered without code', (id) => {
    const s = theory(new Student().day(9), id)
    theory(s.day(1), id)
    const state = topic(s, id)
    expect(state.standing).not.toMatch(/mastered|provisional/)
    expect(state.conditions.find((c) => c.id === 'alone')).toMatchObject({ met: false, value: 0 })
    expect(state.independent).toBeUndefined()
  })
  it('is provisional after one good day and mastered when it is still there later', () => {
    const s = theory(new Student().day(9)).do(T, ['problem'])
    expect(topic(s).standing).toBe('provisional')
    expect(topic(s).mastery).toBeGreaterThanOrEqual(MASTERED)
    theory(s.day(2))
    expect(topic(s)).toMatchObject({ standing: 'mastered', completion: 1 })
  })
  it('needs problems that were solved alone', () => {
    const s = theory(new Student().day(9)).do(T, ['problem'], { hints: 3 })
    expect(topic(s)).toMatchObject({ completion: 1, accuracy: 1, independent: 0, assisted: 0.5 })
    expect(met(s).alone).toBe(false)
  })
  it('does not call unknown help independent, and does not call it a failure either', () => {
    const s = theory(new Student().day(9)).do(T, ['problem'], { old: true })
    expect(topic(s)).toMatchObject({ independent: undefined, code: { alone: 0, unknown: 8 } })
    expect(met(s).alone).toBe(false)
  })
  it('waits for a weak prerequisite', () => {
    const good = theory(new Student().day(9)).do(T, ['problem'])
    expect(met(good).needs).toBe(true)
    good.day(8).do('cs101-review', ['question', 'trace', 'bug', 'problem'], { correct: false })
    expect(met(good).needs).toBe(false)
    expect(topic(good).conditions.find((c) => c.id === 'needs')!.concepts).toContain('array-basics')
    expect(topic(good).standing).toBe('growing')
  })
  it('is not mastered when it was forgotten', () => {
    const s = theory(new Student().day(12)).do(T, ['problem']).day(1).do(T, ['question', 'trace', 'bug'], { correct: false })
    expect(topic(s).standing).not.toMatch(/mastered|provisional/)
    expect(topic(s).kept).toMatchObject({ quality: 0 })
  })
  it('needs harder exercises than easy ones', () => {
    const s = theory(new Student().day(3)).do(T, ['problem'], (_, level) => (level === 'easy' ? {} : { correct: false }))
    expect(topic(s).standing).toBe('growing')
  })
})

describe('concepts with few exercises', () => {
  it('can be finished, but the app stays unsure', () => {
    for (const { id, topic: t } of concepts.filter((c) => exercisesOf(c.id).main.length === 1)) {
      const [only] = exercisesOf(id).main
      expect(answered(id, (s) => s.day(1).answer(t, only.kind, only.id)).confidence).toBe('limited')
    }
  })
})
