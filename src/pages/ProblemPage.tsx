import { useEffect, useState } from 'react'
import type { Topic } from '../../content/types.ts'
import { changed, fingerprint, passed, type Outcome } from '../java/check.ts'
import { preload } from '../java/service.ts'
import { problemFacts } from '../lib/content.ts'
import { useDraft } from '../lib/drafts.ts'
import { useT } from '../lib/i18n.tsx'
import { LEVELS } from '../lib/links.ts'
import { useDesk } from '../lib/media.ts'
import { go } from '../lib/router.ts'
import { errorOf } from '../lib/errors.ts'
import { record, startExercise } from '../lib/record.ts'
import { useStore } from '../lib/store.ts'
import { keepExamHelp } from '../lib/submit.ts'
import { Code } from '../ui/Code.tsx'
import { Diagram } from '../ui/Diagram.tsx'
import { Explain, Prose } from '../ui/Explain.tsx'
import { Dock, English, ItemHead, Onward, type Flow } from '../ui/Layout.tsx'
import { JavaStatus, Workspace } from '../ui/Workspace.tsx'

const VERSIONS_BEFORE_SOLUTION = 2

export function ProblemPage({ topic, id, flow }: { topic: Topic; id: string; flow?: Flow }) {
  const t = useT()
  const { attempts, settings } = useStore()
  const index = topic.problems.findIndex((p) => p.id === id)
  const problem = topic.problems[index]
  const following = topic.problems[index + 1]
  const facts = problemFacts(topic.id, id)
  const back = flow?.back ?? `t/${topic.id}`
  const [draft, update] = useDraft(flow?.draft ?? `${topic.id}/${id}`, problem.starter)
  const desk = useDesk()
  const [working, setWorking] = useState(false)
  const [resets, setResets] = useState(0)
  const [solution, setSolution] = useState(false)
  const [resetting, setResetting] = useState(false)
  useEffect(() => { startExercise(); preload() }, [])

  const solved = attempts.some((a) => a.topic === topic.id && a.item === id && a.correct)
  const open = solved || draft.tried.length >= VERSIONS_BEFORE_SOLUTION
  const judge = (outcome: Outcome, files: typeof draft.files, tests: boolean) => {
    if (outcome.kind === 'broken') return
    const mark = fingerprint(files)
    const correct = tests && passed(outcome, problem)
    if (tests) record({ kind: 'problem', topic: topic.id, item: id, correct, error: errorOf(outcome), ...flow?.from }, draft)
    const fresh = changed(problem.starter, files) && !draft.tried.includes(mark)
    if (fresh || correct) update({ ...(fresh && { tried: [...draft.tried, mark] }), ...(correct && { passed: Date.now() }) })
  }
  const turn = (on: boolean) => { setWorking(on); window.scrollTo(0, 0) }

  const task = (
    <>
      <ItemHead title={problem.title} note={solved ? `${t(LEVELS[problem.level])}${t.comma}${t('solved')}` : t(LEVELS[problem.level])} at={index + 1} total={topic.problems.length} />
      <English className="task-text"><Prose text={problem.prompt} /></English>
      {!desk && <JavaStatus />}
      <section>
        <h2>{t('What the tests check')}</h2>
        <ul className="plain" dir="ltr" lang="en">{problem.tests.map((t) => <li key={t.name}>{t.name}</li>)}</ul>
      </section>
      <section>
        <h2>{t('Hints')}</h2>
        {problem.hints.slice(0, draft.hints).map((h, i) => <div key={i} className="hint"><Explain text={h} /></div>)}
        {draft.hints < problem.hints.length
          ? <button type="button" className="secondary" onClick={() => { keepExamHelp(); update({ hints: draft.hints + 1, hinted: Date.now() }) }}>{t('Show hint {at} of {total}', { at: draft.hints + 1, total: problem.hints.length })}</button>
          : <p className="fine">{t('No more hints.')}</p>}
      </section>
      <section>
        <h2>{t('Solution')}</h2>
        {!open && <p>{t('Locked. Run {n} different versions of your own code first. You have run {done}.', { n: VERSIONS_BEFORE_SOLUTION, done: draft.tried.length })}</p>}
        {open && !solution && <button type="button" className="secondary" onClick={() => { keepExamHelp(); setSolution(true); update({ seen: draft.seen ?? Date.now(), looked: Date.now() }) }}>{t('Show the solution')}</button>}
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
          ? <div className="notice"><p>{t('Delete your code and start from the original file?')}</p><button type="button" className="secondary" onClick={() => setResetting(false)}>{t('Keep my code')}</button><button type="button" className="primary" onClick={() => { update({ files: problem.starter, passed: 0 }); setResetting(false); setResets(resets + 1) }}>{t('Delete it')}</button></div>
          : changed(problem.starter, draft.files) && <button type="button" className="link" onClick={() => setResetting(true)}>{t('Start over')}</button>}
      </section>
    </>
  )

  if (working || desk) {
    return (
      <Workspace
        key={resets}
        files={draft.files} onFiles={(files) => update({ files })} problem={problem} expected={facts.tests}
        suggestions={settings.suggestions} onBack={() => (desk ? go(back) : turn(false))} onOutcome={judge}
        header={desk ? undefined : <header className="small"><h1 dir="ltr" lang="en">{problem.title}</h1></header>} task={task}
        next={solved || flow ? <Onward flow={flow} href={`t/${topic.id}${following ? `/problem/${following.id}` : ''}`} label={following ? t('Next problem') : t('Finish')} /> : undefined}
      />
    )
  }

  return (
    <>
      {task}
      <Dock back={back}>
        <button type="button" className="primary" onClick={() => turn(true)}>{changed(problem.starter, draft.files) ? t('Continue your code') : t('Write code')}</button>
      </Dock>
    </>
  )
}
