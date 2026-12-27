import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { catalog, entries } from '../../content/visualizer/catalog.ts'
import type { EventKind, ExecutionEvent, JavaValue } from '../../content/visualizer/types.ts'
import { topics } from '../../content/index.ts'
import { EVENTS, valueText } from './describe.ts'
import { apply, createTimeline, sameValue, START } from './engine.ts'
import { explain } from './explain.ts'
import { prepare } from './load.ts'
import { reachable, references, slots } from './memory.ts'
import { all, files, sample } from './samples.ts'
import { checkState, comeBack } from './validate.ts'

type Sample = (typeof all)[number]
const of = <K extends EventKind>(s: Sample, kind: K) => s.trace.events.filter((e): e is Extract<ExecutionEvent, { kind: K }> => e.kind === kind)
const final = (s: Sample) => s.timeline.at(s.trace.events.length - 1)
/** The state right after the only event of a kind on a line, or the one with the number `nth`. */
const after = (s: Sample, kind: EventKind, line: number, nth = 1) => {
  const found = s.trace.events.flatMap((e, i) => (e.kind === kind && e.at.line === line ? [i] : []))
  return s.timeline.at(found[nth - 1])
}
const value = (state: ReturnType<typeof final>, name: string, frame = state.frames.length - 1) => { const v = state.frames[frame].variables.find((x) => x.name === name); return v && valueText(v.value) }
const field = (state: ReturnType<typeof final>, id: string, name: string) => valueText(state.heap.find((o) => o.id === id)!.fields!.find((f) => f.name === name)!.value)
const elements = (state: ReturnType<typeof final>, id: string) => state.heap.find((o) => o.id === id)!.elements!.map(valueText)

describe('the catalog', () => {
  it('has the examples that exist on the disk, and nothing else', () => {
    const ids = entries.map((e) => e.id).sort()
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids.length).toBeGreaterThanOrEqual(15)
    expect(files.examples.map((f) => f.replace('.ts', '')).sort()).toEqual(ids)
    expect(files.recorded.map((f) => f.replace('.json', '')).sort()).toEqual(ids)
  })
  it('leads to lessons that exist and says what is learned in both languages', () => {
    for (const e of catalog.flatMap((g) => g.examples)) {
      expect(topics.map((t) => t.id)).toContain(e.topic)
      expect(e.objective.en).toBeTruthy()
      expect(e.objective.ar).toMatch(/[\u0600-\u06ff]/)
    }
  })
  it('uses every kind of event that the engine knows', () => {
    expect([...new Set(all.flatMap((s) => s.trace.events.map((e) => e.kind)))].sort()).toEqual(Object.keys(EVENTS).sort())
  })
})

