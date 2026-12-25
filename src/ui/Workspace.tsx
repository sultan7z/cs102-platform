import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react'
import type { Files, Problem } from '../../content/types.ts'
import { MAIN, runMain, runTests, type Outcome } from '../java/check.ts'
import { preload, useJava } from '../java/service.ts'
import { Dock } from './Layout.tsx'
import { Loading, ResultView, type Place } from './Result.tsx'

const Editor = lazy(() => import('./Editor.tsx'))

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
  onOutcome?: (outcome: Outcome, files: Files, tests: boolean) => void
  /** Shown in the dock instead of "Edit code" after a run. */
  next?: ReactNode
  header?: ReactNode
}

export function Workspace({ files, onFiles, problem, expected, suggestions, exam, onBack, onOutcome, next, header }: Props) {
  const names = Object.keys(files)
  const [file, setFile] = useState(names[0])
  const [doing, setDoing] = useState<string>()
  const [outcome, setOutcome] = useState<Outcome>()
  const [showResult, setShowResult] = useState(false)
  const [place, setPlace] = useState<Place & { n: number }>()
  const [input, setInput] = useState(problem?.tests[0].stdin ?? '')
  useEffect(() => preload(), [])

  const start = async (tests: boolean) => {
    setShowResult(true)
    setOutcome(undefined)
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
  const back = () => { setPlace(undefined); setShowResult(false) }

  if (showResult) {
    return (
      <>
        {header}
        {outcome ? <ResultView outcome={outcome} plain={exam} files={files} onOpen={open} /> : <Loading doing={doing ?? 'Compiling'} />}
        <Dock onBack={back} backLabel="Back to the code">
          <button type="button" className={next ? 'secondary' : 'primary'} disabled={!outcome} onClick={back}>Edit code</button>
          {next}
        </Dock>
      </>
    )
  }

  const errors = outcome?.kind === 'compile' ? outcome.errors.filter((e) => e.file === file) : []
  const readsInput = Object.values(files).some((code) => /System\.in\b/.test(code))
  const hasMain = Object.values(files).some((code) => MAIN.test(code))
  return (
    <>
      {header}
      <JavaStatus />
      {errors[0] && <p className="first-error"><b>Line {errors[0].line}</b> {errors[0].message.split('\n')[0]}</p>}
      {names.length > 1 && (
        <div className="file-tabs" role="tablist">
          {names.map((name) => <button key={name} type="button" role="tab" aria-selected={name === file} onClick={() => { setPlace(undefined); setFile(name) }}>{name}</button>)}
        </div>
      )}
      <Suspense fallback={<p className="fine">Opening the editor</p>}>
        <Editor key={`${file} ${place?.n ?? 0}`} name={file} code={files[file]} suggestions={suggestions} errors={errors.map((e) => e.line)} focusLine={place?.file === file ? place.line : undefined} onChange={(code) => onFiles({ ...files, [file]: code })} />
      </Suspense>
      {readsInput && <label className="predict">Keyboard input for main<textarea dir="ltr" rows={3} value={input} onChange={(e) => setInput(e.target.value)} autoCapitalize="off" autoCorrect="off" spellCheck={false} /></label>}
      <Dock onBack={onBack} backLabel={problem || exam ? 'Back to the task' : 'Back'}>
        {hasMain && <button type="button" className={problem ? 'secondary' : 'primary'} onClick={() => void start(false)}>{problem ? 'Run main' : 'Run'}</button>}
        {problem && <button type="button" className="primary" onClick={() => void start(true)}>Run tests</button>}
      </Dock>
    </>
  )
}
