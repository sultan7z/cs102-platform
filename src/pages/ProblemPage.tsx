import { useEffect, useState } from 'react'
import type { Topic } from '../../content/types.ts'
import { changed, fingerprint, passed, type Outcome } from '../java/check.ts'
import { preload } from '../java/service.ts'
import { problemFacts, topicInfo } from '../lib/content.ts'
import { useDraft } from '../lib/drafts.ts'
import { useDesk } from '../lib/media.ts'
import { go } from '../lib/router.ts'
import { addAttempt, useStore } from '../lib/store.ts'
import { Code } from '../ui/Code.tsx'
import { Diagram } from '../ui/Diagram.tsx'
import { Explain, Prose } from '../ui/Explain.tsx'
import { Icon } from '../ui/Kind.tsx'
import { Dock, LEVELS, Onward, type Flow } from '../ui/Layout.tsx'
import { JavaStatus, Workspace } from '../ui/Workspace.tsx'

const VERSIONS_BEFORE_SOLUTION = 2

export function ProblemPage({ topic, id, flow }: { topic: Topic; id: string; flow?: Flow }) {
  const { attempts, settings } = useStore()
  const index = topic.problems.findIndex((p) => p.id === id)
  const problem = topic.problems[index]
  const following = topic.problems[index + 1]
  const facts = problemFacts(topic.id, id)
  const back = flow?.back ?? `t/${topic.id}`
  const backLabel = flow ? 'Mistakes' : topicInfo(topic.id).title
  const [draft, update] = useDraft(flow?.draft ?? `${topic.id}/${id}`, problem.starter)
  const desk = useDesk()
  const [working, setWorking] = useState(false)
  const [resets, setResets] = useState(0)
  const [solution, setSolution] = useState(false)
  const [resetting, setResetting] = useState(false)
  const [won, setWon] = useState(false)
  useEffect(() => preload(), [])

  const solved = attempts.some((a) => a.topic === topic.id && a.item === id && a.correct)
  const open = solved || draft.tried.length >= VERSIONS_BEFORE_SOLUTION
  const record = (outcome: Outcome, files: typeof draft.files, tests: boolean) => {
    const right = tests && passed(outcome, problem)
    setWon(right)
    if (outcome.kind === 'broken') return
    const mark = fingerprint(files)
    if (changed(problem.starter, files) && !draft.tried.includes(mark)) update({ tried: [...draft.tried, mark] })
    if (tests) addAttempt({ kind: 'problem', topic: topic.id, item: id, correct: right })
  }
  const onward = <Onward flow={flow} quiet={!won} href={`t/${topic.id}${following ? `/problem/${following.id}` : ''}`} label={following ? 'Next problem' : 'Finish'} />
  const turn = (on: boolean) => { setWorking(on); window.scrollTo(0, 0) }

  const task = (
    <>
      <header className="item-head" data-look="problem">
        <p><Icon name="problem" />Write code, {index + 1} of {topic.problems.length}</p>
        <h1>{problem.title}</h1>
        <p className="chips"><span>{LEVELS[problem.level]}</span>{solved && <span><Icon name="check" />Solved</span>}</p>
      </header>
      <Prose text={problem.prompt} />
      {!desk && <JavaStatus />}
      <section>
        <h2>What the tests check</h2>
        <ul className="checked">{problem.tests.map((t) => <li key={t.name}>{t.name}</li>)}</ul>
      </section>
      <section>
        <h2>Hints</h2>
        {problem.hints.slice(0, draft.hints).map((h, i) => <Explain key={i} text={h} />)}
        {draft.hints < problem.hints.length
          ? <button type="button" className="secondary" onClick={() => update({ hints: draft.hints + 1 })}>Show hint {draft.hints + 1} of {problem.hints.length}</button>
          : <p className="fine">No more hints.</p>}
      </section>
      <section>
        <h2>Solution</h2>
        {!open && <p>Locked. Run {VERSIONS_BEFORE_SOLUTION} different versions of your own code first. You have run {draft.tried.length}.</p>}
        {open && !solution && <button type="button" className="secondary" onClick={() => { setSolution(true); if (!draft.seen) update({ seen: Date.now() }) }}>Show the solution</button>}
        {open && solution && (
          <>
            {facts.diagram && <Diagram boxes={facts.diagram} />}
            {Object.entries(problem.solution).map(([name, code]) => <Code key={name} name={name} code={code} />)}
            <Explain text={problem.note} />
          </>
        )}
      </section>
      <section>
        {resetting
          ? <div className="notice"><p>Delete your code and start from the original file?</p><button type="button" className="secondary" onClick={() => setResetting(false)}>Keep my code</button><button type="button" className="primary" onClick={() => { update({ files: problem.starter }); setResetting(false); setResets(resets + 1) }}>Delete it</button></div>
          : changed(problem.starter, draft.files) && <button type="button" className="link" onClick={() => setResetting(true)}>Start over</button>}
      </section>
    </>
  )

  if (working || desk) {
    return (
      <Workspace
        key={resets}
        files={draft.files} onFiles={(files) => update({ files })} problem={problem} expected={facts.tests}
        suggestions={settings.suggestions} onBack={() => (desk ? go(back) : turn(false))} backLabel={desk ? backLabel : 'Task'} done={won} onOutcome={record}
        header={desk ? undefined : <header className="small"><h1>{problem.title}</h1></header>} task={task}
        next={desk || won || flow ? onward : undefined}
      />
    )
  }

  return (
    <>
      {task}
      {onward}
      <Dock back={back} backLabel={backLabel}>
        <button type="button" className="primary" onClick={() => turn(true)}>{changed(problem.starter, draft.files) ? 'Continue your code' : 'Write code'}</button>
      </Dock>
    </>
  )
}
