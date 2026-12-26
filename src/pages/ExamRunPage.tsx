import { useEffect, useRef, useState } from 'react'
import { assessments } from '../../content/course.ts'
import { preload } from '../java/service.ts'
import { topicContent } from '../lib/content.ts'
import { contentOf, endsAt, gradeItem, KINDS } from '../lib/exam.ts'
import { LanguageProvider } from '../lib/i18n.tsx'
import { useDesk } from '../lib/media.ts'
import { record } from '../lib/record.ts'
import { getState, saveExam, type Exam, type ExamItem } from '../lib/store.ts'
import { Code } from '../ui/Code.tsx'
import { Prose } from '../ui/Explain.tsx'
import { Dock } from '../ui/Layout.tsx'
import { Question } from '../ui/Question.tsx'
import { Workspace } from '../ui/Workspace.tsx'
import { BugPicker } from './BugPage.tsx'
import { PredictBox } from './TracePage.tsx'

const clock = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

const answered = (i: ExamItem) => !!i.answer?.trim() || !!i.files

/** Closes the exam. Code is graded on the report page, because it needs Java. */
function finish(exam: Exam) {
  const items = exam.items.map((i) => (i.kind === 'problem' && !i.files ? { ...i, score: 0, detail: 'No code written' } : gradeItem(i)))
  for (const i of items) {
    if (i.score !== undefined) record({ kind: i.kind, topic: i.topic, item: i.item, correct: i.score === i.points, given: i.answer, exam: exam.id })
  }
  saveExam({ ...exam, items, finishedAt: Math.min(Date.now(), endsAt(exam)) })
  window.scrollTo(0, 0)
}

function Timer({ exam }: { exam: Exam }) {
  const [left, setLeft] = useState(endsAt(exam) - Date.now())
  const latest = useRef(exam)
  latest.current = exam
  useEffect(() => {
    const t = setInterval(() => {
      const ms = endsAt(latest.current) - Date.now()
      setLeft(ms)
      if (ms <= 0) finish(latest.current)
    }, 500)
    return () => clearInterval(t)
  }, [])
  return <time className={left < 120_000 ? 'low' : ''} role="timer">{clock(left)}</time>
}

/** The real exam is in English, so everything here is English and left to right, also when the interface is Arabic. */
export const ExamRunPage = ({ id }: { id: string }) => <LanguageProvider value="en"><div className="exam-run" dir="ltr" lang="en"><Run id={id} /></div></LanguageProvider>

function Run({ id }: { id: string }) {
  const [exam, setExam] = useState(() => getState().exams.find((e) => e.id === id)!)
  const [at, setAt] = useState(0)
  const [overview, setOverview] = useState(false)
  const [coding, setCoding] = useState(false)
  const desk = useDesk()
  useEffect(() => { if (exam.items.some((i) => i.kind === 'problem')) preload() }, [])
  useEffect(() => { const t = setTimeout(() => saveExam(exam), 300); return () => { clearTimeout(t); if (!getState().exams.find((e) => e.id === id)?.finishedAt) saveExam(exam) } }, [exam])

  const entry = exam.items[at]
  const content = contentOf(entry)
  const answer = (patch: Partial<ExamItem>) => setExam((old) => ({ ...old, items: old.items.map((i, n) => (n === at ? { ...i, ...patch } : i)) }))
  const move = (to: number) => { setAt(to); setOverview(false); setCoding(false); window.scrollTo(0, 0) }
  const title = assessments.find((a) => a.id === exam.preset)?.title ?? 'Exam'
  const open = exam.items.filter((i) => !answered(i)).length
  const bar = (
    <div className="exam-bar">
      <Timer exam={exam} />
      <span className="track" aria-hidden="true"><span style={{ width: `${((exam.items.length - open) / exam.items.length) * 100}%` }} /></span>
      <button type="button" onClick={() => { setOverview(!overview); window.scrollTo(0, 0) }}>{overview ? 'Close' : `${at + 1} of ${exam.items.length}`}</button>
    </div>
  )

  const list = (
    <ol className="overview">
      {exam.items.map((i, n) => <li key={n}><button type="button" className={answered(i) ? 'done' : ''} aria-current={!overview && n === at ? 'step' : undefined} onClick={() => move(n)}><b>{n + 1}</b><span>{KINDS.find(([, k]) => k === i.kind)![2]}</span><span>{answered(i) ? 'Answered' : 'Open'}</span></button></li>)}
    </ol>
  )
  const previous = () => (at ? move(at - 1) : setOverview(true))
  const forward = at + 1 < exam.items.length
    ? <button type="button" className="primary" onClick={() => move(at + 1)}>Next question</button>
    : <button type="button" className="primary" onClick={() => { setOverview(true); window.scrollTo(0, 0) }}>Review and finish</button>

  if (!overview && content.kind === 'problem' && (coding || desk)) {
    return (
      <Workspace
        key={at} exam files={entry.files ?? content.item.starter} onFiles={(files) => answer({ files })} suggestions={false} header={bar} next={desk ? forward : undefined}
        onBack={() => (desk ? previous() : setCoding(false))}
        task={<><header className="small"><h1>{content.item.title}</h1><p>{entry.points} points</p></header><Prose text={content.item.prompt} /><p className="fine">You can compile and run main during the exam. The tests run after you finish.</p></>}
      />
    )
  }
  if (overview) {
    return (
      <>
        {bar}
        <h1>{title}</h1>
        <p>{open ? `${open} without an answer.` : 'Everything has an answer.'}</p>
        {list}
        <Dock onBack={() => setOverview(false)} backLabel="Back to the question">
          <button type="button" className="primary" onClick={() => finish(exam)}>{open ? `Finish with ${open} open` : 'Finish the exam'}</button>
        </Dock>
      </>
    )
  }
  const topic = topicContent(entry.topic)!
  const [file, line] = entry.answer?.split(':') ?? []
  return (
    <>
      <aside className="exam-side" aria-label="Questions">{list}</aside>
      {bar}
      <p className="fine">{entry.points} {entry.points === 1 ? 'point' : 'points'}</p>
      {content.kind === 'question' && <Question question={content.item} seed={exam.startedAt + at * 7919} chosen={entry.answer === undefined ? undefined : +entry.answer} onChoose={(o) => answer({ answer: String(o) })} />}
      {content.kind === 'trace' && (
        <div className="duo">
          <div className="left">{Object.entries(content.item.files).map(([name, code], _, all) => <Code key={name} name={all.length > 1 ? name : undefined} code={code} />)}</div>
          <PredictBox value={entry.answer ?? ''} onChange={(text) => answer({ answer: text })} />
        </div>
      )}
      {content.kind === 'bug' && <BugPicker topic={topic} id={entry.item} mark={file ? { file, line: +line } : undefined} onMark={(m) => answer({ answer: `${m.file}:${m.line}` })} />}
      {content.kind === 'problem' && (
        <>
          <h1>{content.item.title}</h1>
          <Prose text={content.item.prompt} />
          <button type="button" className="secondary" onClick={() => { setCoding(true); window.scrollTo(0, 0) }}>{entry.files ? 'Continue your code' : 'Write code'}</button>
          <p className="fine">You can compile and run main during the exam. The tests run after you finish.</p>
        </>
      )}
      <Dock onBack={previous} backLabel={at ? 'Previous question' : 'All questions'}>{forward}</Dock>
    </>
  )
}
