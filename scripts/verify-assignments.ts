import { createRequire } from 'node:module'
import type { AddressInfo } from 'node:net'
import { preview } from 'vite'
import { ownError } from '../java-test/judge.ts'
import type { RunResult } from '../src/java/runner.ts'
import { batches, programs, type Program } from './assignments.ts'
import { runOnJdk8, staleLauncher, type Run } from './jdk.ts'

/** Compares what assignments do. Always: plain JDK 8 with the launcher's changes on JDK 8. With --browser also the real runner in Chromium. */
const { SEED = '1', RANDOM = '100', PAGES = '3', HANG_MS = '20000', ONLY } = process.env
const inBrowser = process.argv.includes('--browser')
const stale = staleLauncher()
if (stale.length) throw new Error(`public/java/launcher.jar is not built from java/launcher: ${stale.join(', ')}. Run "npm run java"`)
const list = programs(+SEED, +RANDOM).filter((p) => !ONLY || `${p.group}: ${p.name}`.includes(ONLY))
const parts = batches(list)
type Kind = 'no answer' | 'wrong result' | 'wrong line'
const problems: { program: Program; where: string; kind: Kind; want: string; got: string }[] = []

const text = (r: Run) => r.output + (r.failure && `Exception in thread "main" ${r.failure}\n${r.trace.replace(/^(?=.)/gm, '\tat ')}`)
const withoutLines = (s: string) => s.replace(/(\.java):\d+/g, '$1').trimEnd()
const known = new Set<string>()
function compare(program: Program, where: string, want: string, got?: string) {
  const same = want.trimEnd() === got?.trimEnd()
  if (program.known && !same) return void known.add(`${program.group}: ${program.name}`)
  if (program.known && where === 'browser') {
    got = 'A known difference is gone. Remove its mark in assignments.ts and in the roadmap'
  } else if (same) return
  const kind = got === undefined ? 'no answer' : withoutLines(want) === withoutLines(got) ? 'wrong line' : 'wrong result'
  problems.push({ program, where, kind, want, got: got ?? '' })
}

const jobs = parts.map((p, i) => ({ id: `${i}`, files: p.files, runs: p.list.map(({ main }) => ({ main })) }))
const onJdk = await runOnJdk8([...jobs, ...jobs.map((j) => ({ ...j, id: `guard ${j.id}`, mode: 'guard' as const }))])
const expected = new Map<Program, string>()
for (const [i, part] of parts.entries()) {
  const [plain, guard] = [onJdk.get(`${i}`)!, onJdk.get(`guard ${i}`)!]
  if (plain.errors.length) throw new Error(`${plain.errors[0].file}:${plain.errors[0].line} ${plain.errors[0].message}`)
  part.list.forEach((program, n) => {
    expected.set(program, text(plain.runs[n]))
    compare(program, 'launcher on JDK 8', text(plain.runs[n]), text(guard.runs[n]))
  })
}

async function browserRuns() {
  const server = await preview({ preview: { port: 0 }, logLevel: 'error' })
  const url = `http://localhost:${(server.httpServer.address() as AddressInfo).port}/java-test/`
  const browser = await createRequire(import.meta.url)('playwright').chromium.launch()
  const context = await browser.newContext()
  const waiting = [...parts].reverse()
  await Promise.all(Array.from({ length: +PAGES }, async () => {
    const page = await context.newPage()
    for (let part = waiting.pop(); part; part = waiting.pop()) {
      let fresh = false
      for (const program of part.list) {
        if (!fresh) {
          await page.goto(url)
          await page.waitForFunction('window.loadMs', undefined, { timeout: 90_000 })
          const errors = await page.evaluate(`runner.compile(${JSON.stringify(part.files)}).then((all) => all.filter((d) => d.error).map((d) => d.message))`)
          if (errors.length) throw new Error(errors[0])
          fresh = true
        }
        const run: RunResult | undefined = await page.evaluate(`Promise.race([runner.run('${program.main}'), new Promise((r) => setTimeout(r, ${HANG_MS}))]).catch(() => undefined)`)
        fresh = !!run
        compare(program, 'browser', expected.get(program)!, run && run.stdout + ownError(run.stderr, part.files))
      }
    }
  }))
  const version = browser.version()
  await browser.close()
  await server.close()
  return `Chromium ${version}`
}
const version = inBrowser ? await browserRuns() : undefined

const places = ['launcher on JDK 8', ...version ? ['browser'] : []]
const kinds: Kind[] = ['no answer', 'wrong result', 'wrong line']
console.log(`${'group'.padEnd(20)} programs  exception${places.map((p) => ` | ${p}: ${kinds.join(', ')}`).join('')}`)
for (const group of new Set(list.map((p) => p.group))) {
  const own = list.filter((p) => p.group === group)
  const count = (where: string, kind: Kind) => problems.filter((p) => p.program.group === group && p.where === where && p.kind === kind).length
  const ended = own.filter((p) => expected.get(p)!.includes('Exception in')).length
  console.log(`${group.padEnd(20)} ${String(own.length).padStart(8)}  ${String(ended).padStart(9)}${places.map((p) => ` | ${kinds.map((k) => String(count(p, k)).padStart(4)).join(' ')}`).join('')}`)
}
if (process.env.LIST) for (const { program, where, kind } of problems) console.log(`${where} | ${kind} | ${program.group}: ${program.name}`)
for (const { program, where, kind, want, got } of problems.slice(0, +(process.env.SHOW ?? 5))) console.error(`\nFAIL ${program.group}: ${program.name} (${where}, ${kind})\n--- JDK 8\n${want}\n--- here\n${got}`)
console.log(`\n${list.length} programs with assignments, seed ${SEED}, compared with JDK 8: launcher on JDK 8${version ? ` and ${version}` : ''}. ${problems.length} differences${known.size ? `, and ${known.size} known differences that are not corrected: ${[...known].join(', ')}` : ''}`)
process.exit(problems.length ? 1 : 0)
