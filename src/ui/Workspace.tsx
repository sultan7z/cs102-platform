import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import type { Files, Problem } from '../../content/types.ts'
import { MAIN, runMain, runTests, type Outcome } from '../java/check.ts'
import { preload, useJava } from '../java/service.ts'
import { useDesk } from '../lib/media.ts'
import { Dock } from './Layout.tsx'
import { Loading, ResultView, type Place } from './Result.tsx'

const Editor = lazy(() => import('./Editor.tsx'))

const MAC = /Mac/.test(navigator.platform)
const READY_TEXT: Record<string, string> = { runtime: 'Java is loading in the background', compiler: 'Java is almost ready', offline: 'Offline: you can write code but not run it', failed: 'Java did not start' }

export function JavaStatus() {
  const { stage } = useJava()
  return READY_TEXT[stage] ? <p className="java-status">{READY_TEXT[stage]}</p> : null
}

interface Props {
  files: Files
  onFiles: (files: Files) => void
  problem?: Problem
  expected?: string[]
  suggestions: boolean
  exam?: boolean
  onBack: () => void
  backLabel?: string
  /** Every test passed, so the way forward is now the main action. */
  done?: boolean
  onOutcome?: (outcome: Outcome, files: Files, tests: boolean) => void
  /** The way forward. */
  next?: ReactNode
  header?: ReactNode
  /** Shown beside the code on a computer. On a phone the task has its own screen. */
  task?: ReactNode
}

/** A phone shows either the code or the result. A computer shows task, code and result together. */
export function Workspace({ files, onFiles, problem, expected, suggestions, exam, onBack, backLabel, done, onOutcome, next, header, task }: Props) {
  const desk = useDesk()
  const names = Object.keys(files)
  const [file, setFile] = useState(names[0])
  const [doing, setDoing] = useState<string>()
  const [outcome, setOutcome] = useState<Outcome>()
  const [runs, setRuns] = useState(0)
  const [showResult, setShowResult] = useState(false)
  const [place, setPlace] = useState<Place & { n: number }>()
  const [input, setInput] = useState(problem?.tests[0].stdin ?? '')
  useEffect(() => preload(), [])
  const running = runs > 0 && !outcome
  const hasMain = Object.values(files).some((code) => MAIN.test(code))

  const start = async (tests: boolean) => {
    setShowResult(true)
    setOutcome(undefined)
    setRuns(runs + 1)
    window.scrollTo(0, 0)
    const sent = files
    const result = tests && problem && expected ? await runTests(sent, problem, expected, setDoing) : await runMain(sent, input, setDoing)
    setDoing(undefined)
    setOutcome(result)
    onOutcome?.(result, sent, tests)
  }
  const open = (target: Place) => {
    if (!files[target.file]) return
    setFile(target.file)
    setPlace({ ...target, n: (place?.n ?? 0) + 1 })
    setShowResult(false)
  }
  const lead = done || exam
  const back = () => { setPlace(undefined); setShowResult(false) }

  // Listens before the editor does, because the editor uses the same keys for a new line.
  const shortcut = useRef(() => {})
  shortcut.current = () => { if (!running && (problem || hasMain)) void start(!!problem) }
  useEffect(() => {
    const press = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || !(e.ctrlKey || e.metaKey)) return
      e.preventDefault()
      e.stopPropagation()
      shortcut.current()
    }
    addEventListener('keydown', press, true)
    return () => removeEventListener('keydown', press, true)
  }, [])

  const result = outcome ? <ResultView outcome={outcome} plain={exam} files={files} onOpen={open} /> : <Loading doing={doing ?? 'Compiling'} />
  if (showResult && !desk) {
    return (
      <>
        {header}
        {result}
        <Dock onBack={back} backLabel="Code">
          {!(lead && next) && <button type="button" className="primary" disabled={!outcome} onClick={back}>Edit code</button>}
          {next}
        </Dock>
      </>
    )
  }

  const errors = outcome?.kind === 'compile' ? outcome.errors.filter((e) => e.file === file) : []
  const readsInput = Object.values(files).some((code) => /System\.in\b/.test(code))
  const code = (
    <>
      {names.length > 1 && (
        <div className="file-tabs" role="tablist">
          {names.map((name) => <button key={name} type="button" role="tab" aria-selected={name === file} onClick={() => { setPlace(undefined); setFile(name) }}>{name}</button>)}
        </div>
      )}
      <Suspense fallback={<p className="fine">Opening the editor</p>}>
        <Editor key={file} name={file} code={files[file]} suggestions={suggestions} errors={errors.map((e) => e.line)} focus={place?.file === file ? place : undefined} onChange={(text) => onFiles({ ...files, [file]: text })} />
      </Suspense>
      {readsInput && <label className="predict">Keyboard input for main<textarea dir="ltr" rows={3} value={input} onChange={(e) => setInput(e.target.value)} autoCapitalize="off" autoCorrect="off" spellCheck={false} /></label>}
    </>
  )
  const dock = (
    <Dock onBack={onBack} backLabel={backLabel ?? (exam ? (desk ? 'Previous question' : 'Task') : 'Back')}>
      {desk && <span className="shortcut"><kbd>{MAC ? '⌘' : 'Ctrl'}</kbd><kbd>Enter</kbd> {problem ? 'runs the tests' : 'runs main'}</span>}
      {hasMain && <button type="button" className={problem || lead ? 'secondary' : 'primary'} disabled={running} onClick={() => void start(false)}>{problem ? 'Run main' : 'Run'}</button>}
      {problem && <button type="button" className={lead ? 'secondary' : 'primary'} disabled={running} onClick={() => void start(true)}>Run tests</button>}
      {desk && next}
    </Dock>
  )
  if (desk) {
    return (
      <div className="bench">
        {header}
        <div className={`panes ${task ? 'with-task' : ''}`}>
          {task && <div className="pane task" tabIndex={0} role="region" aria-label="Task">{task}</div>}
          <div className="pane work">{code}</div>
          <div className="pane outcome" key={runs} tabIndex={0} role="region" aria-label="Result">{runs ? result : <><h2>Result</h2><p className="fine">{problem ? 'Run your code to see its output and the tests here.' : 'Run your code to see its output here.'}</p><JavaStatus /></>}</div>
        </div>
        {dock}
      </div>
    )
  }
  return (
    <>
      {header}
      <JavaStatus />
      {errors[0] && <p className="first-error"><b>Line {errors[0].line}</b> {errors[0].message.split('\n')[0]}</p>}
      {code}
      {dock}
    </>
  )
}
