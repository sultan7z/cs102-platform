import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import type { Files, Problem } from '../../content/types.ts'
import { MAIN, runMain, runTests, type OnStage, type Outcome } from '../java/check.ts'
import { preload, useJava } from '../java/service.ts'
import { setFocus, useFocus } from '../lib/focus.ts'
import { useT } from '../lib/i18n.tsx'
import { useDesk } from '../lib/media.ts'
import { CODE_SIZE, progressId, saveSettings, useStore } from '../lib/store.ts'
import { Icon } from './Icon.tsx'
import { Dock } from './Layout.tsx'
import { DEFAULT_SIZES, Panes, type Sizes } from './Panes.tsx'
import { Loading, ResultView, type Place } from './Result.tsx'

const Editor = lazy(() => import('./Editor.tsx'))

const READY_TEXT: Record<string, string> = { runtime: 'Java is loading in the background', compiler: 'Java is almost ready', ready: 'Java is ready', offline: 'Offline: you can write code but not run it', failed: 'Java did not start' }

export function JavaStatus() {
  const t = useT()
  const { stage } = useJava()
  return READY_TEXT[stage] ? <p className={`java-status ${stage}`}>{t(READY_TEXT[stage])}</p> : null
}

function CodeSize() {
  const t = useT()
  const { settings } = useStore()
  const size = settings.codeSize ?? CODE_SIZE.default
  const change = (by: number) => saveSettings({ codeSize: size + by })
  return (
    <span className="code-size" role="group" aria-label={t('Text size of the code')}>
      <button type="button" className="tool" aria-label={t('Smaller code')} title={t('Smaller code')} disabled={size <= CODE_SIZE.min} onClick={() => change(-1)}>A−</button>
      <button type="button" className="tool" aria-label={t('Larger code')} title={t('Larger code')} disabled={size >= CODE_SIZE.max} onClick={() => change(1)}>A+</button>
    </span>
  )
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
  /** The way forward: after a run, or at any time in an exam. */
  next?: ReactNode
  header?: ReactNode
  /** Shown beside the code on a computer. On a phone the task has its own screen. */
  task?: ReactNode
}

