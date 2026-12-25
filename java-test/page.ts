import { JavaRunner, type RunResult } from '../src/java/runner.ts'
import checksJson from './checks.json'
import { judge, type Check } from './judge.ts'

const KNOWN_GAPS = ['file-io']
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
const DEEP = `public class Deep {
    static int dive(int n, String text, int[] data) {
        int size = (text + n).length() + data[n % 3];
        return size > 0 ? dive(n + 1, text, data) : size;
    }

    public static void main(String[] args) {
        dive(0, "a", new int[] {1, 2, 3});
    }
}`
const checks = checksJson as unknown as Check[]
const sample = checks.find((c) => c.name === 'two-class')!.files
const start = performance.now()
const runner = new JavaRunner('../java/frame.html')
const report = [navigator.userAgent]
const page = Object.assign(window, { runner, loadMs: 0, jank: 0 })

let beat = start
setInterval(() => { const now = performance.now(); page.jank = Math.max(page.jank, now - beat - 20); beat = now }, 20)
const clock = setInterval(() => { $('stage').textContent = `Loading the Java compiler… ${((performance.now() - start) / 1000).toFixed(0)} s. The first visit is the slowest.` }, 1000)
const busy = (on: boolean) => { $<HTMLButtonElement>('run').disabled = $<HTMLButtonElement>('all').disabled = on }

async function execute(files: Record<string, string>, stdin = '') {
  const t0 = performance.now()
  const diagnostics = await runner.compile(files)
  const compileMs = Math.round(performance.now() - t0)
  let run: RunResult | undefined
  if (!diagnostics.some((d) => d.error)) run = await runner.run('Main', stdin)
  return { diagnostics, run, compileMs, runMs: Math.round(performance.now() - t0 - compileMs) }
}

$<HTMLTextAreaElement>('a').value = sample['BankAccount.java']
$<HTMLTextAreaElement>('b').value = sample['Main.java']
runner.ready.then(() => {
  page.loadMs = Math.round(performance.now() - start)
  report.push(`Runtime ready: ${page.loadMs} ms`)
  $('loading').hidden = true
  busy(false)
  $('info').textContent = `Java ready in ${(page.loadMs / 1000).toFixed(1)} s. The first compile is slower than the rest.`
}, (e: Error) => {
  $('stage').textContent = `Java could not start on this browser: ${e.message}`
  report.push(`Failed to start: ${e.message}`)
  $('copy').hidden = false
}).finally(() => clearInterval(clock))

$('run').onclick = async () => {
  busy(true)
  $('run').textContent = 'Compiling…'
  $('out').textContent = ''
  const r = await execute({ 'BankAccount.java': $<HTMLTextAreaElement>('a').value, 'Main.java': $<HTMLTextAreaElement>('b').value })
  $('out').textContent = r.run
    ? r.run.stdout + r.run.stderr + (r.run.end === 'timeout' ? '\n[stopped after 5 s]' : '')
    : r.diagnostics.filter((d) => d.error).map((d) => `${d.file}:${d.line}: ${d.message}`).join('\n')
  const timing = `javac ${r.compileMs} ms${r.run ? `, run ${r.runMs} ms` : ', compilation failed'}`
  $('info').textContent = timing
  report.push(`Two-class program: ${timing}`)
  $('run').textContent = 'Compile and run'
  $('copy').hidden = false
  busy(false)
}

$('all').onclick = async () => {
  busy(true)
  $('checks').replaceChildren()
  for (const [i, check] of checks.entries()) {
    $('all').textContent = `Running ${i + 1} of ${checks.length}…`
    page.jank = 0
    let pass = false
    let got = ''
    let ms = 0
    try {
      const r = await execute(check.files, check.stdin)
      ms = r.compileMs;
      ({ pass, got } = judge(check, r.diagnostics, r.run))
    } catch (e) {
      got = String(e)
    }
    const kind = pass ? 'match' : KNOWN_GAPS.includes(check.name) ? 'known' : 'differs'
    const label = { match: 'matches', known: 'differs (known)', differs: 'DIFFERS' }[kind]
    const row = document.createElement('li')
    row.append(check.name, Object.assign(document.createElement('span'), { className: kind, textContent: label }))
    $('checks').append(row)
    report.push(`${check.name}: ${label}, javac ${ms} ms, longest freeze ${Math.round(page.jank)} ms${kind === 'differs' ? `\n  got: ${got}` : ''}`)
  }
  await runner.compile({ 'Deep.java': DEEP })
  report.push(`Deepest call: ${(await runner.run('Deep', '', 1e9)).depth}`)
  $('all').textContent = 'Run all checks'
  $('copy').hidden = false
  busy(false)
}

$('copy').onclick = async () => {
  await navigator.clipboard.writeText(report.join('\n'))
  $('copy').textContent = 'Copied. Paste it to Claude.'
}
