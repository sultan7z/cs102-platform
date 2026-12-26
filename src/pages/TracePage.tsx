import { useEffect, useState } from 'react'
import type { Topic } from '../../content/types.ts'
import { traceFacts } from '../lib/content.ts'
import { useT } from '../lib/i18n.tsx'
import { LEVELS } from '../lib/links.ts'
import { compareOutput } from '../lib/progress.ts'
import { plainQuotes } from '../lib/text.ts'
import { record, startExercise } from '../lib/record.ts'
import { Code, Output } from '../ui/Code.tsx'
import { Comparison } from '../ui/Comparison.tsx'
import { Explain } from '../ui/Explain.tsx'
import { Dock, ItemHead, Onward, type Flow } from '../ui/Layout.tsx'

export function PredictBox({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const t = useT()
  return (
    <label className="predict">
      {t('What does it print? One line of output per line.')}
      <textarea dir="ltr" rows={5} value={value} onChange={(e) => onChange(plainQuotes(e.target.value))} autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck={false} />
    </label>
  )
}

export function TracePage({ topic, id, flow }: { topic: Topic; id: string; flow?: Flow }) {
  const t = useT()
  const index = topic.traces.findIndex((t) => t.id === id)
  const trace = topic.traces[index]
  const { output, steps } = traceFacts(topic.id, id)
  const [given, setGiven] = useState('')
  const [checked, setChecked] = useState(false)
  const [step, setStep] = useState(-1)
  const following = topic.traces[index + 1]
  const { correct } = compareOutput(output, given)
  const check = () => {
    setChecked(true)
    record({ kind: 'trace', topic: topic.id, item: id, correct, given, ...flow?.from })
    window.scrollTo(0, 0)
  }
  useEffect(startExercise, [])
  useEffect(() => {
    if (step < 0) return
    const keys = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') setStep((s) => Math.min(s + 1, steps.length - 1))
      else if (e.key === 'ArrowLeft') setStep((s) => Math.max(s - 1, 0))
      else return
      e.preventDefault()
    }
    addEventListener('keydown', keys)
    return () => removeEventListener('keydown', keys)
  }, [step < 0])
  const files = Object.entries(trace.files)
  const now = steps[step]

  if (step >= 0) {
    return (
      <div className="stepper">
        <header className="quiz-head"><h1 dir="ltr" lang="en">{trace.title}</h1><p>{t('Step {at} of {total}', { at: step + 1, total: steps.length })}</p><span className="track" aria-hidden="true"><span style={{ width: `${((step + 1) / steps.length) * 100}%` }} /></span></header>
        {files.filter(([name]) => name === now.file).map(([name, code]) => <Code key={name} name={files.length > 1 ? name : undefined} code={code} active={now.line} />)}
        <div className="panel" aria-live="polite">
          <Explain text={trace.steps[step].say} />
          <Output text={now.output} label={now.output ? t('Printed so far') : t('Nothing printed yet')} />
        </div>
        <Dock back={flow?.back ?? `t/${topic.id}`}>
          <button type="button" className="secondary" onClick={() => setStep(step - 1)}>{step ? t('Previous') : t('Result')}</button>
          {step + 1 < steps.length
            ? <button type="button" className="primary" onClick={() => setStep(step + 1)}>{t('Next step')}</button>
            : <Onward flow={flow} href={`t/${topic.id}${following ? `/trace/${following.id}` : ''}`} label={following ? t('Next program') : t('Finish')} />}
        </Dock>
      </div>
    )
  }

  return (
    <>
      <ItemHead title={trace.title} note={t(LEVELS[trace.level])} at={index + 1} total={topic.traces.length} />
      <div className="duo">
        {checked && (
          <section>
            <h2 className={correct ? 'good' : 'bad'}>{correct ? t('Every line is right') : t('Not the same as Java')}</h2>
            <Comparison expected={output} given={given} />
          </section>
        )}
        <div className="left">{files.map(([name, code]) => <Code key={name} name={files.length > 1 ? name : undefined} code={code} />)}</div>
        {!checked && <PredictBox value={given} onChange={setGiven} />}
      </div>
      <Dock back={flow?.back ?? `t/${topic.id}`}>
        {checked
          ? <button type="button" className="primary" onClick={() => setStep(0)}>{t('See it step by step')}</button>
          : <button type="button" className="primary" disabled={!given.trim()} onClick={check}>{t('Check my answer')}</button>}
      </Dock>
    </>
  )
}
