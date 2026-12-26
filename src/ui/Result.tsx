import { createContext, useContext, useEffect, useState } from 'react'
import { compileErrors } from '../../content/compile-errors.ts'
import { differences } from '../../content/differences.ts'
import { runtimeErrors } from '../../content/runtime-errors.ts'
import type { Files, Text } from '../../content/types.ts'
import type { Broken, Outcome, TestResult } from '../java/check.ts'
import { FAILURES } from '../java/failures.ts'
import type { Diagnostic, RunResult } from '../java/runner.ts'
import { preload, useJava } from '../java/service.ts'
import { useT } from '../lib/i18n.tsx'
import { Comparison } from './Comparison.tsx'
import { Code, Output } from './Code.tsx'
import { Explain } from './Explain.tsx'
import { Icon } from './Icon.tsx'

/** In an exam, results show only what Java itself says. */
const Plain = createContext(false)
const Help = ({ text }: { text?: Text }) => (useContext(Plain) || !text ? null : <Explain text={text} />)

export type Place = { file: string; line: number }

const STEPS = [['runtime', 'Java runtime'], ['compiler', 'Java compiler'], ['ready', 'Your program']] as const

export function Loading({ doing }: { doing: string }) {
  const t = useT()
  const { stage, since } = useJava()
  const [now, setNow] = useState(Date.now())
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(timer) }, [])
  const at = STEPS.findIndex(([id]) => id === stage)
  const seconds = Math.max(0, Math.round((now - since) / 1000))
  const first = stage !== 'ready'
  return (
    <section className="loading" role="status">
      <h2>{first ? t('Starting Java') : doing}</h2>
      <ol>
        {STEPS.map(([id, label], i) => (
          <li key={id} className={i < at ? 'done' : i === at ? 'now' : ''}>{t(label)}<span>{i < at ? t('Ready') : i === at ? (id === 'ready' ? doing : t('Loading, {n} s', { n: seconds })) : ''}</span></li>
        ))}
      </ol>
      {first && <p className="fine">{t('The first run downloads about 15 MB, so it is the slowest. Later runs take a few seconds.')}</p>}
      {first && seconds > 60 && <p>{t('This is taking long. Check your connection.')} <button type="button" className="link" onClick={() => preload(true)}>{t('Start again')}</button></p>}
    </section>
  )
}

interface UnavailableProps { failure: Broken; retry: string; onRetry: () => void }

/** Java failed, not the student. So it says that nothing was counted, and offers the same action again. */
export function Unavailable({ failure, retry, onRetry }: UnavailableProps) {
  const t = useT()
  const [title, say] = FAILURES[failure.reason]
  return (
    <section className="notice failed" role="alert">
      <h2>{t(title)}</h2>
      <p>{t(say)}</p>
      <p><b>{t('Your code is saved, and this run does not count as an answer.')}</b></p>
      <button type="button" className="primary" onClick={onRetry}>{retry}</button>
      {failure.message && failure.reason !== 'offline' && <p className="fine">{t('Technical details:')} <bdi dir="ltr" lang="en">{failure.message}</bdi></p>}
    </section>
  )
}

function ErrorCard({ error, files, onOpen }: { error: Diagnostic; files: Files; onOpen: (place: Place) => void }) {
  const t = useT()
  const plain = useContext(Plain)
  const info = compileErrors[error.code.replace('compiler.err.', '')]
  const inTests = error.file === 'Tests.java'
  const source = files[error.file]?.split('\n')[error.line - 1]?.trim()
  return (
    <article className="error-card">
      <h3>{inTests ? t('The tests cannot use your code') : <bdi>{t((!plain && info?.title) || 'Compiler error')}</bdi>}</h3>
      {inTests
        ? <p>{t('Check the names, parameter types and return types against the task.')}</p>
        : <button type="button" className="where" onClick={() => onOpen(error)}><b>{t('{file}, line {line}', { file: error.file, line: error.line })}</b>{source && <code dir="ltr">{source}</code>}</button>}
      <pre className="raw" dir="ltr">{error.message}</pre>
      <Help text={info?.say} />
    </article>
  )
}

const NAME = /^(?:Exception in thread "main" )?(?:[\w$]+\.)*([\w$]+)(?::|$)/m

