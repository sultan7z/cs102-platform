/**
 * Proves the prototype. Every supported program runs in five ways, and all of them must agree:
 *   A  the original on JDK 8, without any of our code
 *   J  the original on JDK 8 under the debugger interface, which gives events and, separately, the real memory after them
 *   V  the tracer on JDK 8, where the class verifier is strict
 *   B  the original in the browser, as the app runs it
 *   C  the tracer in the browser
 * D is the memory that the engine of the app builds from the events of C. It is compared with the memory in J.
 */
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { entries } from '../../content/visualizer/catalog.ts'
import type { ExecutionTrace, VisualExample } from '../../content/visualizer/types.ts'
import { createTimeline } from '../../src/visualizer/engine.ts'
import { comeBack } from '../../src/visualizer/validate.ts'
import { jdk, jdkEnv, runOnJdk8 } from '../../scripts/jdk.ts'
import { buildRecorder, canonical, compare, lineOrder, plantMistakes, record, type Recording } from '../../scripts/trace-check.ts'
import { failures, families, limits, supported, unsupported, type Fixture } from './fixtures.ts'
import { startJdk } from './jdk.ts'
import { randomProgram } from './random.ts'
import { openPage } from './server.ts'
import { createLiveSource } from './source.ts'
import { DEFAULT_LIMITS, type TraceResult } from './types.ts'

const seed = Number(process.env.SEED ?? 1)
const programs = Number(process.env.RANDOM ?? 30)
let passed = 0
const failed: string[] = []
const check = (name: string, ok: unknown, detail = '') => { if (ok) passed++; else { failed.push(name); console.log(`FAIL ${name} ${detail}`) } }
const say = (text: string) => console.log(text)
const same = (a: unknown, b: unknown) => canonical(a) === canonical(b)
const events = (r: TraceResult) => (r.ok ? r.trace.events : r.incomplete)

function freshJars() {
  const here = import.meta.dirname
  const work = mkdtempSync(path.join(tmpdir(), 'jars-'))
  execFileSync('sh', [path.join(here, 'java/build.sh'), work], { env: jdkEnv })
  for (const jar of ['tracer', 'probes']) {
    const [a, b] = [here, work].map((folder, i) => {
      const out = mkdtempSync(path.join(work, `${jar}${i}-`))
      execFileSync(`${jdk}/bin/jar`, ['xf', path.join(folder, `${jar}.jar`)], { cwd: out, env: jdkEnv })
      return readdirSync(path.join(out, 'cs102run')).sort().map((f) => f + readFileSync(path.join(out, 'cs102run', f)).toString('base64')).join()
    })
    check(`${jar}.jar was built from these sources`, a === b)
  }
  rmSync(work, { recursive: true })
}

const examples = await Promise.all(entries.map(async ({ id }) => ({ id: `example/${id}`, title: id, files: (await import(`../../content/visualizer/examples/${id}.ts`) as { example: VisualExample }).example.files })))
const random = Array.from({ length: programs }, (_, i) => randomProgram(seed * 1000 + i))

const java = startJdk()
const onJdk = createLiveSource(java, 'verification')
const recorder = buildRecorder()
const web = await openPage()
/** Everything that the app has stored in this browser. */
const stored = () => web.page.evaluate(`(async () => {
  const open = await new Promise((r) => { const q = indexedDB.open('cs102'); q.onsuccess = () => r(q.result) })
  const read = (q) => new Promise((r) => { q.onsuccess = () => r(q.result) })
  const all = {}
  for (const s of open.objectStoreNames) { const store = open.transaction(s).objectStore(s); all[s] = [await read(store.getAllKeys()), await read(store.getAll())] }
  const version = open.version
  open.close()
  return JSON.stringify([version, all, { ...localStorage }])
})()`) as Promise<string>
// A visit of the app first, with invented progress, so that there is something that could change.
await web.page.goto(web.origin)
await web.page.waitForSelector('h1')
await web.page.evaluate(`(async () => {
  const db = await new Promise((r) => { const q = indexedDB.open('cs102'); q.onsuccess = () => r(q.result) })
  const tx = db.transaction(['drafts', 'settings'], 'readwrite')
  tx.objectStore('drafts').put({ id: 'invented', code: { 'Main.java': 'x' }, updated: 1 })
  tx.objectStore('settings').put('dark', 'theme')
  await new Promise((r) => { tx.oncomplete = r })
  db.close()
})()`)
const before = await stored()
await web.open()
freshJars()
say(`${web.version}, JDK 8, random programs from seed ${seed}`)

