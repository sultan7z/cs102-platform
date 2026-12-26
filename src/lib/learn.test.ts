import { describe, expect, it } from 'vitest'
import { assessments, outline } from '../../content/course.ts'
import { conceptById, exercises } from './concepts.ts'
import { learn, learnOnce } from './learn.ts'
import { NOW, profiles, Student, type ProfileId } from './profiles.fixture.ts'
import { readiness } from './readiness.ts'
import { minutesFor } from './recommend.ts'
import { LENGTHS, newSession, placeOf, planSession, running, summarise } from './session.ts'
import { readSettings, type Exam, type Learning } from './store.ts'

const DAY = 86_400_000
const input = (s: Student, learning: Partial<Learning> = {}, exams: Exam[] = []) => ({ attempts: s.now.attempts, exams, settings: readSettings(), learning: { version: 2, sessions: [], skipped: {}, ...learning } })
const of = (id: ProfileId, now = NOW) => learn(input(profiles[id].make()), now)
const quiz = assessments[0]
const ready = (l: ReturnType<typeof learn>, exams: Exam[] = []) => readiness(quiz, quiz, l, exams, NOW)
const ids = Object.keys(profiles) as ProfileId[]
const why = (id: ProfileId) => of(id).advice.map((r) => r.why.id)
const topic = (id: ProfileId, t = 'arrays-2d') => of(id).mastery.topics.get(t)!

