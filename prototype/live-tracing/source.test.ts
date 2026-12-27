/** The part of the prototype that needs no Java: what happens to an answer before the player may see it. The rest is in verify.ts. */
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import type { ExecutionEvent } from '../../content/visualizer/types.ts'
import { createTimeline } from '../../src/visualizer/engine.ts'
import { prepare } from '../../src/visualizer/load.ts'
import { failures, families, limits, primitive, semantics, supported, unsupported } from './fixtures.ts'
import { randomProgram } from './random.ts'
import { createLiveSource, PortError, readRun } from './source.ts'
import { DEFAULT_LIMITS, type JavaPort } from './types.ts'

const files = { 'Main.java': primitive({ first: '10', change: '20' }) }
const int = (n: number) => ({ kind: 'primitive' as const, type: 'int', text: String(n) })
const at = (line: number) => ({ file: 'Main.java', line, from: 5, to: 6 })
/** Written by hand for this test only. */
const events: ExecutionEvent[] = [
  { kind: 'program-start', at: at(2) },
  { kind: 'frame-push', at: at(2), frame: { id: 1, kind: 'method', class: 'Main', method: 'main()' } },
  { kind: 'declare', at: at(3), name: 'a', type: 'int', value: int(10) },
  { kind: 'declare', at: at(4), name: 'b', type: 'int', value: int(10), from: 'a' },
  { kind: 'assign', at: at(5), name: 'b', type: 'int', value: int(20) },
  { kind: 'output', at: at(6), text: '10\n' },
  { kind: 'output', at: at(7), text: '20\n' },
  { kind: 'method-return', at: at(8), runs: 'Main.main()' },
  { kind: 'frame-pop', at: at(8), id: 1 },
  { kind: 'program-end', at: at(8) },
]
const answer = (change: object = {}, list = events) => JSON.stringify({ run: 1, end: 'ok', limit: null, file: '', line: 0, numbers: { events: list.length, objects: 0, frames: 1, deepest: 1, size: 10 }, events: list, ...change })
const console_ = { stdout: '10\n20\n', stderr: '' }
const read = (text: string, run = 1, console = console_) => readRun(text, run, files, console, 'test')
const reason = (r: ReturnType<typeof read>) => ('trace' in r ? 'a trace' : r.diagnostics[0].kind)
const copy = () => structuredClone(events) as ExecutionEvent[]

describe('the answer of a run', () => {
  it('becomes a trace that the player can open', () => {
    const r = read(answer())
    if (!('trace' in r)) throw new Error(JSON.stringify(r.diagnostics))
    const loaded = prepare({ files, notes: [], checkpoints: [] }, r.trace)
    expect(loaded.timeline.length).toBe(10)
    expect(createTimeline(r.trace).at(4).frames[0].variables.map((v) => v.value)).toEqual([int(10), int(20)])
  })
  it('is refused when it belongs to another run', () => expect(reason(read(answer({ run: 7 })))).toBe('invalid'))
  it('is refused when it cannot be read', () => { for (const text of ['', '{', 'null', '[]', '10\n20\n']) expect(reason(read(text))).toBe('invalid') })
  it('is refused when an event is missing', () => {
    expect(reason(read(answer({ events: events.toSpliced(4, 1) })))).toBe('invalid')
    expect(reason(read(answer({}, events.toSpliced(3, 1))))).toBe('invalid')
    expect(reason(read(answer({}, events.slice(0, -1))))).toBe('invalid')
  })
  it('is refused when it disagrees with the console, which came another way', () => {
    expect(reason(read(answer(), 1, { stdout: '10\n10\n', stderr: '' }))).toBe('invalid')
  })
  it('is refused when an event names an object, a variable or a line that does not exist', () => {
    const changes: ((e: ExecutionEvent[]) => void)[] = [
      (e) => { e[4] = { ...e[4], name: 'c' } as ExecutionEvent },
      (e) => { e[3] = { ...e[3], value: { kind: 'reference', id: 'Student#1' } } as ExecutionEvent },
      (e) => { e[5] = { ...e[5], at: at(99) } as ExecutionEvent },
      (e) => { e[8] = { kind: 'frame-pop', at: at(8), id: 2 } },
    ]
    for (const change of changes) { const list = copy(); change(list); expect(reason(read(answer({}, list)))).toBe('invalid') }
  })
  it.each([['limit', 'events', 'limit'], ['timeout', null, 'limit'], ['exception', null, 'exception'], ['exit', null, 'invalid'], ['internal', 'x', 'invalid'], ['not-ready', null, 'invalid'], ['something', null, 'invalid']])('that ended with %s is never a trace, also with complete events', (end, limit, kind) => {
    const r = read(answer({ end, limit }))
    expect(reason(r)).toBe(kind)
  })
})

