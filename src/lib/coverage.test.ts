import { describe, expect, it } from 'vitest'
import { concepts } from '../../content/concepts.ts'
import { outline } from '../../content/course.ts'
import { topics } from '../../content/index.ts'
import { contentGaps, exercises, exercisesOf } from './concepts.ts'
import { learn } from './learn.ts'
import { atLeast, type TopicState } from './mastery.ts'
import { NOW, Student } from './profiles.fixture.ts'
import { stepFor } from './recommend.ts'
import { readSettings } from './store.ts'

const see = (s: Student, now = NOW) => learn({ attempts: s.now.attempts, exams: [], settings: readSettings(), learning: { version: 2, sessions: [], skipped: {} } }, now)
const THEORY = ['question', 'trace', 'bug'] as const
const everything = (s: Student, id: string) => s.lesson(id).do(id, [...THEORY, 'problem'])
const unmet = (t: TopicState) => t.conditions.filter((c) => !c.met).map((c) => c.id)
const good = /^(provisional|mastered)$/
const order = outline.map((o) => o.id)
const earlier = (id: string) => order.slice(0, order.indexOf(id))
const uses = (id: string) => [...new Set(concepts.filter((c) => c.topic === id).flatMap((c) => c.needs).map((n) => concepts.find((c) => c.id === n)!.topic))].filter((t) => t !== id)

/** Every topic by itself. Nothing of a later topic is ever touched, unless a test says so. */
describe.each(topics.map((t) => [t.id]))('%s', (id) => {
  const topic = (s: Student) => see(s).mastery.topics.get(id)!
  const code = topics.find((t) => t.id === id)!.problems.length > 0
  it('is mastered for now after everything was right once', () => {
    expect(topic(everything(new Student().day(7), id))).toMatchObject({ completion: 1, standing: 'provisional' })
    expect(unmet(topic(everything(new Student().day(7), id)))).toEqual(['kept'])
  })
  it('is mastered when everything is still right after a pause', () => {
    const t = topic(everything(everything(new Student().day(7), id).day(1), id))
    expect(t).toMatchObject({ completion: 1, standing: 'mastered' })
    expect(t.mastery).toBeCloseTo(1)
    expect(unmet(t)).toEqual([])
    expect(atLeast(t.confidence, 'developing')).toBe(true)
  })
  it('is not mastered without code, and the next step is code', () => {
    const s = new Student()
    for (const d of [7, 1]) s.day(d).lesson(id).do(id, [...THEORY])
    const l = see(s)
    const t = l.mastery.topics.get(id)!
    expect(code).toBe(true)
    expect(t.standing).toBe('growing')
    expect(unmet(t)).toContain('alone')
    expect(stepFor(t, t.conditions.find((c) => c.id === 'alone')!, l, NOW)).toMatchObject({ kind: 'problem', topic: id })
  })
  it('waits for a weak concept that it builds on, and says which', () => {
    const [before] = uses(id)
    if (!before) return expect(earlier(id).length).toBeLessThan(order.length)
    const s = everything(everything(new Student().day(7), id).day(1), id).day(2).do(before, [...THEORY, 'problem'], { correct: false })
    const l = see(s)
    const t = l.mastery.topics.get(id)!
    expect(t.standing).toBe('growing')
    expect(unmet(t)).toEqual(['needs'])
    const needs = t.conditions.find((c) => c.id === 'needs')!
    expect(needs.concepts).toContain(stepFor(t, needs, l, NOW)?.concept)
  })
  it('is not asked to finish later topics, and finishing them never takes anything away', () => {
    const s = everything(everything(new Student().day(12), id).day(6), id)
    const alone = see(s)
    order.slice(order.indexOf(id) + 1).forEach((later) => everything(s.day(3), later))
    const all = see(s)
    expect(all.mastery.topics.get(id)!.standing).toBe('mastered')
    for (const c of concepts.filter((x) => x.topic === id)) {
      const [a, b] = [alone, all].map((l) => l.mastery.concepts.get(c.id)!)
      expect([c.id, atLeast(b.confidence, a.confidence)]).toEqual([c.id, true])
    }
  })
  it('names something to do for every open condition, whatever was done', () => {
    const students: Student[] = [
      new Student().day(5).lesson(id), new Student().day(5).lesson(id).do(id, ['question']), new Student().day(5).lesson(id).do(id, [...THEORY, 'problem'], (n) => ({ correct: n % 2 === 0 })),
      everything(new Student().day(9), id).day(8).do(id, ['problem'], { hints: 3 }), new Student().day(9).lesson(id).do(id, [...THEORY]).do(id, ['problem'], { hints: 3 }), new Student().day(0).lesson(id).do(id, [...THEORY, 'problem']),
    ]
    for (const s of students) {
      const l = see(s)
      const t = l.mastery.topics.get(id)!
      for (const c of t.conditions.filter((x) => !x.met)) {
        const step = stepFor(t, c, l, NOW)
        expect([c.id, step !== undefined]).toEqual([c.id, true])
      }
    }
  })
})