describe.each(ids)('student %s', (id) => {
  const l = of(id)
  it('has only numbers between 0 and 1', () => {
    const numbers: [string, number | undefined][] = [
      ...[...l.mastery.concepts.values()].flatMap((c): [string, number | undefined][] => [[c.concept.id, c.mastery], [c.concept.id, c.performance], [c.concept.id, c.kept.quality], ...c.kinds.flatMap((k): [string, number | undefined][] => [[k.kind, k.quality], [k.kind, k.enough]])]),
      ...[...l.mastery.topics.values()].flatMap((t): [string, number | undefined][] => [t.completion, t.accuracy, t.independent, t.assisted, t.kept.quality, t.mastery, t.performance].map((n) => [t.topic.id, n])),
      ...assessments.flatMap((a) => { const r = readiness(a, a, l, [], NOW); return [[a.id, r.estimate], ...r.parts.map((p) => [p.id, p.value])] as [string, number | undefined][] }),
    ]
    expect(numbers.filter(([, n]) => n !== undefined && !(n >= 0 && n <= 1))).toEqual([])
  })
  it('gets the same advice for the same data and time', () => {
    const again = learn(input(profiles[id].make()), NOW)
    expect(again.advice).toEqual(l.advice)
    expect(planSession(45, again, NOW)).toEqual(planSession(45, l, NOW))
  })
  it('always has something to do, and every link leads to something real', () => {
    expect(l.advice.length).toBeGreaterThan(0)
    expect(new Set(l.advice.map((r) => r.id)).size).toBe(l.advice.length)
    for (const r of l.advice) {
      expect(r.minutes).toBeGreaterThan(0)
      if (r.concept) expect(conceptById.has(r.concept)).toBe(true)
      if (['question', 'trace', 'bug', 'problem'].includes(r.kind)) expect(exercises.get(`${r.topic}/${r.item}`)?.kind).toBe(r.kind)
      else expect(r.link).toMatch(/^#\/(review\/today|exam|t\/[\w-]+\/lesson(\/\d+)?)$/)
    }
  })
  it('gets sessions that fit the time and never repeat an exercise', () => {
    for (const minutes of [5, ...LENGTHS, 180]) {
      const steps = planSession(minutes, l, NOW)
      expect(steps.length).toBeGreaterThan(0)
      expect(steps.reduce((n, s) => n + s.minutes, 0)).toBeLessThanOrEqual(minutes)
      const keys = steps.map((s) => `${s.topic}/${s.kind}/${s.item}`)
      expect(new Set(keys).size).toBe(keys.length)
      for (const s of steps) if (s.kind !== 'section') expect(minutesFor(exercises.get(`${s.topic}/${s.item}`)!)).toBe(s.minutes)
    }
  })
})

describe('what the numbers say about each student', () => {
  it('A: nothing is known, and nothing is called a failure', () => {
    expect(why('A')).toEqual(['first'])
    expect([...of('A').mastery.topics.values()].every((t) => t.standing === 'new' && t.accuracy === undefined && t.confidence === 'none')).toBe(true)
    expect(ready(of('A'))).toMatchObject({ estimate: 0, band: 'starting', confidence: 'none', weakest: undefined })
  })
  it('B: finished 62.5% without code is not mastered, and code comes next', () => {
    expect(topic('B')).toMatchObject({ completion: 0.625, accuracy: 1, independent: undefined, standing: 'growing' })
    expect(why('B')[0]).toBe('code')
    expect(of('B').advice[0].kind).toBe('problem')
    expect(ready(of('B')).limits).toContain('code')
  })
  it('C: weak code is seen although the answers are right', () => {
    expect(topic('C')).toMatchObject({ independent: 0 })
    expect(topic('C').accuracy).toBeGreaterThan(0.8)
    expect(why('C')).toContain('helped')
  })
  it('D: independent code does not hide weak concepts', () => {
    expect(topic('D')).toMatchObject({ independent: 1, standing: 'growing' })
    expect(why('D')).toContain('weak')
    expect(why('D')).not.toContain('code')
  })
  it('E: finished work with solutions is not independent', () => {
    expect(topic('E').completion).toBeGreaterThan(0.8)
    expect(topic('E')).toMatchObject({ independent: 0 })
    expect(topic('E').mastery).toBeLessThan(0.5)
    expect(of('E').queue.today.some((r) => r.reason === 'redo') || of('E').queue.waiting.some((r) => r.reason === 'redo')).toBe(true)
  })
  it('F: help in the past is no obstacle', () => expect(topic('F')).toMatchObject({ independent: 1, standing: 'mastered', confidence: 'strong' }))
  it('G: what was forgotten is not mastered, and gets repeated', () => {
    expect(topic('G', 'class-design-1').kept.quality).toBeLessThan(0.5)
    expect(topic('G', 'class-design-1').standing).toBe('growing')
    expect(why('G')).toContain('forgotten')
  })
  it('H: 150 answers to one easy question stay one answer', () => {
    const once = learn(input(new Student().day(14).answer('arrays-2d', 'question', 'q1')), NOW).mastery.topics.get('arrays-2d')!
    expect(topic('H').completion).toBe(once.completion)
    expect(topic('H').mastery).toBeLessThan(0.05)
    expect(topic('H').confidence).toBe('limited')
    expect(why('H')).toEqual(['start'])
  })
  it('I: a long break changes no result, but asks for a check', () => {
    expect(topic('I').standing).toBe('provisional')
    expect(of('I').queue.today.every((r) => r.reason === 'check')).toBe(true)
    expect(of('I').queue.today.length).toBeLessThanOrEqual(3)
    expect(ready(of('I')).parts.find((p) => p.id === 'recent')!.value).toBe(0)
  })
  it('J: a broken Java leaves no trace in any number', () => {
    const j = topic('J', 'cs101-review')
    expect(j.code).toMatchObject({ tried: 0 })
    expect(j).toMatchObject({ accuracy: 1, independent: undefined })
    expect(of('J').queue.today).toEqual([])
  })
  it('K: old progress keeps its completion, and unknown help is neither good nor bad', () => {
    const { attempts } = profiles.K.make()
    expect(attempts.length).toBe(81)
    expect(topic('K', 'cs101-review').completion).toBeGreaterThan(0.9)
    expect(topic('K', 'cs101-review').code.unknown).toBeGreaterThan(0)
    expect(of('K').advice.length).toBeGreaterThan(2)
  })
  it('L: any code that passes the tests counts the same', () => {
    const s = profiles.L.make()
    s.attempts.forEach((a, i) => { if (a.kind === 'problem') a.given = `solution ${i}` })
    expect(learn(input(s), NOW).mastery.topics.get('class-design-1')).toEqual(topic('L', 'class-design-1'))
    expect(topic('L', 'class-design-1')).toMatchObject({ standing: 'mastered', independent: 1 })
  })
  it('gives different students different first steps', () => {
    const first = (['A', 'B', 'I', 'D', 'G'] as const).map((id) => of(id).advice.map((r) => r.id).slice(0, 3).join())
    expect(new Set(first).size).toBe(first.length)
  })
})

describe('advice', () => {
  it('can be put off for one day', () => {
    const s = profiles.C.make()
    const [first, second] = learn(input(s), NOW).advice
    const today = Math.floor((NOW + 3 * 3600_000) / DAY)
    expect(learn(input(s, { skipped: { [first.id]: today } }), NOW).advice[0].id).toBe(second.id)
    expect(learn(input(s, { skipped: { [first.id]: today - 1 } }), NOW).advice[0].id).toBe(first.id)
  })
  it('does not give the exercise again that was just answered', () => {
    const s = profiles.B.make()
    const [first] = learn(input(s), NOW).advice
    s.day(0).answer(first.topic!, 'problem', first.item!)
    expect(learn(input(s), NOW).advice.map((r) => r.item && `${r.topic}/${r.item}`)).not.toContain(`${first.topic}/${first.item}`)
  })
  it('asks for a weak prerequisite before the topic that needs it', () => {
    const s = new Student().day(6).lesson('cs101-review').do('cs101-review', ['question', 'trace', 'bug', 'problem'], { correct: false }).day(5).lesson('arrays-2d').day(1).answer('arrays-2d', 'question', 'q1')
    const l = learn(input(s), NOW)
    expect(l.advice.find((r) => r.why.id === 'prerequisite')).toMatchObject({ topic: 'cs101-review', why: { for: 'arrays-2d' } })
  })
  it('ends with harder practice when everything is mastered', () => {
    const s = new Student()
    for (const d of [30, 20, 9]) { s.day(d); for (const o of outline) s.lesson(o.id).do(o.id, ['question', 'trace', 'bug', 'problem']) }
    const l = learn(input(s), Date.parse('2027-06-01T12:00:00+03:00'))
    expect(l.next).toBeUndefined()
    expect(l.advice.length).toBeGreaterThan(0)
  })
  it('is worked out once for the same state', () => {
    const state = input(profiles.C.make())
    expect(learnOnce(state, NOW)).toBe(learnOnce({ ...state }, NOW + 1000))
    expect(learnOnce(state, NOW)).not.toBe(learnOnce(state, NOW + DAY))
  })
})

describe('study sessions', () => {
  it('go from reading to code and end with a check', () => {
    const roles = planSession(30, of('A'), NOW).map((s) => s.role)
    expect(roles.slice(0, 4)).toEqual(['explain', 'predict', 'debug', 'code'])
    expect(roles.at(-1)).toBe('check')
  })
  it('leave room for something new when many reviews are due', () => {
    const steps = planSession(60, of('D'), NOW)
    const minutes = (role: string) => steps.filter((s) => s.role === role).reduce((n, s) => n + s.minutes, 0)
    expect(minutes('review')).toBeGreaterThan(0)
    expect(minutes('review')).toBeLessThanOrEqual(60 * 0.35)
  })
  it('start with a wanted concept', () => expect(planSession(15, of('I'), NOW, 'constructors').find((s) => s.role !== 'review')?.concept).toBe('constructors'))
  it('continue at the first open step', () => {
    const s = newSession(30, planSession(30, of('A'), NOW), NOW)
    s.steps[0].state = 'done'
    s.steps[1].state = 'skipped'
    expect(placeOf(s)).toBe(2)
    expect(running([s])).toBe(s)
    expect(running([{ ...s, endedAt: NOW }])).toBeUndefined()
  })
  it('count only the answers that were given in the session', () => {
    const s = new Student().day(1).answer('arrays-2d', 'question', 'q2', { correct: false })
    const session = newSession(10, [{ role: 'predict', topic: 'arrays-2d', kind: 'question', item: 'q1', concept: '2d-create', minutes: 1, state: 'done' }, { role: 'code', topic: 'arrays-2d', kind: 'problem', item: 'p1', concept: '2d-jagged', minutes: 8, state: 'done' }, { role: 'code', topic: 'arrays-2d', kind: 'problem', item: 'p2', minutes: 8, state: 'skipped' }], NOW)
    s.day(0).answer('arrays-2d', 'question', 'q1', { correct: false }).answer('arrays-2d', 'problem', 'p1', { correct: false }).answer('arrays-2d', 'problem', 'p1', { hints: 1 })
    s.attempts.slice(1).forEach((a) => { a.session = session.id })
    expect(summarise(session, s.attempts, learn(input(s), NOW))).toMatchObject({ done: 2, skipped: 1, total: 3, answered: 2, right: 1, helped: 1, alone: 0, concepts: ['2d-create', '2d-jagged'], weak: expect.arrayContaining(['2d-create']) })
  })
})

describe('readiness', () => {
  const all = (s = new Student()) => { for (const d of [12, 5]) { s.day(d); for (const t of quiz.covers) s.lesson(t).do(t, ['question', 'trace', 'bug', 'problem'], d === 5 ? { review: true } : {}) } return s }
  const exam = (share: number): Exam => ({ id: 'quiz-1-1', preset: 'quiz-1', startedAt: NOW - DAY, finishedAt: NOW - DAY + 1e6, minutes: 20, items: [{ kind: 'question', topic: 'arrays-2d', item: 'q1', points: 10, score: share * 10 }] })
  it('is high only when everything is shown', () => {
    const l = learn(input(all()), NOW)
    expect(ready(l)).toMatchObject({ band: 'ready', missing: [], limits: ['exams'] })
    expect(ready(l).estimate).toBeGreaterThan(0.9)
  })
  it('uses practice exams when there are some, and does not punish missing ones', () => {
    const l = learn(input(all()), NOW)
    expect(ready(l, [exam(0)]).estimate).toBeLessThan(ready(l).estimate)
    expect(ready(l, [exam(0)]).estimate).toBeCloseTo(ready(l).estimate * 0.9)
    expect(ready(l, [{ ...exam(0), finishedAt: undefined }]).estimate).toBe(ready(l).estimate)
  })
  it('is never called ready without own code', () => {
    const s = new Student()
    for (const d of [12, 5]) { s.day(d); for (const t of quiz.covers) s.lesson(t).do(t, ['question', 'trace', 'bug']) }
    const r = ready(learn(input(s), NOW), [exam(1)])
    expect(r.band).toBe('building')
    expect(r.limits).toContain('code')
  })
  it.each(assessments.map((a) => [a.id, a] as const))('%s can be reached with the exercises that exist', (_, a) => {
    const s = new Student()
    for (const d of [9, 4]) { s.day(d); for (const t of a.covers) s.lesson(t).do(t, ['question', 'trace', 'bug', 'problem']) }
    expect(readiness(a, a, learn(input(s), NOW), [], NOW)).toMatchObject({ band: 'ready', confidence: expect.stringMatching(/developing|strong/) })
  })
  it('does not turn solutions that were open into prepared code, also not in exams', () => {
    const s = new Student().day(3)
    for (const t of quiz.covers) s.lesson(t).do(t, ['question', 'trace', 'bug']).do(t, ['problem'], () => ({ exam: 'x', shown: s.attempts.at(-1)!.at }))
    const r = ready(learn(input(s), NOW), [exam(1)])
    expect(r.parts.find((p) => p.id === 'alone')).toMatchObject({ value: 0 })
    expect(r.parts.find((p) => p.id === 'exams')).toMatchObject({ value: 1 })
    expect(r).toMatchObject({ band: 'building', limits: expect.arrayContaining(['code']) })
  })
  it('says that code without help is not measured when old answers do not know it', () => {
    const s = new Student().day(9)
    for (const t of quiz.covers) s.do(t, ['problem'], { old: true })
    expect(ready(learn(input(s), NOW)).parts.find((p) => p.id === 'alone')!.value).toBeUndefined()
  })
  it('leaves out code when an assessment has none', () => {
    const r = readiness(quiz, { ...quiz, mix: { ...quiz.mix, problems: 0 } }, of('B'), [], NOW)
    expect(r.parts.map((p) => p.id)).not.toContain('alone')
  })
  it('survives an assessment without topics', () => expect(readiness({ id: 'x' }, { ...quiz, covers: [] }, of('A'), [], NOW)).toMatchObject({ estimate: 0, confidence: 'none' }))
})