/** A phone shows either the code or the result. A computer shows task, code and result together. */
export function Workspace({ files, onFiles, problem, expected, suggestions, exam, onBack, onOutcome, next, header, task }: Props) {
  const t = useT()
  const desk = useDesk()
  const focus = useFocus()
  const { settings } = useStore()
  const names = Object.keys(files)
  const [file, setFile] = useState(names[0])
  const [doing, setDoing] = useState<string>()
  const [outcome, setOutcome] = useState<Outcome>()
  const [runs, setRuns] = useState(0)
  const [lastTests, setLastTests] = useState(false)
  const [showResult, setShowResult] = useState(false)
  const [place, setPlace] = useState<Place & { n: number }>()
  const [input, setInput] = useState(problem?.tests[0].stdin ?? '')
  const [sizes, setSizes] = useState<Sizes>(settings.panes ?? DEFAULT_SIZES)
  useEffect(() => preload(), [])
  useEffect(() => {
    if (sizes === (settings.panes ?? DEFAULT_SIZES)) return
    const timer = setTimeout(() => saveSettings({ panes: sizes === DEFAULT_SIZES ? undefined : sizes }), 400)
    return () => clearTimeout(timer)
  }, [sizes])
  const running = runs > 0 && !outcome
  const hasMain = Object.values(files).some((code) => MAIN.test(code))

  const start = async (tests: boolean) => {
    setShowResult(true)
    setOutcome(undefined)
    setRuns(runs + 1)
    setLastTests(tests)
    window.scrollTo(0, 0)
    const sent = files
    const progress = progressId()
    const say: OnStage = (text, vars) => setDoing(t(text, vars))
    const result = tests && problem && expected ? await runTests(sent, problem, expected, say) : await runMain(sent, input, say)
    setDoing(undefined)
    setOutcome(result)
    // The student may have left this page and imported other progress, which this run does not belong to.
    if (progressId() === progress) onOutcome?.(result, sent, tests)
  }
  const shortcut = useRef<() => void>(undefined)
  shortcut.current = () => { if (!running && (problem || hasMain)) void start(!!problem) }
  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || !(e.ctrlKey || e.metaKey) || document.querySelector('dialog[open]')) return
      e.preventDefault()
      e.stopPropagation()
      shortcut.current?.()
    }
    addEventListener('keydown', keys, true)
    return () => removeEventListener('keydown', keys, true)
  }, [])

  const open = (target: Place) => {
    if (!files[target.file]) return
    setFile(target.file)
    setPlace({ ...target, n: (place?.n ?? 0) + 1 })
    setShowResult(false)
  }
  const back = () => { setPlace(undefined); setShowResult(false) }

  const result = outcome ? <ResultView outcome={outcome} plain={exam} files={files} onOpen={open} onRetry={() => void start(lastTests)} /> : <Loading doing={doing ?? t('Compiling')} />
  if (showResult && !desk) {
    return (
      <>
        {header}
        {result}
        <Dock onBack={back} backLabel={t('Back to the code')}>
          <button type="button" className={next ? 'secondary' : 'primary'} disabled={!outcome} onClick={back}>{t('Edit code')}</button>
          {next}
        </Dock>
      </>
    )
  }

  const errors = outcome?.kind === 'compile' ? outcome.errors.filter((e) => e.file === file) : []
  const readsInput = Object.values(files).some((code) => /System\.in\b/.test(code))
  const onward = desk && (outcome || exam) && next
  const code = (
    <>
      {(names.length > 1 || desk) && (
        <div className="file-bar" dir="ltr">
          <div className="file-tabs" role="tablist" aria-label={t('Files')}>
            {names.map((name) => <button key={name} type="button" role="tab" aria-selected={name === file} onClick={() => { setPlace(undefined); setFile(name) }}>{name}</button>)}
          </div>
          {desk && <CodeSize />}
          {desk && !exam && <button type="button" className="tool" aria-pressed={focus} aria-label={t('Focus mode')} title={t('Focus mode')} onClick={() => setFocus(!focus)}><Icon name="focus" /></button>}
        </div>
      )}
      <Suspense fallback={<p className="fine">{t('Opening the editor')}</p>}>
        <Editor key={file} name={file} code={files[file]} suggestions={suggestions} errors={errors.map((e) => e.line)} focus={place?.file === file ? place : undefined} onChange={(text) => onFiles({ ...files, [file]: text })} />
      </Suspense>
      {readsInput && <label className="predict">{t('Keyboard input for main')}<textarea dir="ltr" rows={3} value={input} onChange={(e) => setInput(e.target.value)} autoCapitalize="off" autoCorrect="off" spellCheck={false} /></label>}
    </>
  )
  const dock = (
    <Dock onBack={onBack} backLabel={exam && desk ? t('Previous question') : (problem || exam) && !desk ? t('Back to the task') : t('Back')}>
      {hasMain && <button type="button" className={problem || onward ? 'secondary' : 'primary'} disabled={running} onClick={() => void start(false)}>{problem ? t('Run main') : t('Run')}</button>}
      {problem && <button type="button" className={onward ? 'secondary' : 'primary'} disabled={running} onClick={() => void start(true)}>{t('Run tests')}</button>}
      {onward}
    </Dock>
  )
  if (desk) {
    const idle = <><h2>{t('Result')}</h2><p>{problem ? t('Run your code to see its output and the tests here.') : t('Run your code to see its output here.')}</p><JavaStatus /></>
    return (
      <div className="bench">
        {header}
        <Panes sizes={sizes} onSizes={(next) => setSizes(next ?? DEFAULT_SIZES)} task={task} work={code} outcome={<div key={runs}>{runs ? result : idle}</div>} />
        {dock}
      </div>
    )
  }
  return (
    <>
      {header}
      <JavaStatus />
      {errors[0] && <p className="first-error" dir="ltr"><b>{t('Line {line}', { line: errors[0].line })}</b> {errors[0].message.split('\n')[0]}</p>}
      {code}
      {dock}
    </>
  )
}