describe('the live source', () => {
  const ready = JSON.stringify({ state: 'ready', problems: [], compileMs: 1, weaveMs: 1, classBytes: 1, wovenBytes: 1 })
  const port = (run: (number: number) => Promise<string>): JavaPort & { call: ReturnType<typeof vi.fn> } => ({ call: vi.fn(async (_owner: string, method: string, number: number) => ({ value: method === 'prepare' ? ready : await run(number), ...console_ })) })

  it('runs one request after the other, each with a number of its own', async () => {
    const java = port(async (run) => answer({ run }))
    const source = createLiveSource(java)
    const results = await Promise.all([source.trace({ files }), source.trace({ files }), source.trace({ files })])
    expect(results.every((r) => r.ok && r.origin === 'live')).toBe(true)
    expect(java.call.mock.calls.map((c) => c[1])).toEqual(['prepare', 'run', 'prepare', 'run', 'prepare', 'run'])
    expect(java.call.mock.calls.filter((c) => c[1] === 'run').map((c) => c[2])).toEqual([1, 2, 3])
  })
  it('sends all limits in the order that Java reads', async () => {
    const java = port(async (run) => answer({ run }))
    await createLiveSource(java).trace({ files, limits: { events: 9 } })
    expect(java.call.mock.calls[1][5]).toBe(Object.values({ ...DEFAULT_LIMITS, events: 9 }).join())
  })
  it('says when Java was stopped or lost, and works again after that', async () => {
    let n = 0
    const source = createLiveSource(port(async (run) => { if (++n === 1) throw new PortError('cancelled', 'x'); if (n === 2) throw new Error('y'); return answer({ run }) }))
    const [a, b, c] = [await source.trace({ files }), await source.trace({ files }), await source.trace({ files })]
    expect([a, b].map((r) => (r.ok ? '' : r.diagnostics[0].kind))).toEqual(['cancelled', 'runtime'])
    expect(c.ok).toBe(true)
  })
  it('does not run a program that was refused', async () => {
    const refused = JSON.stringify({ state: 'unsupported', problems: [{ code: 'syntax', message: 'no', file: 'Main.java', line: 3, column: 1 }], compileMs: 1, weaveMs: 0, classBytes: 0, wovenBytes: 0 })
    const call = vi.fn(async () => ({ value: refused, stdout: '', stderr: '' }))
    const r = await createLiveSource({ call }).trace({ files })
    expect(call).toHaveBeenCalledTimes(1)
    expect(r.ok ? [] : r.diagnostics).toEqual([{ kind: 'unsupported', code: 'syntax', message: 'no', at: { file: 'Main.java', line: 3, column: 1 } }])
  })
})

describe('the prototype stays apart', () => {
  const root = path.join(import.meta.dirname, '../..')
  const sources = (folder: string) => (readdirSync(path.join(root, folder), { recursive: true }) as string[]).filter((f) => /\.(tsx?|html)$/.test(f)).map((f) => ({ name: `${folder}/${f}`, text: readFileSync(path.join(root, folder, f), 'utf8') }))

  it('is not part of the app', () => {
    for (const { name, text } of sources('src')) expect(text.includes('live-tracing'), name).toBe(false)
    for (const file of ['index.html', 'vite.config.ts', 'java-test/index.html']) expect(readFileSync(path.join(root, file), 'utf8')).not.toContain('prototype')
  })
  it('does not use the recorded traces, except to compare with them', () => {
    const users = sources('prototype').filter((f) => /visualizer\/(recorded|examples|catalog)/.test(f.text) && !/test\.ts$/.test(f.name)).map((f) => f.name.split('/').at(-1))
    expect(users.sort()).toEqual(['verify.ts'])
  })
  it('stores nothing and sends nothing', () => {
    for (const { name, text } of sources('prototype')) if (/(browser|source|types|fixtures|page|frame)\.(tsx?|html)$/.test(name)) expect(text, name).not.toMatch(/indexedDB|localStorage|sessionStorage|fetch\(|XMLHttpRequest|sendBeacon|WebSocket|openStore/)
  })
  it('has programs of its own', () => {
    const known = new Set(sources('content/visualizer/examples').map((f) => f.text.replace(/\s/g, '')))
    const all = [...supported, ...limits, ...failures, ...unsupported]
    expect(new Set(all.map((f) => f.id)).size).toBe(all.length)
    expect(new Set(all.map((f) => JSON.stringify([f.files, f.limits]))).size).toBe(all.length)
    for (const f of all) for (const code of Object.values(f.files)) for (const text of known) expect(text.includes(code.replace(/\s/g, '')), f.id).toBe(false)
    expect(families.map((f) => f.fixtures.length >= 5)).toEqual([true, true, true])
    expect(semantics.length).toBeGreaterThan(10)
  })
  it('makes the same random program from the same seed, and others from others', () => {
    expect(randomProgram(5)).toEqual(randomProgram(5))
    expect(new Set(Array.from({ length: 50 }, (_, i) => randomProgram(i).files['Main.java'])).size).toBe(50)
  })
})
