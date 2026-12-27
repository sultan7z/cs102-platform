import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import type { ExecutionEvent } from '../../content/visualizer/types.ts'
import { useT } from '../lib/i18n.tsx'
import { useWide } from '../lib/media.ts'
import { Code } from '../ui/Code.tsx'
import { Rich } from '../ui/Explain.tsx'
import { Pointer } from '../ui/Icon.tsx'
import { Controls } from './Controls.tsx'
import { eventName } from './describe.ts'
import { START, type ExecutionState } from './engine.ts'
import { explain } from './explain.ts'
import { Inspector } from './Inspector.tsx'
import type { Loaded } from './load.ts'
import { Classes, Heap, MemoryPicture, Stack, type Selected, type View } from './Memory.tsx'
import { changes, reachable, slots } from './memory.ts'
import { createPlayback, type Playback } from './playback.ts'
import { Ask, Explanation, Switch, useSpeech, Verdict, type Guess } from './Talk.tsx'

const TABS = [['code', 'Code'], ['stack', 'Stack'], ['heap', 'Heap'], ['console', 'Console'], ['why', 'Explanation']] as const
type Tab = (typeof TABS)[number][0]

/** Arrow keys and Space belong to a control that uses them itself. */
const busy = (target: EventTarget | null, key: string) => target instanceof HTMLElement
  && !!target.closest(key === ' ' ? 'button, a, input, select, textarea, summary, [contenteditable=true]' : 'input:not([type=checkbox]), select, textarea, [contenteditable=true]')

function useKeys(playback: Playback, clear: () => void) {
  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]') || busy(e.target, e.key)) return
      if (e.key === 'ArrowRight') playback.next()
      else if (e.key === 'ArrowLeft') playback.previous()
      else if (e.key === ' ') playback.toggle()
      else if (e.key === 'Home') playback.restart()
      else if (e.key === 'Escape') return clear()
      else return
      e.preventDefault()
    }
    addEventListener('keydown', keys)
    return () => removeEventListener('keydown', keys)
  }, [playback])
}

/** The timer belongs to this page: it ends when the student leaves it or opens another program, and pauses when the tab is hidden. */
function usePlayback(loaded: Loaded, asks: React.RefObject<boolean>) {
  const [playback, setPlayback] = useState<Playback>()
  useEffect(() => {
    const none = new Set<number>()
    const all = new Set(loaded.questions.keys())
    const made = createPlayback(loaded.trace.events.length, () => (asks.current ? all : none))
    const hidden = () => { if (document.hidden) made.pause() }
    document.addEventListener('visibilitychange', hidden)
    setPlayback(made)
    return () => { document.removeEventListener('visibilitychange', hidden); made.dispose() }
  }, [loaded])
  return playback
}

function Console({ state }: { state: ExecutionState }) {
  const t = useT()
  const list = useRef<HTMLPreElement>(null)
  useEffect(() => { const el = list.current; if (el) el.scrollTop = el.scrollHeight }, [state.console.length])
  if (!state.console.length) return <p className="empty" dir="auto">{t('Nothing printed yet')}</p>
  return (
    <pre ref={list} dir="ltr" tabIndex={0} aria-label={t('Console')}>
      {state.console.map((c) => (c.step === state.step ? <mark key={c.step}>{c.text}</mark> : <span key={c.step}>{c.text}</span>))}
    </pre>
  )
}

function Steps({ events, facts, step, onJump }: { events: readonly ExecutionEvent[]; facts: string[]; step: number; onJump: (step: number) => void }) {
  const t = useT()
  const [open, setOpen] = useState(false)
  const current = useRef<HTMLLIElement>(null)
  useEffect(() => {
    const row = current.current, list = row?.parentElement
    if (row && list) list.scrollTop = row.offsetTop - list.clientHeight / 2
  }, [open, step])
  useEffect(() => { if (open) current.current?.parentElement?.scrollIntoView({ block: 'nearest' }) }, [open])
  const from = Math.max(0, step - 100)
  return (
    <details className="step-list" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>{t('All steps')}</summary>
      {open && (
        <ol>
          {events.slice(from, step + 101).map((e, i) => {
            const at = from + i
            return <li key={at} ref={at === step ? current : undefined}><button type="button" aria-current={at === step ? 'step' : undefined} onClick={() => onJump(at)}><i>{at + 1}</i><span>{t(eventName(e))}</span><code dir="ltr">{facts[at]}</code></button></li>
          })}
        </ol>
      )}
    </details>
  )
}