// The examples of the visualizer that the prototype refuses are not proven here. They must be refused by name.
const shown: Fixture[] = []
for (const e of examples) {
  const { supported: yes, diagnostics } = await onJdk.check(e)
  if (yes) shown.push(e)
  else { check(`${e.id} is refused with a reason and a place`, diagnostics[0].kind === 'unsupported' && diagnostics[0].at?.line); say(`  refused ${e.id}: ${diagnostics[0].message}`) }
}
// Random programs may contain what the prototype refuses. That has to be decided before they run.
const made: Fixture[] = []
for (const p of random) {
  const { supported: yes, diagnostics } = await onJdk.check(p)
  if (yes) made.push(p)
  else check(`${p.id}: is refused for a known reason`, diagnostics[0].kind === 'unsupported' && diagnostics[0].code === 'value-in-transit', JSON.stringify(diagnostics[0]))
}
const proven = [...supported, ...shown, ...made]

const plain = runOnJdk8(proven.flatMap(({ id, files }) => [{ id, files }, { id: `${id}/lines`, files, mode: 'record' as const }]), 2)
const recordings = new Map<string, Recording | string>()
const waiting = [...proven]
const recording = Promise.all([1, 2, 3].map(async () => {
  for (let p = waiting.shift(); p; p = waiting.shift()) {
    const { id } = p
    recordings.set(id, await record(recorder, p).catch((e: { stderr?: string }) => String(e.stderr ?? e)))
  }
}))

const live = new Map<string, TraceResult>()
const originals = new Map<string, Awaited<ReturnType<typeof web.original>>>()
const strict = new Map<string, TraceResult>()
const inBrowser = async () => { for (const p of proven) { live.set(p.id, await web.trace(p)); originals.set(p.id, await web.original(p)) } }
const onStrict = async () => { for (const p of proven) strict.set(p.id, await onJdk.trace(p)) }
await Promise.all([recording, inBrowser(), onStrict()])
const alone = await plain
rmSync(recorder, { recursive: true })

const total = { events: 0, states: 0, planted: 0 }
for (const p of proven) {
  const [c, b, v, j, a] = [live.get(p.id)!, originals.get(p.id)!, strict.get(p.id)!, recordings.get(p.id)!, alone.get(p.id)!.runs[0]]
  if (typeof j === 'string') { check(`${p.id}: the debugger can record it`, false, j.slice(0, 300)); continue }
  if (!c.ok) { check(`${p.id}: has a trace in the browser`, false, JSON.stringify(c.diagnostics[0])); continue }
  if (!v.ok) { check(`${p.id}: has a trace on JDK 8`, false, JSON.stringify(v.diagnostics[0])); continue }
  check(`${p.id}: A ends normally and prints the same as B, C, V and J`, !a.failure && [b.stdout, c.console.stdout, v.console.stdout, j.output].every((o) => o === a.output))
  check(`${p.id}: nothing on the error console`, !b.stderr && !c.console.stderr && !v.console.stderr)
  check(`${p.id}: C and V give the same events`, same(c.trace.events, v.trace.events))
  const first = c.trace.events.findIndex((e, i) => !same(e, j.events[i]))
  check(`${p.id}: C gives the events of the debugger`, first < 0 && c.trace.events.length === j.events.length, `event ${first}\n  live ${JSON.stringify(c.trace.events[first])}\n  JDI  ${JSON.stringify(j.events[first])}`)
  const wrong = compare(c.trace.events, j)
  check(`${p.id}: D equals the real memory at every stop`, !wrong, wrong)
  const disorder = lineOrder(c.trace.events, alone.get(`${p.id}/lines`)!.runs[0].events)
  check(`${p.id}: the lines run in the order of a second tool`, !disorder, disorder)
  check(`${p.id}: no object comes back after it was lost`, !comeBack(createTimeline(c.trace)).length)
  const { planted, missed } = plantMistakes(c.trace, p, j)
  check(`${p.id}: every planted mistake is found`, !missed.length, missed.join())
  total.events += c.trace.events.length
  total.states += j.snapshots.length
  total.planted += planted
}
for (const e of shown) {
  const saved = JSON.parse(readFileSync(path.join(import.meta.dirname, `../../content/visualizer/recorded/${e.title}.json`), 'utf8')) as ExecutionTrace
  const c = live.get(e.id)!
  check(`${e.id}: the browser gives the recorded trace of the site`, c.ok && same(c.trace, saved))
}
say(`${proven.length} programs (${supported.length} fixtures, ${shown.length} examples of the site, ${made.length} of ${random.length} random, the others were refused): ${total.events} live events, ${total.states} real states, ${total.planted} planted mistakes`)

