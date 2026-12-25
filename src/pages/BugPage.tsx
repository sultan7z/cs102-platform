import { useState } from 'react'
import type { Topic } from '../../content/types.ts'
import { bugFacts, topicInfo } from '../lib/content.ts'
import { addAttempt } from '../lib/store.ts'
import { Code, Output } from '../ui/Code.tsx'
import { Comparison } from '../ui/Comparison.tsx'
import { Explain, Prose } from '../ui/Explain.tsx'
import { Dock, LEVELS, Onward, type Flow } from '../ui/Layout.tsx'

export interface Mark { file: string; line: number }

export function BugPicker({ topic, id, mark, onMark }: { topic: Topic; id: string; mark?: Mark; onMark?: (mark: Mark) => void }) {
  const bug = topic.bugs.find((b) => b.id === id)!
  const { expected, actual } = bugFacts(topic.id, id)
  const files = Object.entries(bug.files)
  return (
    <div className="duo">
      <div className="left">
        <Prose text={bug.task} />
        {bug.result === 'wrong output'
          ? <Comparison expected={expected} given={actual} labels={['It prints', 'It should print']} />
          : <><Output text={actual} label={bug.result === 'crashes' ? 'It crashes' : 'It does not compile'} /><Output text={expected} label="It should print" /></>}
        <p><b>{onMark ? 'Choose the line with the bug.' : 'Your choice is marked.'}</b></p>
      </div>
      <div>{files.map(([name, code]) => <Code key={name} name={files.length > 1 ? name : undefined} code={code} marked={mark?.file === name ? mark.line : undefined} onPick={onMark && ((line) => onMark({ file: name, line }))} />)}</div>
    </div>
  )
}

export function BugPage({ topic, id, flow }: { topic: Topic; id: string; flow?: Flow }) {
  const index = topic.bugs.findIndex((b) => b.id === id)
  const bug = topic.bugs[index]
  const following = topic.bugs[index + 1]
  const facts = bugFacts(topic.id, id)
  const [mark, setMark] = useState<Mark>()
  const [checked, setChecked] = useState(false)
  const correct = mark?.file === facts.file && mark.line === facts.line
  const check = () => {
    setChecked(true)
    addAttempt({ kind: 'bug', topic: topic.id, item: id, correct, given: `${mark!.file}:${mark!.line}` })
    window.scrollTo(0, 0)
  }
  const fixed = bug.files[facts.file].split('\n').map((l, i) => (i + 1 === facts.line ? l.replace(/\S.*/, () => bug.fix) : l)).join('\n')
  return (
    <>
      <header className="small"><h1>{bug.title}</h1><p>{LEVELS[bug.level]}</p></header>
      {checked
        ? (
          <div className="duo">
            <div className="left">
              <h2 className={correct ? 'good' : 'bad'}>{correct ? 'Found it' : `Not line ${mark!.line}. The bug is on line ${facts.line}`}</h2>
              <Explain text={bug.why} />
            </div>
            <div>
              <h2>Fixed</h2>
              <Code name={facts.file} code={fixed} active={facts.line} />
            </div>
          </div>
        )
        : <BugPicker topic={topic} id={id} mark={mark} onMark={setMark} />}
      <Dock back={flow?.back ?? `t/${topic.id}`} backLabel={flow ? 'Mistakes' : topicInfo(topic.id).title}>
        {checked
          ? <Onward flow={flow} href={`t/${topic.id}${following ? `/bug/${following.id}` : ''}`} label={following ? 'Next bug' : 'Finish'} />
          : <button type="button" className="primary" disabled={!mark} onClick={check}>{mark ? `Check line ${mark.line}` : 'Pick a line'}</button>}
      </Dock>
    </>
  )
}
