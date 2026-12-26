import { useEffect, useState } from 'react'
import type { Topic } from '../../content/types.ts'
import { bugFacts } from '../lib/content.ts'
import { useT } from '../lib/i18n.tsx'
import { LEVELS } from '../lib/links.ts'
import { record, startExercise } from '../lib/record.ts'
import { Code, Output } from '../ui/Code.tsx'
import { Comparison } from '../ui/Comparison.tsx'
import { Explain, Prose } from '../ui/Explain.tsx'
import { Dock, English, ItemHead, Onward, type Flow } from '../ui/Layout.tsx'

export interface Mark { file: string; line: number }

export function BugPicker({ topic, id, mark, onMark }: { topic: Topic; id: string; mark?: Mark; onMark?: (mark: Mark) => void }) {
  const t = useT()
  const bug = topic.bugs.find((b) => b.id === id)!
  const { expected, actual } = bugFacts(topic.id, id)
  const files = Object.entries(bug.files)
  return (
    <div className="duo">
      <div className="left">
        <English><Prose text={bug.task} /></English>
        {bug.result === 'wrong output'
          ? <Comparison expected={expected} given={actual} labels={[t('It prints'), t('It should print')]} />
          : <><Output text={actual} label={bug.result === 'crashes' ? t('It crashes') : t('It does not compile')} /><Output text={expected} label={t('It should print')} /></>}
        <p><b>{onMark ? t('Choose the line with the bug.') : t('Your choice is marked.')}</b></p>
      </div>
      <div>{files.map(([name, code]) => <Code key={name} name={files.length > 1 ? name : undefined} code={code} marked={mark?.file === name ? mark.line : undefined} onPick={onMark && ((line) => onMark({ file: name, line }))} />)}</div>
    </div>
  )
}

export function BugPage({ topic, id, flow }: { topic: Topic; id: string; flow?: Flow }) {
  const t = useT()
  const index = topic.bugs.findIndex((b) => b.id === id)
  const bug = topic.bugs[index]
  const following = topic.bugs[index + 1]
  const facts = bugFacts(topic.id, id)
  const [mark, setMark] = useState<Mark>()
  const [checked, setChecked] = useState(false)
  useEffect(startExercise, [])
  const correct = mark?.file === facts.file && mark.line === facts.line
  const check = () => {
    setChecked(true)
    record({ kind: 'bug', topic: topic.id, item: id, correct, given: `${mark!.file}:${mark!.line}`, ...flow?.from })
    window.scrollTo(0, 0)
  }
  const fixed = bug.files[facts.file].split('\n').map((l, i) => (i + 1 === facts.line ? l.replace(/\S.*/, () => bug.fix) : l)).join('\n')
  return (
    <>
      <ItemHead title={bug.title} note={t(LEVELS[bug.level])} at={index + 1} total={topic.bugs.length} />
      {checked
        ? (
          <div className="duo">
            <div className="left">
              <h2 className={correct ? 'good' : 'bad'}>{correct ? t('Found it') : t('Not line {given}. The bug is on line {line}', { given: mark!.line, line: facts.line })}</h2>
              <Explain text={bug.why} />
            </div>
            <div>
              <h2>{t('Fixed')}</h2>
              <Code name={facts.file} code={fixed} active={facts.line} />
            </div>
          </div>
        )
        : <BugPicker topic={topic} id={id} mark={mark} onMark={setMark} />}
      <Dock back={flow?.back ?? `t/${topic.id}`}>
        {checked
          ? <Onward flow={flow} href={`t/${topic.id}${following ? `/bug/${following.id}` : ''}`} label={following ? t('Next bug') : t('Finish')} />
          : <button type="button" className="primary" disabled={!mark} onClick={check}>{mark ? t('Check line {line}', { line: mark.line }) : t('Pick a line')}</button>}
      </Dock>
    </>
  )
}