// ---------- A changed program is a changed trace ----------
for (const { title, fixtures } of families) {
  const all = fixtures.map((f) => canonical(events(live.get(f.id)!)))
  check(`${title}: every variant has a trace of its own`, new Set(all).size === fixtures.length)
}

// ---------- Programs without a trace ----------
const ended = await runOnJdk8(failures.filter((f) => f.kind === 'exception').map(({ id, files }) => ({ id, files })), 1)
for (const s of [...limits, ...failures, ...unsupported]) {
  const [c, v] = [await web.trace(s), await onJdk.trace(s)]
  if (c.ok || v.ok) { check(`${s.id}: must have no trace`, false); continue }
  const d = c.diagnostics[0]
  check(`${s.id}: ${s.kind} ${s.code ?? ''}`, d.kind === s.kind && (!s.code || d.code === s.code) && (!s.line || d.at?.line === s.line), JSON.stringify(d))
  if (s.code !== 'millis') check(`${s.id}: the same reason on JDK 8`, same(c.diagnostics, v.diagnostics), JSON.stringify([d, v.diagnostics[0]]))
  check(`${s.id}: the incomplete events have no end`, !events(c).some((e) => e.kind === 'program-end'))
  if (s.kind === 'unsupported' || s.kind === 'compile-error') check(`${s.id}: did not run`, !events(c).length && !c.console.stdout && !c.console.stderr)
  if (s.kind === 'exception') {
    const [a] = ended.get(s.id)!.runs
    check(`${s.id}: the output, the exception and the stack trace of JDK 8`, c.console.stdout === a.output && c.console.stderr === `Exception in thread "main" ${a.failure}\n${a.trace.trimEnd().split('\n').map((l) => `\tat ${l}\n`).join('')}`, c.console.stderr)
  }
  if (s.kind === 'compile-error') {
    const b = await web.original(s)
    check(`${s.id}: the message of the app`, b.errors[0] === `${d.at!.file}:${d.at!.line}: ${d.message}`, b.errors[0])
  }
}
const greedy = await web.trace({ ...limits[0], limits: { events: 1_000_000, millis: 1_000_000, payload: 1e9 } })
check('A request cannot raise a limit', !greedy.ok && greedy.incomplete.length === DEFAULT_LIMITS.events)

