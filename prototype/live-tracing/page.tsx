/** Development page of Phase 3.2A. No build contains it and nothing in the app links to it. It opens no database and saves nothing. */
import { useEffect, useState, useSyncExternalStore } from 'react'
import { createRoot } from 'react-dom/client'
import { LanguageProvider, type Lang } from '../../src/lib/i18n.tsx'
import '../../src/styles/index.css'
import '../../src/styles/visualizer.css'
import { Code } from '../../src/ui/Code.tsx'
import { prepare } from '../../src/visualizer/load.ts'
import { Player } from '../../src/visualizer/Player.tsx'
import { openJava } from './browser.ts'
import { failures, families, limits, semantics, unsupported, type Fixture } from './fixtures.ts'
import './page.css'
import { createLiveSource, runOriginal, type OriginalRun } from './source.ts'
import { DEFAULT_LIMITS, type TraceResult } from './types.ts'

const query = new URLSearchParams(location.search)
const lang: Lang = query.get('lang') === 'ar' ? 'ar' : 'en'
document.documentElement.lang = lang
document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
if (query.get('theme')) document.documentElement.dataset.theme = query.get('theme')!

const java = openJava(new URL('./frame.html', location.href).href)
const source = createLiveSource(java)
addEventListener('pagehide', () => java.close())
/** For the automatic checks. */
Object.assign(window, { live: { java, source, original: (f: Fixture) => runOriginal(java, f.files) } })

const groups = [...families, { title: 'Order, scope, identity and text', fixtures: semantics }, { title: 'Limits', fixtures: limits }, { title: 'Errors', fixtures: failures }, { title: 'Refused programs', fixtures: unsupported }]
const all: Fixture[] = groups.flatMap((g) => g.fixtures)
const ms = (n?: number) => (n === undefined ? '-' : `${Math.round(n)} ms`)

const Proof = () => (
  <details className="proof">
    <summary>{lang === 'ar' ? 'نموذج أولي: تتبّع مباشر' : 'Prototype: live trace'}</summary>
    <p>{lang === 'ar'
      ? 'شغّل متصفحك هذا البرنامج الآن، وسجّل البرنامج خطواته أثناء التشغيل. هذا النموذج للتطوير فقط، ولم تُقارن هذه الخطوات بتشغيل على JDK 8.'
      : 'Your browser ran this program just now, and the program reported its steps while it ran. This is a prototype for development. These steps were not compared with a run on JDK 8.'}</p>
  </details>
)

/** Two programs that were stopped did not "print the same", so only complete runs are compared. */
const verdict = (original: OriginalRun, result: TraceResult): [string, string] =>
  !result.ok ? ['bad', result.numbers ? 'The run with events did not end normally. There is nothing to compare.' : 'The program did not run with events.']
    : original.end !== 'ok' ? ['bad', 'The original did not end normally.']
      : original.stdout === result.console.stdout && original.stderr === result.console.stderr ? ['good', 'Both print the same.'] : ['bad', 'The output differs.']

const useHash = () => useSyncExternalStore((changed) => { addEventListener('hashchange', changed); return () => removeEventListener('hashchange', changed) }, () => location.hash)