function Crash({ run, files, onOpen }: { run: RunResult; files: Files; onOpen: (place: Place) => void }) {
  const t = useT()
  const plain = useContext(Plain)
  if (run.end === 'timeout') {
    return (
      <article className="error-card">
        <h3>{t('The program never ended')}</h3>
        {run.file && files[run.file] && <button type="button" className="where" onClick={() => onOpen({ file: run.file!, line: run.line! })}><b>{t('It was at {file}, line {line}', { file: run.file, line: run.line! })}</b><code dir="ltr">{files[run.file].split('\n')[run.line! - 1]?.trim()}</code></button>}
        <Help text={{ en: 'Look at the loop around this line. Something in its condition must change every time, or the loop never stops.', ar: 'انظر إلى الحلقة حول هذا السطر. يجب أن يتغير شيء في شرطها كل مرة، وإلا فلن تتوقف الحلقة.' }} />
      </article>
    )
  }
  if (run.end !== 'exception') return null
  const name = NAME.exec(run.stderr)?.[1] ?? ''
  const info = plain ? undefined : runtimeErrors[name]
  const own = [...run.stderr.matchAll(/\(([\w$]+\.java):(\d+)\)/g)].map((m) => ({ file: m[1], line: +m[2] })).find((p) => files[p.file])
  return (
    <article className="error-card">
      <h3><bdi>{t(info?.title ?? 'The program crashed')}</bdi></h3>
      {own && <button type="button" className="where" onClick={() => onOpen(own)}><b>{t('{file}, line {line}', { file: own.file, line: own.line })}</b><code dir="ltr">{files[own.file].split('\n')[own.line - 1]?.trim()}</code></button>}
      <pre className="raw" dir="ltr">{run.stderr.trimEnd()}</pre>
      <Help text={info?.say} />
    </article>
  )
}

export function Differences({ files, runs }: { files: Files; runs: RunResult[] }) {
  const t = useT()
  const code = Object.values(files).join('\n')
  const notes = differences.filter((d) => runs.some((r) => d.when({ code, ...r })))
  const cut = runs.some((r) => r.cut)
  return (
    <aside className="differences">
      {(notes.length > 0 || cut) && <h3>{t('Different from NetBeans')}</h3>}
      {notes.map((d) => <Explain key={d.id} text={d.say} />)}
      {cut && <p>{t('The program printed too much, so the output was cut here.')}</p>}
      <p className="fine">{t('Compiled with javac 8 and run in this browser, not in NetBeans.')}</p>
    </aside>
  )
}

function Test({ test, files, onOpen }: { test: TestResult; files: Files; onOpen: (place: Place) => void }) {
  const t = useT()
  const crashed = test.run.end !== 'ok' && test.run.end !== 'exit'
  return (
    <li className={test.pass ? 'pass' : 'fail'}>
      <p><Icon name={test.pass ? 'check' : 'cross'} /><span><bdi lang="en">{test.name}</bdi></span><b>{test.pass ? t('Passed') : t('Failed')}</b></p>
      {!test.pass && (
        <>
          <Code code={test.code} name={t('Test code')} />
          {crashed && <Crash run={test.run} files={files} onOpen={onOpen} />}
          <Comparison expected={test.expected} given={test.run.stdout} labels={[t('Your output'), t('Expected')]} />
        </>
      )}
    </li>
  )
}

interface ResultProps { outcome: Outcome; files: Files; plain?: boolean; onOpen: (place: Place) => void; onRetry: () => void }

export const ResultView = ({ plain = false, ...props }: ResultProps) => <Plain value={plain}><Result {...props} /></Plain>

function Result({ outcome, files, onOpen, onRetry }: ResultProps) {
  const t = useT()
  if (outcome.kind === 'broken') return <Unavailable failure={outcome} retry={t('Run it again')} onRetry={onRetry} />
  if (outcome.kind === 'compile') {
    const n = outcome.errors.length
    return (
      <section>
        <h2 className="bad">{t.count(n, 'error')}</h2>
        {n > 1 && <p>{t('Fix the first one, then run again. Later errors often come from it.')}</p>}
        {outcome.errors.slice(0, 5).map((e, i) => <ErrorCard key={i} error={e} files={files} onOpen={onOpen} />)}
        {n > 5 && <p>{t('{n} more not shown.', { n: n - 5 })}</p>}
        <p className="fine">{t('These messages come from javac, the compiler in JDK 8.')}</p>
      </section>
    )
  }
  if (outcome.kind === 'main') {
    return (
      <section>
        <h2>{outcome.run.end === 'exception' ? t('The program crashed') : outcome.run.end === 'timeout' ? t('Stopped after 5 seconds') : t('Output of main')}</h2>
        <Output text={outcome.run.stdout || (outcome.run.end === 'ok' ? t('(nothing printed)') : '')} />
        <Crash run={outcome.run} files={files} onOpen={onOpen} />
        {outcome.run.end !== 'exception' && outcome.run.stderr && <Output text={outcome.run.stderr} label={t('Error output')} />}
        <Differences files={files} runs={[outcome.run]} />
      </section>
    )
  }
  const right = outcome.tests.filter((x) => x.pass).length
  return (
    <section>
      <h2 className={right === outcome.tests.length ? 'good' : 'bad'}>{right === outcome.tests.length ? t('Every test passed') : t('{at} of {total} tests passed', { at: right, total: outcome.tests.length })}</h2>
      <ul className="tests">{outcome.tests.map((x) => <Test key={x.name} test={x} files={files} onOpen={onOpen} />)}</ul>
      <Differences files={files} runs={outcome.tests.map((x) => x.run)} />
    </section>
  )
}