// ---------- Many runs, stopped runs, left pages ----------
const [one, two] = [supported.find((f) => f.id === 'shared')!, supported.find((f) => f.id === 'factorial')!]
const known = (f: Fixture, r: TraceResult) => r.ok && same(r.trace, (live.get(f.id) as { trace: ExecutionTrace }).trace)
const mixed = await web.page.evaluate(`Promise.all([${[one, two, limits[0], one, two].map((f) => `live.source.trace(${JSON.stringify(f)})`).join()}])`) as TraceResult[]
check('Five requests at once: each gets its own events', known(one, mixed[0]) && known(two, mixed[1]) && !mixed[2].ok && known(one, mixed[3]) && known(two, mixed[4]))
let steady = true
for (let i = 0; i < 25; i++) steady &&= known(one, await web.trace(one))
check('25 runs one after the other give the same trace, with the same labels', steady)
const cancelled = await web.page.evaluate(`(async () => { const work = live.source.trace(${JSON.stringify(two)}); await new Promise((r) => setTimeout(r, 60)); live.java.cancel(); return work })()`) as TraceResult
check('A stopped run says so', !cancelled.ok && cancelled.diagnostics[0].kind === 'cancelled' && !cancelled.incomplete.length, JSON.stringify(cancelled))
check('After a stop, a new Java gives the right trace', known(one, await web.trace(one)))
await web.page.evaluate(`void live.source.trace(${JSON.stringify(limits[0])})`)
await web.page.goto('about:blank')
await web.open()
check('After leaving the page during a run, the next visit works', known(two, await web.trace(two)))
const forged = await web.page.evaluate(`(async () => {
  const work = live.source.trace(${JSON.stringify(one)})
  for (let id = 0; id < 40; id++) postMessage({ id, value: '{"run":1,"end":"ok","events":[]}' }, location.origin)
  return work
})()`) as TraceResult
check('A message from another window is not an answer', known(one, forged))

// ---------- The page itself ----------
const words = async (id: string) => {
  await web.page.selectOption('#program', id)
  await web.page.click('text=Run both and compare')
  await web.page.waitForSelector('#same')
  return `${await web.page.textContent('#same')} ${await web.page.locator('text=Open in the player').count()}`
}
check('The page: a complete run can be opened', await words('shared') === 'Both print the same. 1')
check('The page: a stopped run is no success', await words('endless-loop') === 'The run with events did not end normally. There is nothing to compare. 0')
check('The page: a refused program did not run', await words('u-inheritance') === 'The program did not run with events. 0')
await words('shared')
await web.page.click('text=Open in the player')
await web.page.waitForSelector('.viz')
const steps = (live.get('shared') as { trace: ExecutionTrace }).trace.events.length
const seen: string[] = []
const picture = () => web.page.evaluate("document.querySelector('.viz').innerText") as Promise<string>
for (let i = 0; i < steps; i++) { seen.push(await picture()); await web.page.keyboard.press('ArrowRight') }
let back = true
for (let i = steps - 2; i >= 0; i--) { await web.page.keyboard.press('ArrowLeft'); back &&= await picture() === seen[i] }
check('The player: forward through all steps and back gives the same pictures', new Set(seen).size === steps && back)
check('The player says that this is a live trace of a prototype', (await web.page.textContent('.proof'))?.includes('Prototype: live trace'))

// ---------- Nothing else changed, and nothing left the browser ----------
const hosts = [...new Set(web.sent.map((s) => new URL(s.url)).filter((u) => /^http/.test(u.protocol) && u.origin !== web.origin).map((u) => u.host))]
check('Only the hosts that Java in the app already uses', hosts.every((h) => h === 'cjrtnc.leaningtech.com'), hosts.join())
check('Only reading requests without a body', web.sent.every((s) => ['GET', 'HEAD'].includes(s.method) && !s.body))
check('No recorded trace was asked for', !web.sent.some((s) => s.url.includes('visualizer/recorded')))
check('No part of a program is in an address', !web.sent.some((s) => /println|Student|factorial/.test(decodeURIComponent(s.url))))
check('The progress of the student is exactly as before', before.includes('invented') && await stored() === before)
check('No error on the page', !web.errors.length, web.errors.join())
say(`Requests: ${web.sent.length}, other hosts: ${hosts.join() || 'none'}`)

// ---------- What Java can do here and there ----------
if (process.env.PROBES) {
  const read = (text: string) => new Map(text.split('\u0002').filter(Boolean).map((l) => l.split('\u0001') as [string, string]))
  const there = read((await java.call('Probes', 'run')).value)
  const here = read((await web.page.evaluate("live.java.call('Probes', 'run')") as { value: string }).value)
  for (const [name, text] of there) say(`probe ${name}\n  JDK 8    ${text}\n  browser  ${here.get(name) === text ? 'the same' : here.get(name)}`)
}

java.close()
await web.close()
say(`\n${passed} checks passed, ${failed.length} failed`)
process.exit(failed.length ? 1 : 0)
