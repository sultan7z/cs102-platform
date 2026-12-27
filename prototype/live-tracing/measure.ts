/** Measures the prototype in a browser. Every number is a median. It proves nothing, so it never fails. Example: RUNS=15 node prototype/live-tracing/measure.ts */
import { gzipSync } from 'node:zlib'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { createTimeline } from '../../src/visualizer/engine.ts'
import { supported, type Fixture } from './fixtures.ts'
import { openPage } from './server.ts'
import type { OriginalRun } from './source.ts'
import type { TraceResult } from './types.ts'

const runs = Number(process.env.RUNS ?? 15)
const starts = Number(process.env.STARTS ?? 3)
const median = (list: number[]) => list.toSorted((a, b) => a - b)[Math.floor(list.length / 2)]
const ms = (list: (number | undefined)[]) => { const l = list as number[]; const m = median(l); return m < 10 ? m.toFixed(1) : String(Math.round(m)) }
const range = (list: number[]) => `${ms(list)} (${ms([Math.min(...list)])} to ${ms([Math.max(...list)])})`

const web = await openPage({ real: true })
console.log(`${web.version}, ${runs} runs, ${starts} starts. All times in ms`)

// ---------- Start: with an empty cache, then again ----------
const pick = (id: string) => supported.find((f) => f.id === id)!
const cdp = await web.page.context().newCDPSession(web.page).catch(() => undefined)
const first: Record<string, number[]> = {}
const note = (name: string, value: number) => (first[name] ??= []).push(value)
for (const kind of ['cold', 'warm']) {
  for (let i = 0; i < starts; i++) {
    if (kind === 'cold') { await web.page.goto('about:blank'); await cdp?.send('Network.clearBrowserCache'); await cdp?.send('Storage.clearDataForOrigin', { origin: web.origin, storageTypes: 'indexeddb,cache_storage,service_workers' }) }
    const begin = Date.now()
    await web.open()
    note(`${kind}: Java is ready`, Date.now() - begin)
    const r = await web.trace(pick('shared'))
    note(`${kind}: first compile and add reports`, r.timing.prepareMs!)
    note(`${kind}: first run with events`, r.timing.runMs!)
    note(`${kind}: page opened until first trace`, Date.now() - begin)
  }
}
for (const [name, list] of Object.entries(first)) console.log(`${name.padEnd(46)} ${range(list)}`)

// ---------- Programs, after a few runs to get warm ----------
const busy: Fixture = { id: 'busy', title: '', files: { 'Main.java': 'public class Main {\n    public static void main(String[] args) {\n        int sum = 0;\n        for (int i = 0; i < 450; i++) {\n            sum += i;\n        }\n        System.out.println(sum);\n    }\n}\n' } }
const programs = [pick('primitive'), pick('shared'), pick('factorial'), pick('factorial-6'), busy]
const heap = async () => { await cdp?.send('HeapProfiler.collectGarbage'); const { metrics } = await cdp!.send('Performance.getMetrics') as { metrics: { name: string; value: number }[] }; return metrics.find((m) => m.name === 'JSHeapUsedSize')!.value }
for (let i = 0; i < 5; i++) for (const p of programs) { await web.original(p); await web.trace(p) }
console.log('\nprogram       | original: compile, run | with events: compile, add, run | events | size of the events | objects | calls | class bytes')
for (const p of programs) {
  const [plain, live]: [OriginalRun[], TraceResult[]] = [[], []]
  for (let i = 0; i < runs; i++) { plain.push(await web.original(p)); live.push(await web.trace(p)) }
  const n = live[0].numbers!
  console.log(`${p.id.padEnd(13)} | ${ms(plain.map((r) => r.compileMs))}, ${ms(plain.map((r) => r.runMs))} | ${ms(live.map((r) => r.timing.compileMs))}, ${ms(live.map((r) => r.timing.weaveMs))}, ${ms(live.map((r) => r.timing.runMs))} | ${n.events} | ${n.size} | ${n.objects} | ${n.deepest} | ${n.classBytes} -> ${n.wovenBytes}`)
}
if (cdp) {
  await cdp.send('Performance.enable')
  const grown = async (work: () => Promise<unknown>) => { const from = await heap(); for (let i = 0; i < 40; i++) await work(); return ((await heap() - from) / 40e6).toFixed(2) }
  console.log(`JavaScript heap that stays after each run: original ${await grown(() => web.original(pick('shared')))} MB, with events ${await grown(() => web.trace(pick('shared')))} MB`)
}

// ---------- Replay ----------
const trace = await web.trace(busy)
if (trace.ok) {
  const times = Array.from({ length: runs }, () => { const t = performance.now(); const line = createTimeline(trace.trace); for (let i = 0; i < line.length; i++) line.at(i); return performance.now() - t })
  console.log(`\nAll ${trace.trace.events.length} states of the largest trace, calculated: ${ms(times)}`)
}
await web.page.goto('about:blank')
await web.open('?id=factorial-6')
await web.page.click('text=Run with events')
await web.page.waitForSelector('text=Open in the player')
const opened: number[] = []
for (let i = 0; i < runs; i++) {
  opened.push(await web.page.evaluate(`(async () => { const t = performance.now(); location.hash = '#player'; while (!document.querySelector('.viz')) await new Promise(requestAnimationFrame); const d = performance.now() - t; location.hash = ''; while (document.querySelector('.viz')) await new Promise(requestAnimationFrame); return d })()`))
}
console.log(`Open the player with a finished trace, until it is drawn: ${ms(opened)}`)
const steps = await web.page.evaluate(`(async () => {
  location.hash = '#player'; while (!document.querySelector('.viz')) await new Promise(requestAnimationFrame)
  const list = []
  for (let i = 0; i < 40; i++) { const t = performance.now(); document.querySelector('.viz').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })); await new Promise(requestAnimationFrame); await new Promise((r) => setTimeout(r)); list.push(performance.now() - t) }
  return list
})()`) as number[]
console.log(`One step in the player, until the next picture: ${ms(steps)}`)

// ---------- Size ----------
const size = (file: string) => { const b = readFileSync(path.join(import.meta.dirname, '../..', file)); return `${file}: ${b.length} bytes, compressed ${gzipSync(b).length}` }
console.log(`\n${['prototype/live-tracing/tracer.jar', 'public/java/launcher.jar', 'public/java/javac8.jar'].map(size).join('\n')}`)
await web.close()
process.exit(0)