describe('one exercise is not a whole concept', () => {
  const single = concepts.filter((c) => exercisesOf(c.id).main.length === 1).map((c) => c.id)
  const state = (id: string, build: (s: Student, topic: string, kind: 'question', item: string) => Student) => { const [e] = exercisesOf(id).main; return see(build(new Student(), e.topic, e.kind as 'question', e.id)).mastery.concepts.get(id)! }
  it('there are seven concepts with one exercise and 28 with little', () => {
    expect(single).toEqual(['array-references', 'console-input', 'class-diagrams', 'initialization-order', 'is-a-has-a', 'final-methods', 'generic-inheritance'])
    expect(contentGaps()).toHaveLength(28)
  })
  it.each(single)('%s stays open, however often its exercise is right', (id) => {
    const once = state(id, (s, ...e) => s.day(6).answer(...e))
    const later = state(id, (s, ...e) => { for (const d of [40, 30, 20, 10, 1]) s.day(d).answer(...e); return s })
    for (const c of [once, later]) {
      expect(c).toMatchObject({ standing: 'limited', confidence: 'limited', mastery: undefined, gap: 'content', shown: expect.any(Number), performance: 1 })
      expect(c.wants).toEqual([])
    }
    // The credit stays, and remembering is shown for what it is.
    expect(once.shown).toBeCloseTo(0.9)
    expect(later.shown).toBeCloseTo(1)
    expect(later.kept).toMatchObject({ tried: 1, quality: 1 })
  })
  it.each(single)('%s is not called weak after one wrong answer', (id) => {
    const c = state(id, (s, ...e) => s.day(3).answer(...e, { correct: false }))
    expect(c).toMatchObject({ standing: 'unclear', mastery: undefined })
    expect(c.wrong).toHaveLength(1)
  })
  it('no concept is ever mastered with fewer than three different exercises', () => {
    for (const c of concepts) {
      const { main } = exercisesOf(c.id)
      const s = new Student()
      for (const d of [20, 10, 1]) for (const e of main.slice(0, 2)) s.day(d).answer(e.topic, e.kind, e.id)
      const now = see(s).mastery.concepts.get(c.id)!
      expect([c.id, now.standing]).not.toEqual([c.id, expect.stringMatching(good)])
      expect([c.id, now.mastery]).toEqual([c.id, undefined])
    }
  })
  it('no concept with one or two exercises is ever strong, also when everything else of the course is done', () => {
    const s = new Student()
    for (const d of [20, 10, 1]) for (const { id } of topics) everything(s.day(d), id)
    const { mastery } = see(s)
    const few = concepts.filter((c) => exercisesOf(c.id).main.length < 3).map((c) => mastery.concepts.get(c.id)!)
    expect(few).toHaveLength(16)
    expect(few.filter((c) => c.confidence === 'strong').map((c) => c.concept.id)).toEqual([])
    expect(few.filter((c) => c.standing !== 'limited').map((c) => c.concept.id)).toEqual(['parameter-passing'])
    expect([...mastery.topics.values()].map((t) => [t.standing, t.mastery > 0.995])).toEqual(topics.map(() => ['mastered', true]))
  })
  it('tells apart what the student can still do and what the app does not have', () => {
    for (const c of concepts) {
      const { main } = exercisesOf(c.id)
      const [first] = main.filter((e) => e.topic === c.topic)
      const now = see(new Student().day(5).answer(first.topic, first.kind, first.id)).mastery.concepts.get(c.id)!
      const home = main.filter((e) => e.topic === c.topic).length
      expect([c.id, now.gap]).toEqual([c.id, home > 1 ? 'activity' : main.length > 1 ? 'later' : 'content'])
    }
  })
})

describe('words and numbers agree', () => {
  const steps = (id: string): ((s: Student) => Student)[] => [
    (s) => s.day(20).lesson(id), (s) => s.day(18).do(id, ['question']), (s) => s.day(16).do(id, ['trace', 'bug']), (s) => s.day(14).do(id, ['problem'], (n) => (n % 2 ? { hints: 3 } : {})),
    (s) => s.day(8).do(id, ['problem'], { review: true }), (s) => s.day(4).do(id, [...THEORY]), (s) => s.day(1).do(id, [...THEORY], (n) => ({ correct: n % 3 > 0 })),
  ]
  it('at every stage of every topic', () => {
    for (const { id } of topics) {
      const s = new Student()
      for (const step of steps(id)) {
        const l = see(step(s))
        for (const c of l.mastery.concepts.values()) {
          const name = `${id} ${c.concept.id}`
          if (good.test(c.standing)) expect([name, c.confidence]).not.toEqual([name, 'limited'])
          if (c.confidence === 'limited' || c.confidence === 'none') expect([name, c.mastery]).toEqual([name, undefined])
          if (c.standing === 'weak') expect([name, c.works.length > 1]).toEqual([name, true])
          // Everything that still keeps a concept open is named.
          if (c.standing === 'growing') expect([name, c.wants.length > 0]).toEqual([name, true])
          if ((c.mastery ?? 0) > 0.995) expect([name, c.standing]).toEqual([name, 'mastered'])
        }
        for (const t of l.mastery.topics.values()) {
          if (t.standing === 'growing') expect([t.topic.id, unmet(t).length > 0]).toEqual([t.topic.id, true])
          if (good.test(t.standing)) expect([t.topic.id, t.confidence === 'limited']).toEqual([t.topic.id, false])
        }
      }
    }
  })
  it('nothing that is recommended belongs to an exercise that does not exist', () => { for (const { id } of topics) for (const r of see(new Student().day(5).lesson(id)).advice) if (r.item && r.kind !== 'section') expect(exercises.has(`${r.topic}/${r.item}`)).toBe(true) })
})