interface Props { loaded: Loaded; title: string; back: string; /** Says where the trace comes from. Without it, the trace is one of the recorded examples. */ proof?: React.ReactNode }

export function Player(props: Props) {
  const asks = useRef(true)
  const playback = usePlayback(props.loaded, asks)
  return playback ? <Playing {...props} playback={playback} asks={asks} /> : null
}

function Playing({ loaded, title, back, proof = <Proof />, playback, asks }: Props & { playback: Playback; asks: React.RefObject<boolean> }) {
  const t = useT()
  const wide = useWide()
  const now = useSyncExternalStore(playback.subscribe, playback.get)
  const { example, trace, timeline, notes, questions, columns, facts } = loaded
  const [lang, switchLang] = useSpeech()
  const [selected, setSelected] = useState<Selected>()
  const [guess, setGuess] = useState<Guess>()
  const [tab, setTab] = useState<Tab>('code')
  const [arrows, setArrows] = useState(true)
  const [focus, setFocus] = useState(false)
  const [predict, setPredict] = useState(true)
  useKeys(playback, () => setSelected(undefined))

  const { step } = now
  const event = trace.events[step]
  const { state, view, say } = useMemo(() => {
    const before = step ? timeline.at(step - 1) : START
    const state = timeline.at(step)
    return { state, view: { state, changed: changes(step ? before : undefined, state), alive: reachable(state) }, say: explain(event, before, state, notes.get(step)) }
  }, [loaded, step])
  const memory: View = { ...view, selected, onSelect: setSelected }
  const asking = now.asking === undefined ? undefined : questions.get(now.asking)
  const answered = guess && guess.step === step ? questions.get(step) : undefined

  const name = t(eventName(event))
  const fact = facts[step]
  const { file, line, from, to } = event.at
  const files = Object.entries(example.files)
  const frame = state.frames.at(-1)
  const jump = (to: number) => playback.jump(to)

  const ask = asking && <Ask question={asking} lang={lang} onSkip={() => { setGuess(undefined); playback.reveal() }} onAnswer={(given) => { setGuess({ step: asking.step, given }); playback.reveal() }} />
  const verdict = answered && guess && <Verdict question={answered} guess={guess} lang={lang} />
  const heading = <h2 className="event"><Pointer /><span>{name}</span>{fact && <code dir="ltr">{fact}</code>}</h2>
  const code = (
    <>
      <p className="context" dir="auto">{frame ? <>{t('Running now:')} <code dir="ltr">{frame.method}</code>{t.comma}{t('class')} <code dir="ltr">{frame.class}</code></> : t('No method is running.')}</p>
      {files.filter(([n]) => files.length === 1 || n === file).map(([n, source]) => <Code key={n} name={files.length > 1 ? n : undefined} code={source} active={line} piece={from && to ? [from, to] : undefined} />)}
    </>
  )
  const inspector = selected && slotExists(state, selected) && <Inspector loaded={loaded} view={memory} selected={selected} onJump={jump} />
  const model = <p className="model">{t('This is a model. A real JVM may place things differently.')}</p>
  const why = (
    <>
      {verdict}
      <Explanation say={say} lang={lang} />
      <Switch lang={lang} onSwitch={switchLang} />
    </>
  )
  const live = <p className="sr" aria-live="polite">{now.playing ? '' : `${t('Step {at} of {total}', { at: step + 1, total: trace.events.length })}. ${name} ${fact}`}</p>
  const controls = <Controls playback={playback} now={now} length={trace.events.length} name={name} questions={predict ? new Set(questions.keys()) : new Set()} back={back} />
  const switches = (
    <div className="switches">
      {wide && <Toggle label={t('Arrows')} on={arrows} onChange={setArrows} />}
      <Toggle label={t('Only the running call')} on={focus} onChange={setFocus} />
      <Toggle label={t('Ask me first')} on={predict} onChange={(on) => { asks.current = on; setPredict(on); if (!on && now.asking !== undefined) playback.reveal() }} />
    </div>
  )

  if (wide) return (
    <div className="viz wide">
      <header><h1>{title}</h1>{proof}{switches}</header>
      <div className={`viz-grid${Math.max(...columns.values()) > 0 ? ' deep' : ''}`}>
        <section className="viz-panel source" aria-label={t('Code')}>{code}</section>
        <section className="viz-panel memory" aria-label={t('Memory')}>
          <div className="scroll" dir="ltr"><MemoryPicture view={memory} columns={columns} arrows={arrows} focus={focus} /></div>
          {inspector}
          {model}
        </section>
        <section className="viz-panel console" aria-label={t('Console')}><h3>{t('Console')}</h3><Console state={state} /></section>
        <section className="viz-panel why" aria-label={t('Explanation')}>
          {asking ? ask : <>{heading}{why}</>}
          <Steps events={trace.events} facts={facts} step={step} onJump={jump} />
        </section>
      </div>
      {live}
      {controls}
    </div>
  )

  const newest = state.console.at(-1)
  return (
    <div className="viz narrow">
      <header><h1>{title}</h1>{proof}</header>
      <div className="now-strip">
        {heading}
        <p className="now-line" dir="ltr"><i>{line}</i><code>{example.files[file].split('\n')[line - 1].trim()}</code></p>
        <p className="now-out"><small>{t('Output')}</small>{newest ? <code dir="ltr">{newest.text.replace(/\n$/, '').split('\n').at(-1)}</code> : <span>{t('Nothing printed yet')}</span>}</p>
        <div className="viz-tabs" role="tablist" aria-label={t('Views')}>
          {TABS.map(([id, label]) => <button key={id} type="button" role="tab" id={`tab-${id}`} aria-controls="viz-view" aria-selected={tab === id} tabIndex={tab === id ? 0 : -1} onKeyDown={(e) => moveTab(e, setTab)} onClick={() => setTab(id)}>{t(label)}</button>)}
        </div>
      </div>
      {ask}
      {!asking && verdict}
      <div className="viz-view" id="viz-view" role="tabpanel" aria-labelledby={`tab-${tab}`}>
        {tab === 'code' && <p className="what" lang={lang} dir={lang === 'ar' ? 'rtl' : 'ltr'}><Rich text={say.what[lang]} arabic={lang === 'ar'} /></p>}
        {tab === 'code' && code}
        {tab === 'stack' && <div dir="ltr"><Stack view={memory} focus={focus} /><Classes view={memory} /></div>}
        {tab === 'heap' && <div dir="ltr"><Heap view={memory} columns={columns} lists /></div>}
        {tab === 'console' && <div className="console"><Console state={state} /></div>}
        {tab === 'why' && <><Explanation say={say} lang={lang} /><Switch lang={lang} onSwitch={switchLang} /><Steps events={trace.events} facts={facts} step={step} onJump={jump} />{switches}</>}
        {(tab === 'stack' || tab === 'heap') && <>{inspector}{model}</>}
      </div>
      {live}
      {controls}
    </div>
  )
}