function Result({ result, original }: { result?: TraceResult; original?: OriginalRun }) {
  if (!result && !original) return null
  const both = result && original && !original.errors.length
  const n = result?.numbers
  const rows: [string, string][] = [
    ['Events', n ? `${n.events} of at most ${DEFAULT_LIMITS.events}` : '-'], ['Objects', n ? `${n.objects} of at most ${DEFAULT_LIMITS.objects}` : '-'], ['Open calls', n ? `${n.deepest} of at most ${DEFAULT_LIMITS.frames}` : '-'],
    ['Size of the events', n ? `${n.size} characters` : '-'], ['Class files', n ? `${n.classBytes} bytes, with reports ${n.wovenBytes}` : '-'],
    ['Original: compile, run', `${ms(original?.compileMs)}, ${ms(original?.runMs)}`], ['With events: compile, add reports, run', `${ms(result?.timing.compileMs)}, ${ms(result?.timing.weaveMs)}, ${ms(result?.timing.runMs)}`],
  ]
  return (
    <div className="proto-grid">
      <section>
        <h2>Console</h2>
        {original && <><h3>Original</h3><pre dir="ltr" data-console="original">{original.errors.join('\n') || original.stdout + original.stderr}</pre></>}
        {result && <><h3>With events</h3><pre dir="ltr" data-console="live">{result.console.stdout + result.console.stderr}</pre></>}
        {both && <p id="same" className={verdict(original, result)[0]}>{verdict(original, result)[1]}</p>}
      </section>
      <section>
        <h2>Numbers</h2>
        <table><tbody>{rows.map(([k, v]) => <tr key={k}><th scope="row">{k}</th><td>{v}</td></tr>)}</tbody></table>
      </section>
      {result && (
        <section>
          <h2>{result.ok ? 'Events' : 'No trace'}</h2>
          {result.ok ? <p className="good">Complete and checked. Origin: {result.origin}.</p> : result.diagnostics.map((d, i) => <p key={i} className="bad" role="alert">{d.kind}{d.code && ` (${d.code})`}{d.at && `, ${d.at.file}:${d.at.line}${d.at.column ? `:${d.at.column}` : ''}`}: {d.message}</p>)}
          {!result.ok && result.incomplete.length > 0 && <p>{result.incomplete.length} events until then. They are no trace and cannot be opened.</p>}
          <details><summary>Show the events</summary><pre dir="ltr">{(result.ok ? result.trace.events : result.incomplete).slice(0, 200).map((e) => JSON.stringify(e)).join('\n')}</pre></details>
        </section>
      )}
    </div>
  )
}

function Page() {
  const [chosen, choose] = useState(() => all.find((f) => f.id === query.get('id')) ?? all[0])
  const [result, setResult] = useState<TraceResult>()
  const [original, setOriginal] = useState<OriginalRun>()
  const [busy, setBusy] = useState('Java is loading')
  const hash = useHash()
  useEffect(() => { java.ready.then(() => setBusy(''), (e: Error) => setBusy(`Java did not start: ${e.message}`)) }, [])

  const run = async (what: string, work: () => Promise<void>) => {
    setBusy(what)
    try { await work() } catch (e) { alert(String(e)) } finally { setBusy('') }
  }
  const trace = async () => setResult(await source.trace(chosen))
  const plain = async () => setOriginal(await runOriginal(java, chosen.files))
  const pick = (id: string) => { choose(all.find((f) => f.id === id)!); setResult(undefined); setOriginal(undefined) }

  if (hash === '#player' && result?.ok) return <main className="focused"><Player loaded={prepare({ files: chosen.files, notes: [], checkpoints: [] }, result.trace)} title={chosen.title} back="" proof={<Proof />} /></main>
  return (
    <main className="proto">
      <h1>Live tracing prototype</h1>
      <p className="warning">For development only. No page of the app leads here, and the published site does not contain it.</p>
      <div className="proto-row">
        <label htmlFor="program">Program</label>
        <select id="program" value={chosen.id} onChange={(e) => pick(e.target.value)} disabled={!!busy}>
          {groups.map((g) => <optgroup key={g.title} label={g.title}>{g.fixtures.map((f) => <option key={f.id} value={f.id}>{f.title}</option>)}</optgroup>)}
        </select>
        <button type="button" className="secondary" disabled={!!busy} onClick={() => run('Running the original', plain)}>Run original</button>
        <button type="button" className="primary" disabled={!!busy} onClick={() => run('Running with events', trace)}>Run with events</button>
        <button type="button" className="secondary" disabled={!!busy} onClick={() => run('Running both', async () => { await plain(); await trace() })}>Run both and compare</button>
        {busy && <button type="button" className="secondary" onClick={() => java.cancel()}>Stop</button>}
        {result?.ok && <a className="primary" href="#player">Open in the player</a>}
      </div>
      <p role="status">{busy}</p>
      <Result result={result} original={original} />
      {Object.entries(chosen.files).map(([name, code]) => <Code key={name} name={name} code={code} />)}
    </main>
  )
}

createRoot(document.getElementById('root')!).render(<LanguageProvider value={lang}><Page /></LanguageProvider>)
