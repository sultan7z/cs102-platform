import { useState } from 'react'
import type { Topic } from '../../content/types.ts'
import { traceFacts } from '../lib/content.ts'
import { compareOutput } from '../lib/progress.ts'
import { addAttempt } from '../lib/store.ts'
import { Code, Output } from '../ui/Code.tsx'
import { Explain } from '../ui/Explain.tsx'
import { Dock, LEVELS } from '../ui/Layout.tsx'

export const PredictBox = ({ value, onChange }: { value: string; onChange: (v: string) => void }) => (
  <label className="predict">
    What does it print? One line of output per line.
    <textarea dir="ltr" rows={5} value={value} onChange={(e) => onChange(e.target.value)} autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck={false} />
  </label>
)

export function Comparison({ expected, given }: { expected: string; given: string }) {
  const { lines } = compareOutput(expected, given)
  return (
    <div className="compare" dir="ltr">
      <p className="head"><span>You</span><span>Java</span></p>
      {lines.map((l, i) => (
        <p key={i} className={l.same ? 'same' : 'diff'}>
          <span>{l.got ?? <em>missing</em>}</span><span>{l.want ?? <em>nothing here</em>}</span>
        </p>
      ))}
    </div>
  )
}

export function TracePage({ topic, id }: { topic: Topic; id: string }) {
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
    addAttempt({ kind: 'trace', topic: topic.id, item: id, correct, given })
    window.scrollTo(0, 0)
  }
  const files = Object.entries(trace.files)
  const now = steps[step]

  if (step >= 0) {
    return (
      <div className="stepper">
        <header className="small"><p>Step {step + 1} of {steps.length}</p></header>
        {files.filter(([name]) => name === now.file).map(([name, code]) => <Code key={name} name={files.length > 1 ? name : undefined} code={code} active={now.line} />)}
        <div className="panel" aria-live="polite">
          <Explain text={trace.steps[step].say} />
          <Output text={now.output} label={now.output ? 'Printed so far' : 'Nothing printed yet'} />
        </div>
        <Dock back={`t/${topic.id}`}>
          <button type="button" className="secondary" onClick={() => setStep(step - 1)}>{step ? 'Previous' : 'Result'}</button>
          {step + 1 < steps.length
            ? <button type="button" className="primary" onClick={() => setStep(step + 1)}>Next step</button>
            : <a className="primary" href={`#/t/${topic.id}${following ? `/trace/${following.id}` : ''}`}>{following ? 'Next program' : 'Finish'}</a>}
        </Dock>
      </div>
    )
  }

  return (
    <>
      <header className="small"><h1>{trace.title}</h1><p>{LEVELS[trace.level]}</p></header>
      {checked && (
        <section>
          <h2 className={correct ? 'good' : 'bad'}>{correct ? 'Every line is right' : 'Not the same as Java'}</h2>
          <Comparison expected={output} given={given} />
        </section>
      )}
      {files.map(([name, code]) => <Code key={name} name={files.length > 1 ? name : undefined} code={code} />)}
      {!checked && <PredictBox value={given} onChange={setGiven} />}
      <Dock back={`t/${topic.id}`}>
        {checked
          ? <button type="button" className="primary" onClick={() => setStep(0)}>See it step by step</button>
          : <button type="button" className="primary" disabled={!given.trim()} onClick={check}>Check my answer</button>}
      </Dock>
    </>
  )
}
