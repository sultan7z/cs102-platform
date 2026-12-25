import { Fragment } from 'react'
import { assessments, outline, type Assessment } from '../../content/course.ts'
import { topicContent, topicInfo } from '../lib/content.ts'
import { daysUntil, nextAssessment, planFor, topicProgress } from '../lib/progress.ts'
import { dueNow, notebook } from '../lib/review.ts'
import { stepOf } from '../lib/steps.ts'
import { useStore } from '../lib/store.ts'

const date = (iso: string, style: 'long' | 'short') =>
  new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Riyadh', weekday: style, day: 'numeric', month: style }).format(new Date(iso))

const inDays = (days: number) => (days === 0 ? 'today' : days === 1 ? 'tomorrow' : `in ${days} days`)

function ExamRow({ exam, now, next }: { exam: Assessment; now: number; next: boolean }) {
  const days = daysUntil(exam.start, now)
  return (
    <li className={`exam ${days < 0 ? 'past' : ''}`}>
      <a href={`#/exam/${exam.id}`}>
        <span className="week">{date(exam.start, 'short')}</span>
        <span><b>{exam.title}</b>, {exam.weight}% of the grade</span>
        <span className="state">{days < 0 ? 'Over' : next ? inDays(days) : ''}</span>
      </a>
    </li>
  )
}

/** The whole course on one page: what to do now, and the plan with every topic and exam in order. */
export function CoursePage() {
  const { attempts, settings } = useStore()
  const now = Date.now()
  const next = nextAssessment(assessments, now)
  const { suggestion } = planFor(next, settings.presets, attempts)
  const step = suggestion && stepOf(suggestion)
  const due = dueNow(notebook(attempts), now).length
  const examsAfter = (topic: string) => assessments.filter((a) => a.covers.at(-1) === topic)
  return (
    <>
      <header>
        <h1>CS102: object-oriented Java</h1>
        <p>{next ? <><b>{next.title}</b> is {inDays(daysUntil(next.start, now))}: {date(next.start, 'long')}, {next.timeNote}.</> : 'All exams are over. Everything stays here if you want to review.'}</p>
      </header>
      <ul className="now">
        {step && (
          <li>
            <p>{step.title}<small>{attempts.length ? 'Next in' : 'The first step of'} {topicInfo(suggestion.topic).title}{step.level && `, ${step.group.toLowerCase()}`}</small></p>
            <a className="primary" href={`#/${step.path}`}>{attempts.length ? 'Continue' : 'Start'}</a>
          </li>
        )}
        {due > 0 && (
          <li>
            <p>{due === 1 ? '1 mistake' : `${due} mistakes`} to review<small>You got {due === 1 ? 'it' : 'them'} wrong before</small></p>
            <a className="secondary" href="#/review/today">Review</a>
          </li>
        )}
      </ul>
      <h2>Course plan</h2>
      <ol className="plan">
        {outline.map((info) => {
          const topic = topicContent(info.id)
          if (!topic) return null
          const { parts } = topicProgress(topic, attempts)
          const done = parts.reduce((n, p) => n + p.done, 0)
          const total = parts.reduce((n, p) => n + p.total, 0)
          return (
            <Fragment key={info.id}>
              <li>
                <a href={`#/t/${info.id}`}>
                  <span className="week">{info.confirmTiming ? 'No week yet' : info.weeks}</span>
                  <span><b>{info.title}</b><small>{info.summary}</small></span>
                  <span className="state"><span className="track" aria-hidden="true"><span style={{ width: `${(done / total) * 100}%` }} /></span>{done} of {total}</span>
                </a>
              </li>
              {examsAfter(info.id).map((exam) => <ExamRow key={exam.id} exam={exam} now={now} next={exam === next} />)}
            </Fragment>
          )
        })}
      </ol>
      <p className="fine">The syllabus gives the exam dates, but not what each exam covers. Here each exam covers the topics before it, and the last topic has no week yet. Ask your instructor about both.</p>
      <h2>Also useful</h2>
      <ul className="links">
        <li><a href="#/exam">Grade calculator</a></li>
        <li><a href="#/t/collections/guide">Which collection should I use?</a></li>
        <li><a href="#/diagrams">How to read a class diagram</a></li>
      </ul>
    </>
  )
}