const slotExists = (state: ExecutionState, selected: Selected) => ('slot' in selected ? slots(state).some((s) => s.key === selected.slot) : state.heap.some((o) => o.id === selected.object))

/** Left and right walk through the tabs, as in every list of tabs. They must not also move the program. */
function moveTab(e: React.KeyboardEvent<HTMLButtonElement>, show: (tab: Tab) => void) {
  const by = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
  if (!by) return
  e.preventDefault()
  e.stopPropagation()
  e.nativeEvent.stopImmediatePropagation()
  const step = document.documentElement.dir === 'rtl' ? -by : by
  const list = [...e.currentTarget.parentElement!.children] as HTMLElement[]
  const next = (list.indexOf(e.currentTarget) + step + list.length) % list.length
  list[next].focus()
  show(TABS[next][0])
}

const Toggle = ({ label, on, onChange }: { label: string; on: boolean; onChange: (on: boolean) => void }) => <label className="toggle"><input type="checkbox" checked={on} onChange={(e) => onChange(e.target.checked)} />{label}</label>

/** Says honestly what the student is looking at. */
function Proof() {
  const t = useT()
  return (
    <details className="proof">
      <summary>{t('Verified educational trace')}</summary>
      <p>{t('This program ran on Java 8 when the example was made. Its steps were recorded and compared with the memory of that run. Your browser replays the recording and does not run Java here.')}</p>
    </details>
  )
}