describe.each(all.map((s) => [s.id, s] as const))('%s', (_, s) => {
  const { events } = s.trace
  const states = events.map((__, i) => s.timeline.at(i))
  it('was recorded from the program that is shown', () => {
    expect(createHash('sha256').update(JSON.stringify(s.example.files)).digest('hex').slice(0, 12)).toBe(s.trace.source)
  })
  it('keeps every rule in every state', () => states.forEach((state) => expect(checkState(state)).toEqual([])))
  it('gives the same states forward, backward, directly and from zero', () => {
    const forward = states.map((x) => JSON.stringify(x))
    const again = createTimeline(s.trace)
    expect(events.map((__, i) => JSON.stringify(again.at(events.length - 1 - i))).reverse()).toEqual(forward)
    let state = START
    expect(events.map((e) => JSON.stringify((state = apply(state, e))))).toEqual(forward)
    expect(events.map((__, i) => JSON.stringify(createTimeline(s.trace).at(i)))).toEqual(forward)
  })
  it('goes back to the same values, references and output', () => {
    for (let i = 1; i < events.length; i++) {
      const before = JSON.stringify(s.timeline.at(i - 1))
      s.timeline.at(i)
      expect(JSON.stringify(s.timeline.at(i - 1))).toBe(before)
    }
  })
  it('creates objects only with an event that says so', () => {
    states.forEach((state, i) => {
      const grew = state.heap.length - (states[i - 1]?.heap.length ?? 0)
      if (!['allocate', 'allocate-array', 'collection'].includes(events[i].kind)) expect(grew).toBe(0)
    })
  })
  it('opens and closes every frame once, the newest first', () => {
    const open: number[] = []
    for (const e of events) {
      if (e.kind === 'frame-push') open.push(e.frame.id)
      if (e.kind === 'frame-pop') expect(open.pop()).toBe(e.id)
    }
    expect(open).toEqual([])
  })
  it('never leads again to an object that nothing led to', () => expect(comeBack(s.timeline)).toEqual([]))
  it('leads to every new object from its first step on', () => {
    states.forEach((state, i) => {
      const known = new Set(states[i - 1]?.heap.map((o) => o.id))
      for (const o of state.heap) if (!known.has(o.id)) expect(reachable(state)).toContain(o.id)
    })
  })
  it('only adds to the console, and ends with the output of the real run', () => {
    const texts = states.map((x) => x.console.map((c) => c.text).join(''))
    texts.forEach((text, i) => { if (i) expect(text.startsWith(texts[i - 1])).toBe(true) })
    expect(texts.at(-1)).toBe(s.trace.output)
  })
  it('explains every event in English and Arabic, with the names of the event', () => {
    events.forEach((e, i) => {
      const say = explain(e, i ? states[i - 1] : START, states[i], s.notes.get(i))
      for (const text of [say.what, say.why, say.mistake, say.deeper]) {
        if (!text) continue
        expect(text.ar).toMatch(/[\u0600-\u06ff]/)
        for (const words of [text.en, text.ar]) {
          expect(words).not.toMatch(/undefined|\[object|NaN|``/)
          expect(words.split('`').length % 2).toBe(1)
        }
      }
      expect(say.why).toBeTruthy()
      // The facts are the same in both languages.
      const facts = (words: string) => new Set(words.match(/`[^`]+`/g))
      expect(facts(say.what.ar)).toEqual(facts(say.what.en))
    })
  })
  it('asks questions whose answer comes from the trace', () => {
    expect(s.questions.size).toBe(s.example.checkpoints.length)
    expect(s.questions.size).toBeGreaterThan(0)
    for (const q of s.questions.values()) {
      expect(q.step).toBeGreaterThan(0)
      expect(q.checkpoint.options).toContain(q.answer)
    }
  })
})

/** What a teacher would check by hand. The expected values are written here and not taken from the trace. */
describe('meaning of the examples', () => {
  it('primitive-copy: b changes and a does not', () => {
    const s = sample('primitive-copy')
    expect([value(after(s, 'assign', 5), 'a'), value(after(s, 'assign', 5), 'b')]).toEqual(['10', '20'])
    expect(final(s).heap).toEqual([])
  })
  it('shared-object: two references, one object, a change through one is seen through the other', () => {
    const s = sample('shared-object')
    const both = after(s, 'declare', 12)
    expect([value(both, 's1'), value(both, 's2'), both.heap.length]).toEqual(['Student#1', 'Student#1', 1])
    expect(field(after(s, 'field-write', 13), 'Student#1', 'name')).toBe('"Omar"')
    expect(s.trace.output).toBe('Omar\ntrue\n')
  })
  it('reassign-reference: the old book is not reachable any more, but it still exists', () => {
    const s = sample('reassign-reference')
    const moved = after(s, 'assign', 14)
    expect([value(moved, 'a'), value(moved, 'b')]).toEqual(['Book#2', 'Book#2'])
    expect([moved.heap.length, reachable(moved).has('Book#1')]).toEqual([2, false])
    expect(value(after(s, 'assign', 16), 'b')).toBe('null')
  })
  it('primitive-parameter: the method changes its own copy', () => {
    const s = sample('primitive-parameter')
    const inside = after(s, 'assign', 3)
    expect([value(inside, 'x'), value(inside, 'a', 0)]).toEqual(['15', '5'])
    expect(s.trace.output.endsWith('a = 5\n')).toBe(true)
  })
  it('object-parameter: the reference is copied, the object is shared', () => {
    const s = sample('object-parameter')
    const inside = after(s, 'field-write', 11)
    expect([value(inside, 'target'), value(inside, 'mine', 0), inside.heap.length]).toEqual(['Account#1', 'Account#1', 1])
    expect(s.trace.output).toBe('150\n')
  })
  it('reassign-parameter: the variable of main keeps its object', () => {
    const s = sample('reassign-parameter')
    const inside = after(s, 'assign', 11)
    expect([value(inside, 'target'), value(inside, 'mine', 0)]).toEqual(['Account#2', 'Account#1'])
    expect(field(final(s), 'Account#1', 'balance')).toBe('100')
    expect(reachable(after(s, 'frame-pop', 13, 1)).has('Account#2')).toBe(false)
  })
  it('constructor-order: superclass first, fields before the body, one object', () => {
    const s = sample('constructor-order')
    const order = s.trace.events.flatMap((e) => (e.kind === 'constructor-enter' || e.kind === 'constructor-exit' ? [`${e.kind} ${e.runs}`] : e.kind === 'field-init' ? [`init ${e.field}`] : e.kind === 'field-write' ? [`write ${e.field}`] : e.kind === 'output' ? ['output'] : []))
    expect(order).toEqual(['constructor-enter Dog(String)', 'constructor-enter Animal(String)', 'init name', 'output', 'write name', 'constructor-exit Animal(String)', 'init legs', 'output', 'constructor-exit Dog(String)', 'output'])
    expect(final(s).heap.map((o) => o.id)).toEqual(['Dog#1'])
    expect(field(after(s, 'output', 5), 'Dog#1', 'legs')).toBe('0')
  })
  it('static-and-instance: one count for the class, one number for each ticket', () => {
    const end = final(sample('static-and-instance'))
    expect(end.classes.map((c) => [c.name, c.fields.map((f) => `${f.name}=${valueText(f.value)}`)])).toEqual([['Ticket', ['count=2']]])
    expect([field(end, 'Ticket#1', 'number'), field(end, 'Ticket#2', 'number')]).toEqual(['1', '2'])
    expect(end.heap.every((o) => o.fields!.every((f) => f.name !== 'count'))).toBe(true)
  })
  it('dynamic-dispatch: the declared type is checked, the object decides', () => {
    const calls = of(sample('dynamic-dispatch'), 'method-call')
    expect(calls.map((c) => [c.compiled, c.runs])).toEqual([['Animal.speak()', 'Dog.speak()'], ['Animal.speak()', 'Animal.speak()']])
    const pet = after(sample('dynamic-dispatch'), 'declare', 16)
    expect(pet.frames[0].variables[0].type).toBe('Animal')
    expect(pet.heap[0].type).toBe('Dog')
  })
  it('overload-and-override: the compiler takes the signature, the object takes the version', () => {
    expect(of(sample('overload-and-override'), 'method-call').map((c) => [c.compiled, c.runs])).toEqual([['Printer.show(Object)', 'LoudPrinter.show(Object)'], ['Printer.show(String)', 'Printer.show(String)']])
  })
  it('array-references: one array until b gets a new one', () => {
    const s = sample('array-references')
    expect(elements(after(s, 'element-write', 5), 'int[]#1')).toEqual(['9', '8', '2'])
    const end = after(s, 'element-write', 8)
    expect([value(end, 'a'), value(end, 'b')]).toEqual(['int[]#1', 'int[]#2'])
    expect(elements(end, 'int[]#1')).toEqual(['9', '8', '2'])
  })
  it('array-loop: three rounds, four checks, and i ends with the loop', () => {
    const s = sample('array-loop')
    expect(of(s, 'loop').map((e) => [e.round, e.result])).toEqual([[1, true], [2, true], [3, true], [4, false]])
    expect(value(after(s, 'loop', 5, 4), 'i')).toBeUndefined()
    expect(s.trace.output).toBe('11\n')
  })
  it('array-list: inserting and removing move references and create no book', () => {
    const s = sample('array-list')
    expect(elements(after(s, 'collection', 17), 'ArrayList#1')).toEqual(['Book#3', 'Book#1', 'Book#2'])
    const removed = after(s, 'collection', 18)
    expect(elements(removed, 'ArrayList#1')).toEqual(['Book#3', 'Book#2'])
    expect([removed.heap.filter((o) => o.type === 'Book').length, reachable(removed).has('Book#1')]).toEqual([3, true])
  })
  it('linked-list: the links in both directions agree after every change', () => {
    const s = sample('linked-list')
    s.trace.events.forEach((e, i) => {
      if (e.kind !== 'collection') return
      const state = s.timeline.at(i)
      const get = (id: string, name: string): JavaValue => state.heap.find((o) => o.id === id)!.fields!.find((f) => f.name === name)!.value
      const walk = (from: string, by: string) => { const names: string[] = []; for (let v = get('LinkedList#1', from); v.kind === 'reference'; v = get(v.id, by)) names.push(valueText(get(v.id, 'item'))); return names }
      expect(walk('last', 'prev').reverse()).toEqual(walk('first', 'next'))
      expect(walk('first', 'next')).toHaveLength(Number(valueText(get('LinkedList#1', 'size'))))
    })
    expect(s.trace.output).toBe('[Huda, Mona]\nHuda\n')
  })
  it('recursion: every call has its own n, and the last call returns first', () => {
    const s = sample('recursion')
    const deepest = after(s, 'branch', 3, 4)
    expect(deepest.frames.slice(1).map((f) => valueText(f.variables[0].value))).toEqual(['4', '3', '2', '1'])
    expect(of(s, 'method-return').flatMap((e) => (e.value ? [valueText(e.value)] : []))).toEqual(['1', '2', '6', '24'])
  })
  it('exception-path: frames end without a result, finally runs before catch, and the rest is skipped', () => {
    const s = sample('exception-path')
    const path = s.trace.events.flatMap((e) => (['throw', 'propagate', 'finally', 'catch'].includes(e.kind) ? [e.kind] : e.kind === 'output' ? [e.text.trim()] : []))
    expect(path).toEqual(['throw', 'propagate', 'finally', 'form closed', 'propagate', 'catch', 'too young', 'done'])
    expect(s.trace.events.filter((e, i) => e.kind === 'frame-pop' && s.timeline.at(i - 1).frames.at(-1)!.returns)).toEqual([])
  })
  it('has the right answer to every question', () => {
    expect(Object.fromEntries(all.map((s) => [s.id, [...s.questions.values()].map((q) => q.answer)]))).toEqual({
      'primitive-copy': ['10'],
      'shared-object': ['1', 'Omar'],
      'reassign-reference': ['Book#2', 'Java'],
      'primitive-parameter': ['a = 5'],
      'object-parameter': ['Account#1', '150'],
      'reassign-parameter': ['2', '100'],
      'constructor-order': ['Animal: none'],
      'static-and-instance': ['1 2'],
      'dynamic-dispatch': ['Dog.speak()'],
      'overload-and-override': ['LoudPrinter.show(Object)', 'String hi'],
      'array-references': ['9', 'int[]#2'],
      'array-loop': ['10'],
      'array-list': ['Math', 'Java'],
      'linked-list': ['3', '[Huda, Mona]'],
      recursion: ['n = 1', '24'],
      'exception-path': ['Main.check(int)', 'form closed'],
    })
  })
  it('never says that Java passes objects by reference', () => {
    for (const s of all) for (const [i, e] of s.trace.events.entries()) {
      const { what, why, mistake, deeper } = explain(e, i ? s.timeline.at(i - 1) : START, s.timeline.at(i), s.notes.get(i))
      for (const said of [what, why, mistake, deeper]) {
        for (const sentence of said?.en.split(/(?<=[.:]) /) ?? []) if (/by reference/.test(sentence)) expect(sentence).toMatch(/does not|has only pass by value/)
      }
    }
  })
  it('exception-path: something holds the exception from new until the block of catch is over', () => {
    const s = sample('exception-path')
    const id = 'IllegalArgumentException#1'
    const owner = (step: number) => {
      const state = s.timeline.at(step - 1)
      return [...state.flying === id ? ['in flight'] : [], ...references(state).filter((r) => r.to === id).map((r) => (r.slot.kind === 'moving' ? r.slot.name : r.key))]
    }
    // The steps count from 1, as on the page.
    const wanted: Record<number, string[]> = {
      10: ['new'], 11: ['in flight'], 12: ['in flight'], 13: ['in flight'], 14: ['in flight'], 15: ['in flight'], 16: ['in flight'], 17: ['in flight'],
      18: ['caught'], 19: ['v/1/e'], 20: [], 21: [], 24: [],
    }
    const steps = Object.keys(wanted).map(Number)
    const read = (order: number[]) => Object.fromEntries(order.map((n) => [n, owner(n)]))
    expect(read(steps)).toEqual(wanted)
    expect(read([...steps].reverse())).toEqual(wanted)
    expect(read([24, 18, 10, 19, 17, 20, 18, 12, 19, 11, 21, 13, 14, 15, 16])).toEqual(wanted)
    for (const n of steps) expect([n, reachable(s.timeline.at(n - 1)).has(id)]).toEqual([n, wanted[n].length > 0])
  })
  it('exception-path: step 20 tells the printing apart from the end of the block', () => {
    const s = sample('exception-path')
    const event = s.trace.events[19]
    expect(event).toMatchObject({ kind: 'output', text: 'too young\n', gone: ['e'] })
    const said = explain(event, s.timeline.at(18), s.timeline.at(19))
    expect(said.what.en).toBe('The program prints `too young`. The block ends right after that, so `e` leaves its scope.')
    expect(said.what.ar).toBe('يطبع البرنامج `too young`. وتنتهي الكتلة بعد ذلك مباشرة، فيخرج `e` من نطاقه (scope).')
    expect(said.why?.en).toContain('`e` disappears because its block is over, not because of the printing.')
    expect(said.why?.ar).toContain('يختفي `e` لأن كتلته انتهت، وليس بسبب الطباعة.')
  })
  it('names a variable that leaves its scope in a print step, and only there', () => {
    for (const s of all) s.trace.events.forEach((event, i) => {
      if (event.kind !== 'output') return
      const { what } = explain(event, s.timeline.at(i - 1), s.timeline.at(i))
      expect([s.id, i, /leaves? (its|their) scope/.test(what.en), /نطاق/.test(what.ar)]).toEqual([s.id, i, !!event.gone, !!event.gone])
    })
  })
  it('never says that a print statement cannot change memory: println(i++) does', () => {
    for (const s of all) s.trace.events.forEach((event, i) => {
      if (event.kind !== 'output') return
      const { why } = explain(event, s.timeline.at(i - 1), s.timeline.at(i))
      expect(why?.en).not.toMatch(/changes nothing/)
      expect(why?.ar).not.toMatch(/لا تغيّر شيئًا/)
    })
  })
  it('exception-path: catch creates no variable, no object and no frame', () => {
    const s = sample('exception-path')
    const [before, caught, bound] = [16, 17, 18].map((i) => s.timeline.at(i))
    expect(caught.frames.map((f) => f.variables)).toEqual([[]])
    expect([caught.heap, bound.heap]).toEqual([before.heap, before.heap])
    expect(value(bound, 'e')).toBe('IllegalArgumentException#1')
  })
  it('keeps the class and the label of an object for the whole run', () => {
    for (const s of all) {
      const types = new Map<string, string>()
      s.trace.events.forEach((_, i) => s.timeline.at(i).heap.forEach((o) => { expect(types.get(o.id) ?? o.type).toBe(o.type); types.set(o.id, o.type) }))
      expect([...types].every(([id, type]) => id.replace(/#\d+$/, '') === type.replace(/<.*/, ''))).toBe(true)
    }
  })
  it('copies between variables give equal values, and a copied reference leads to the same object', () => {
    for (const s of all) s.trace.events.forEach((e, i) => {
      if (!('from' in e) || !e.from || !('value' in e) || e.kind === 'bind') return
      const source = slots(s.timeline.at(i - 1)).filter((x) => x.name === e.from!.split('.').at(-1))
      expect(source.some((x) => sameValue(x.value, e.value))).toBe(true)
    })
  })
})

describe('opening an example', () => {
  it('refuses a trace that does not fit', () => {
    const { example, trace } = sample('shared-object')
    const broken = trace.events.filter((e) => e.kind !== 'allocate')
    expect(() => prepare(example, { ...trace, events: broken })).toThrow(/no object Student#1/)
    expect(() => prepare(example, { ...trace, output: 'other' })).toThrow(/do not print/)
  })
  it('names the frame that ends', () => {
    const s = sample('recursion')
    const i = s.trace.events.findIndex((e) => e.kind === 'frame-pop')
    expect(s.facts[i]).toBe('Main.factorial(int)')
  })
  it('finds references by the place that holds them', () => {
    const s = sample('shared-object')
    expect(references(after(s, 'declare', 12)).map((r) => r.key)).toEqual(['v/1/s1', 'v/1/s2'])
  })
})
