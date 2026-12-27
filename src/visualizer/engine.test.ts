import { describe, expect, it } from 'vitest'
import type { ExecutionEvent, HeapObject } from '../../content/visualizer/types.ts'
import { apply, createTimeline, START, TraceError, type ExecutionState } from './engine.ts'
import { changes, columns, keys, reachable, references } from './memory.ts'
import { at, end, inMain, int, longTrace, none, ref } from './samples.ts'
import { checkState, comeBack, validateTrace } from './validate.ts'

const run = (events: ExecutionEvent[]) => events.reduce(apply, START)
const variable = (s: ExecutionState, name: string) => s.frames.at(-1)!.variables.find((v) => v.name === name)?.value
const point = (id: string): HeapObject => ({ id, type: 'Point', shape: 'object', fields: [{ name: 'x', type: 'int', value: int(0) }] })
const declare = (name: string, value: ReturnType<typeof int | typeof ref> | typeof none, from?: string): ExecutionEvent => ({ kind: 'declare', at, name, type: value.kind === 'primitive' ? 'int' : 'Point', value, from })
const assign = (name: string, value: ReturnType<typeof int | typeof ref> | typeof none): ExecutionEvent => ({ kind: 'assign', at, name, type: 'Point', value })
const push = (id: number, self?: string): ExecutionEvent => ({ kind: 'frame-push', at, frame: { id, kind: self ? 'constructor' : 'static', class: 'Main', method: `Main.m${id}()`, ...self && { self: ref(self) } } })
const freeze = <T>(value: T): T => { if (value && typeof value === 'object' && !Object.isFrozen(value)) { Object.freeze(value); Object.values(value).forEach(freeze) } return value }

describe('applying events', () => {
  it('copies a primitive value, so the second variable is independent', () => {
    const s = run(inMain(declare('a', int(1)), declare('b', int(1), 'a'), assign('b', int(5))))
    expect([variable(s, 'a'), variable(s, 'b')]).toEqual([int(1), int(5)])
    expect(s.heap).toEqual([])
  })
  it('copies a reference and creates no object', () => {
    const before = run(inMain({ kind: 'allocate', at, object: point('Point#1') }, declare('a', ref('Point#1'))))
    const s = [declare('b', ref('Point#1'), 'a'), { kind: 'field-write', at, id: 'Point#1', field: 'x', value: int(7) } as ExecutionEvent].reduce(apply, before)
    expect(s.heap).toHaveLength(before.heap.length)
    expect(references(s).map((r) => [r.slot.name, r.to])).toEqual([['a', 'Point#1'], ['b', 'Point#1']])
    expect(s.heap[0].fields![0].value).toEqual(int(7))
  })
  it('moves a reference without changing any object, and an object nobody refers to stays on the heap', () => {
    const before = run(inMain({ kind: 'allocate', at, object: point('Point#1') }, declare('a', ref('Point#1')), { kind: 'allocate', at, object: point('Point#2') }, declare('b', ref('Point#2'))))
    const s = apply(before, assign('a', ref('Point#2')))
    expect(s.heap).toEqual(before.heap)
    expect([...reachable(before)].sort()).toEqual(['Point#1', 'Point#2'])
    expect([...reachable(s)]).toEqual(['Point#2'])
    expect([...changes(before, s)]).toEqual([keys.variable(1, 'a')])
  })
  it('treats null as a value and not as an object', () => {
    const s = run(inMain(declare('a', none)))
    expect(variable(s, 'a')).toEqual(none)
    expect([s.heap, references(s)]).toEqual([[], []])
  })
  it('gives every call a frame, takes it away again and hands the result to the caller', () => {
    const called = run(inMain(push(2), { kind: 'bind', at, name: 'n', type: 'int', value: int(3) }))
    expect(called.frames.map((f) => f.id)).toEqual([1, 2])
    const s = ([{ kind: 'method-return', at, runs: 'Main.m2()', value: int(9) }, { kind: 'frame-pop', at, id: 2 }] as ExecutionEvent[]).reduce(apply, called)
    expect(s.frames.map((f) => f.id)).toEqual([1])
    expect(s.moving).toEqual([{ value: int(9), from: 'return', frame: 1 }])
    expect(apply(s, declare('r', int(9))).moving).toEqual([])
  })
  it('keeps static fields apart from frames and objects', () => {
    const s = run(inMain({ kind: 'class-init', at, class: { name: 'C', fields: [{ name: 'n', type: 'int', value: int(0) }] } }, { kind: 'field-write', at, class: 'C', field: 'n', value: int(1) }))
    expect(s.classes).toEqual([{ name: 'C', fields: [{ name: 'n', type: 'int', value: int(1) }] }])
    expect([s.heap, s.frames[0].variables]).toEqual([[], []])
  })
  it('changes one element of an array', () => {
    const array: HeapObject = { id: 'int[]#1', type: 'int[]', shape: 'array', elements: [int(0), int(0)] }
    const s = run(inMain({ kind: 'allocate-array', at, object: array }, { kind: 'element-write', at, id: 'int[]#1', index: 1, value: int(4) }))
    expect(s.heap[0].elements).toEqual([int(0), int(4)])
    expect(array.elements).toEqual([int(0), int(0)])
  })
  it('follows an exception until it is caught', () => {
    const error: HeapObject = { id: 'E#1', type: 'E', shape: 'object', fields: [], library: true }
    const thrown = run(inMain(push(2), { kind: 'allocate', at, object: error }, { kind: 'throw', at, id: 'E#1' }, { kind: 'propagate', at, runs: 'Main.m2()', id: 'E#1' }, { kind: 'frame-pop', at, id: 2 }))
    expect(thrown.flying).toBe('E#1')
    expect(reachable(thrown).has('E#1')).toBe(true)
    expect(apply(thrown, { kind: 'catch', at, id: 'E#1', type: 'E' }).flying).toBeUndefined()
  })
  it('removes the variables of a block that is over', () => {
    const s = run(inMain(declare('i', int(0)), { kind: 'loop', at, condition: 'i < 0', result: false, round: 1, gone: ['i'] }))
    expect(s.frames[0].variables).toEqual([])
  })
})

