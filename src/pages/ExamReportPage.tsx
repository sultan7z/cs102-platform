import { useEffect, useRef, useState } from 'react'
import { assessments } from '../../content/course.ts'
import { runTests } from '../java/check.ts'
import { problemFacts, topicInfo, traceFacts } from '../lib/content.ts'
import { codeScore, contentOf, KINDS, summary, WEAK } from '../lib/exam.ts'
import { clueOf, titleOf } from '../lib/review.ts'
import { addAttempt, saveExam, useStore, type Exam, type ExamItem } from '../lib/store.ts'
import { Comparison } from '../ui/Comparison.tsx'
import { Dock } from '../ui/Layout.tsx'
import { Question } from '../ui/Question.tsx'
import { Unavailable } from '../ui/Result.tsx'

async function gradeCode(exam: Exam, onStage: (text: string) => void) {
  let current = exam
  for (const [n, entry] of exam.items.entries()) {
    if (entry.score !== undefined) continue
    const content = contentOf(entry)
    if (content.kind !== 'problem') continue
    const outcome = await runTests(entry.files!, content.item, problemFacts(entry.topic, entry.item).tests, onStage)
    if (outcome.kind === 'broken') return false
    const right = outcome.kind === 'tests' ? outcome.tests.filter((t) => t.pass).length : 0
    const graded = outcome.kind === 'compile' ? { ...entry, score: 0, detail: 'Did not compile' } : codeScore(entry, right, content.item.tests.length)
    addAttempt({ kind: 'problem', topic: entry.topic, item: entry.item, correct: graded.score === entry.points, exam: exam.id })
    current = { ...current, items: current.items.map((i, k) => (k === n ? graded : i)) }
    saveExam(current)
  }
  return true
}

function Review({ entry, number }: { entry: ExamItem; number: number }) {
  const content = contentOf(entry)
  const clue = clueOf(content)
  const mark = entry.score === undefined ? 'Not graded' : `${entry.score} / ${entry.points}`
  return (
    <details className={entry.score === entry.points ? 'full' : 'part'}>
      <summary><span>{number}. {titleOf(content).replaceAll('`', '')}{clue && <code className="clue" dir="ltr">{clue}</code>}<small>{topicInfo(entry.topic).title}, {KINDS.find(([, k]) => k === entry.kind)![2].toLowerCase()}</small></span><b>{mark}</b></summary>
      {entry.detail && <p>{entry.detail}.</p>}
      {content.kind === 'question' && <Question question={content.item} seed={1} chosen={entry.answer === undefined ? undefined : +entry.answer} reveal onChoose={() => {}} />}
      {content.kind === 'trace' && <Comparison expected={traceFacts(entry.topic, entry.item).output} given={entry.answer ?? ''} />}
      {content.kind !== 'question' && <a className="secondary" href={`#/t/${entry.topic}/${entry.kind}/${entry.item}`}>{content.kind === 'trace' ? 'Trace it step by step' : 'Try it again'}</a>}
    </details>
  )
}

export function ExamReportPage({ id }: { id: string }) {
  const { exams } = useStore()
  const exam = exams.find((e) => e.id === id)!
  const { score, points, topics, ungraded } = summary(exam)
  const [stage, setStage] = useState('')
  const [blocked, setBlocked] = useState(false)
  const started = useRef(false)
  const grade = async () => {
    setBlocked(false)
    setStage('Starting Java')
    const done = await gradeCode(exam, setStage)
    setStage('')
    setBlocked(!done)
  }
  useEffect(() => { if (ungraded && !started.current) { started.current = true; void grade() } }, [])
  const weak = topics.filter((t) => t.share < WEAK)
  const minutes = Math.max(1, Math.round((exam.finishedAt! - exam.startedAt) / 60_000))
  const title = assessments.find((a) => a.id === exam.preset)?.title ?? 'Exam'
  return (
    <>
      <header className="countdown">
        <p className="days"><strong>{points ? Math.round((score / points) * 100) : 0}</strong> %</p>
        <h1>{title}</h1>
        <p>{score} of {points} points in {minutes} {minutes === 1 ? 'minute' : 'minutes'}</p>
      </header>
      {stage && <p className="notice" role="status">Grading your code with real tests: {stage}</p>}
      {blocked && <><p>{ungraded} code {ungraded === 1 ? 'question is' : 'questions are'} not graded, and not counted in the score.</p><Unavailable /><button type="button" className="secondary" onClick={() => void grade()}>Grade the code now</button></>}
      <section>
        <h2>{weak.length ? 'Weak topics' : ungraded ? 'Topics so far' : 'No weak topics'}</h2>
        <p>{weak.length ? `Below ${WEAK * 100}% in this exam. Start with the first one.` : ungraded ? 'Your code is not graded yet, so this can still change.' : `Every topic reached ${WEAK * 100}% in this exam.`}</p>
        <ul className="bars">
          {topics.map((t) => (
            <li key={t.topic}><a href={`#/t/${t.topic}`}><span>{topicInfo(t.topic).title}</span><b className={t.share < WEAK ? 'bad' : 'good'}>{t.score} / {t.points}</b><span className="track"><span style={{ width: `${t.share * 100}%` }} /></span></a></li>
          ))}
        </ul>
        <p className="fine">One exam has only a few questions per topic, so repeat it before you trust a result.</p>
      </section>
      <section className="review">
        <h2>Every question</h2>
        {exam.items.some((i) => i.score !== undefined && i.score < i.points) && <p>What you missed is in <a href="#/review">Mistakes</a> and comes back tomorrow.</p>}
        {exam.items.map((entry, n) => <Review key={n} entry={entry} number={n + 1} />)}
      </section>
      <Dock back="exam" backLabel="Exam">
        {weak[0] ? <a className="primary" href={`#/t/${weak[0].topic}`}>Study {topicInfo(weak[0].topic).title}</a> : <a className="primary" href="#/">Back to today</a>}
      </Dock>
    </>
  )
}
