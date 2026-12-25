import { useState } from 'react'
import type { Topic } from '../../content/types.ts'
import { topicInfo, traceFacts } from '../lib/content.ts'
import { compareOutput } from '../lib/progress.ts'
import { plainQuotes } from '../lib/text.ts'
import { addAttempt } from '../lib/store.ts'
import { Code, Output } from '../ui/Code.tsx'
import { Comparison } from '../ui/Comparison.tsx'
import { Explain } from '../ui/Explain.tsx'
import { Dock, LEVELS, Onward, type Flow } from '../ui/Layout.tsx'

export const PredictBox = ({ value, onChange }: { value: string; onChange: (v: string) => void }) => (
  <label className="predict">
    What does it print? One line of output per line.
    <textarea dir="ltr" rows={5} value={value} onChange={(e) => onChange(plainQuotes(e.target.value))} autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck={false} />
  </label>
)

export function TracePage({ topic, id, flow }: { topic: Topic; id: string; flow?: Flow }) {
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
        <Dock back={flow?.back ?? `t/${topic.id}`} backLabel={flow ? 'Mistakes' : topicInfo(topic.id).title}>
          <button type="button" className="secondary" onClick={() => setStep(step - 1)}>{step ? 'Previous' : 'Result'}</button>
          {step + 1 < steps.length
            ? <button type="button" className="primary" onClick={() => setStep(step + 1)}>Next step</button>
            : <Onward flow={flow} href={`t/${topic.id}${following ? `/trace/${following.id}` : ''}`} label={following ? 'Next program' : 'Finish'} />}
        </Dock>
      </div>
    )
  }

  return (
    <>
      <header className="small"><h1>{trace.title}</h1><p>{LEVELS[trace.level]}</p></header>
      <div className="duo">
        {checked && (
          <section>
            <h2 className={correct ? 'good' : 'bad'}>{correct ? 'Every line is right' : 'Not the same as Java'}</h2>
            <Comparison expected={output} given={given} />
          </section>
        )}
        <div className="left">{files.map(([name, code]) => <Code key={name} name={files.length > 1 ? name : undefined} code={code} />)}</div>
        {!checked && <PredictBox value={given} onChange={setGiven} />}
      </div>
      <Dock back={flow?.back ?? `t/${topic.id}`} backLabel={flow ? 'Mistakes' : topicInfo(topic.id).title}>
        {checked
          ? <button type="button" className="primary" onClick={() => setStep(0)}>See it step by step</button>
          : <button type="button" className="primary" disabled={!given.trim()} onClick={check}>Check my answer</button>}
      </Dock>
    </>
  )
}