describe('events that cannot be true', () => {
  const cases: [string, ExecutionEvent[], RegExp][] = [
    ['a trace without a start', [push(1)], /start/],
    ['a second start', inMain({ kind: 'program-start', at }), /start/],
    ['an event after the end', [...inMain(...end), push(3)], /ended/],
    ['the end while a method runs', inMain({ kind: 'program-end', at }), /still running/],
    ['a reference to nothing', inMain(declare('a', ref('Point#9'))), /no object Point#9/],
    ['a variable that was not declared', inMain(assign('a', none)), /no variable a/],
    ['a variable that is declared twice', inMain(declare('a', none), declare('a', none)), /exists already/],
    ['an object that is created twice', inMain({ kind: 'allocate', at, object: point('Point#1') }, { kind: 'allocate', at, object: point('Point#1') }), /exists already/],
    ['a field that the class does not have', inMain({ kind: 'allocate', at, object: point('Point#1') }, { kind: 'field-write', at, id: 'Point#1', field: 'y', value: int(1) }), /no field y/],
    ['an element outside the array', inMain({ kind: 'allocate-array', at, object: { id: 'int[]#1', type: 'int[]', shape: 'array', elements: [] } }, { kind: 'element-write', at, id: 'int[]#1', index: 0, value: int(1) }), /no element 0/],
    ['a static field of an unknown class', inMain({ kind: 'field-write', at, class: 'C', field: 'n', value: int(1) }), /not prepared/],
    ['a frame that is not on top', inMain(push(2), { kind: 'frame-pop', at, id: 1 }), /not the newest/],
    ['a frame number that was used', inMain(push(1)), /not new/],
    ['a caught exception that was not thrown', inMain({ kind: 'allocate', at, object: point('E#1') }, { kind: 'catch', at, id: 'E#1', type: 'E' }), /not thrown/],
    ['a list that creates a normal object', inMain({ kind: 'allocate', at, object: { id: 'L#1', type: 'L', shape: 'list', elements: [] } }, { kind: 'collection', at, id: 'L#1', call: 'L.add(Object)', objects: [point('Point#1')] }), /never created/],
    ['a kind that does not exist', inMain({ kind: 'teleport', at } as unknown as ExecutionEvent), /not supported/],
  ]
  it.each(cases)('refuses %s', (_, events, message) => {
    expect(() => run(events)).toThrow(TraceError)
    expect(() => run(events)).toThrow(message)
  })
  const files = { 'Main.java': 'x' }
  it('lists the problems of a trace instead of playing it', () => {
    expect(validateTrace({ source: '', output: '', events: inMain(...end) }, files)).toEqual([])
    expect(validateTrace({ source: '', output: '', events: [] }, files)).toEqual(['the trace has no events'])
    expect(validateTrace({} as never, files)).toEqual(['the trace has no events'])
    expect(validateTrace({ source: '', output: '', events: inMain() }, files)).toEqual(['the program does not end'])
    expect(validateTrace({ source: '', output: 'hi', events: inMain(...end) }, files)).toEqual(['the steps do not print what the program prints'])
    expect(validateTrace({ source: '', output: '', events: [null] as never }, files)[0]).toMatch(/cannot be read/)
    expect(validateTrace({ source: '', output: '', events: inMain({ ...declare('a', none), at: { file: 'Main.java', line: 4 } }, ...end) }, files)[0]).toMatch(/Main.java:4 is not in the program/)
    expect(validateTrace({ source: '', output: '', events: inMain({ ...declare('a', none), at: { file: 'Main.java', line: 1, from: 1, to: 9 } }, ...end) }, files)[0]).toMatch(/no columns 1 to 9/)
  })
  it('plays none of the traces that break a rule between two steps', () => {
    const files = { 'Main.java': 'class Main {}' }
    const problems = (...events: ExecutionEvent[]) => validateTrace({ source: '', output: '', events: [...inMain(...events), ...end] }, files)
    const allocate = (id: string): ExecutionEvent => ({ kind: 'allocate', at, object: point(id) })
    expect(problems(allocate('Point#1'), declare('a', ref('Point#1')))).toEqual([])
    expect(problems(declare('a', ref('Point#9'))).join()).toMatch(/no object Point#9/)
    const list: HeapObject = { id: 'ArrayList#1', type: 'ArrayList', shape: 'list', elements: [ref('Book#1')] }
    expect(problems({ kind: 'allocate', at, object: list }).join()).toMatch(/Book#1, which does not exist/)
  })
  it('notices a state with a broken reference', () => {
    const s = run(inMain({ kind: 'allocate', at, object: point('Point#1') }, declare('a', ref('Point#1'))))
    expect(checkState(s)).toEqual([])
    expect(checkState({ ...s, heap: [] })).toEqual(['v/1/a refers to Point#1, which does not exist'])
    expect(checkState({ ...s, heap: [s.heap[0], s.heap[0]] })).toContain('two objects have the same label')
  })
})

describe('objects that the program can still get to', () => {
  const node = (id: string, next: ReturnType<typeof ref> | typeof none): ExecutionEvent => ({ kind: 'allocate', at, object: { id, type: 'Node', shape: 'object', fields: [{ name: 'next', type: 'Node', value: next }] } })
  const chain = inMain(node('Node#1', none), node('Node#2', ref('Node#1')), node('Node#3', ref('Node#2')), declare('first', ref('Node#3')))
  it('follows references through other objects', () => {
    expect([...reachable(run(chain))].sort()).toEqual(['Node#1', 'Node#2', 'Node#3'])
  })
  it('counts none of them after the only way in is gone, although they still refer to each other', () => {
    const s = run([...chain, assign('first', none)])
    expect([reachable(s).size, s.heap.length, references(s).length]).toEqual([0, 3, 2])
  })
})

describe('a caught exception', () => {
  const id = 'Error#1'
  const error: HeapObject = { id, type: 'Error', shape: 'object', fields: [], library: true }
  const thrown = inMain(push(2), { kind: 'allocate', at, object: error }, { kind: 'throw', at, id })
  const unwound: ExecutionEvent[] = [...thrown, { kind: 'propagate', at, id, runs: 'Main.m2()' }, { kind: 'frame-pop', at, id: 2 }]
  const caught: ExecutionEvent[] = [...unwound, { kind: 'catch', at, id, type: 'Error' }]
  const bound: ExecutionEvent[] = [...caught, { kind: 'declare', at, name: 'e', type: 'Error', value: ref(id) }]
  const waiting = [{ value: ref(id), from: 'caught', frame: 1 }]

  it('is held by the running call until the variable of catch has it', () => {
    const s = run(caught)
    expect(s.flying).toBeUndefined()
    expect(s.moving).toEqual(waiting)
    expect([...reachable(s)]).toEqual([id])
    expect(checkState(s)).toEqual([])
  })
  it('is no variable of the program before it is stored', () => {
    expect(run(caught).frames[0].variables).toEqual([])
    expect(references(run(caught)).map((r) => [r.key, r.slot.kind, r.slot.type])).toEqual([[keys.moving(1), 'moving', undefined]])
  })
  it('belongs only to the variable afterwards, and is still the same object', () => {
    const [before, after] = [run(caught), run(bound)]
    expect(after.moving).toEqual([])
    expect(references(after).map((r) => r.key)).toEqual([keys.variable(1, 'e')])
    expect(after.heap).toEqual(before.heap)
    expect(comeBack(createTimeline({ events: bound }))).toEqual([])
  })
  it('is lost when the block of catch ends, and nothing else holds it', () => {
    const s = run([...bound, { kind: 'output', at, text: 'x', gone: ['e'] }])
    expect([s.moving.length, s.flying, reachable(s).size, s.heap.length]).toEqual([0, undefined, 0, 1])
  })
  it('stays when the block stored it elsewhere', () => {
    const s = run([...inMain(declare('kept', none)), ...bound.slice(2), { kind: 'assign', at, name: 'kept', type: 'Error', value: ref(id), from: 'e', gone: ['e'] }])
    expect(references(s).map((r) => r.key)).toEqual([keys.variable(1, 'kept')])
  })
  // Java stores it with the first instruction of the handler. With an empty block, no event says so.
  it.each<[string, ExecutionEvent]>([
    ['a new object', { kind: 'allocate', at, object: point('Point#1') }],
    ['a call', { kind: 'method-call', at, runs: 'Main.m3()', compiled: 'Main.m3()' }],
    ['a new frame', push(3)],
    ['output', { kind: 'output', at, text: 'x' }],
  ])('is not held any longer than that: %s after an empty block', (_, next) => {
    const s = run([...caught, next])
    expect(s.moving.filter((m) => m.from === 'caught')).toEqual([])
    expect(reachable(s).has(id)).toBe(false)
  })
  it('can be thrown again', () => {
    const s = run([...bound, { kind: 'throw', at, id }])
    expect([s.flying, s.moving.length, reachable(s).has(id)]).toEqual([id, 0, true])
  })
  it('flies through finally, and only a catch takes it', () => {
    const s = run([...unwound, { kind: 'finally', at, id }, { kind: 'output', at, text: 'x' }])
    expect([s.flying, s.moving.length, reachable(s).has(id)]).toEqual([id, 0, true])
  })
})

describe('objects that come back', () => {
  it('are found, because a reference was forgotten', () => {
    const events = inMain({ kind: 'allocate', at, object: point('Point#1') }, declare('a', ref('Point#1')), assign('a', none), assign('a', ref('Point#1')))
    expect(comeBack(createTimeline({ events }))).toEqual(['Point#1 is lost at event 4 and back at event 5'])
  })
  it('are none, when an object is lost for good', () => {
    const events = inMain({ kind: 'allocate', at, object: point('Point#1') }, declare('a', ref('Point#1')), assign('a', none), ...end)
    expect(comeBack(createTimeline({ events }))).toEqual([])
  })
})

describe('a long trace', () => {
  const events = freeze(longTrace(2000))
  it('gives the same state for a step from every direction', () => {
    const timeline = createTimeline({ events })
    const wanted = [0, 31, 32, 33, 5000, 4999, 5001, 64, events.length - 1, 1]
    const direct = wanted.map((step) => JSON.stringify(createTimeline({ events: events.slice(0, step + 1) }).at(step)))
    expect(wanted.map((step) => JSON.stringify(timeline.at(step)))).toEqual(direct)
    expect([...wanted].reverse().map((step) => JSON.stringify(timeline.at(step)))).toEqual(direct.reverse())
  })
  it('stays inside the trace', () => {
    const timeline = createTimeline({ events })
    expect(timeline.at(-5).step).toBe(0)
    expect(timeline.at(1e9).step).toBe(events.length - 1)
    expect(timeline.at(2.9).step).toBe(2)
  })
  it('never changes a state that it already gave away', () => {
    const timeline = createTimeline({ events })
    const early = timeline.at(40)
    const copy = JSON.stringify(early)
    freeze(early)
    timeline.at(events.length - 1)
    timeline.at(41)
    expect(JSON.stringify(early)).toBe(copy)
  })
  it('shares what did not change between two states', () => {
    const timeline = createTimeline({ events })
    const a = timeline.at(5000), b = timeline.at(5001)
    expect(b.heap[0]).toBe(a.heap[0])
  })
})

describe('columns of the heap', () => {
  it('puts what an object refers to on its right and nodes of one class below each other', () => {
    const events = inMain(
      { kind: 'allocate', at, object: { id: 'Bag#1', type: 'Bag', shape: 'object', fields: [{ name: 'p', type: 'Point', value: none }] } },
      { kind: 'allocate', at, object: point('Point#1') },
      { kind: 'field-write', at, id: 'Bag#1', field: 'p', value: ref('Point#1') },
    )
    expect(Object.fromEntries(columns(events))).toEqual({ 'Bag#1': 0, 'Point#1': 1 })
    expect(new Set(columns(longTrace(5)).values())).toEqual(new Set([0]))
  })
})
