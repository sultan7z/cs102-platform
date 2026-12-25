import { assessments } from '../../content/course.ts'
import { topicInfo } from '../lib/content.ts'
import { daysUntil, nextAssessment, pathOf, planFor, statuses, topicProgress, type Suggestion } from '../lib/progress.ts'
import { planProgress } from '../lib/project.ts'
import { dueNow, notebook } from '../lib/review.ts'
import { useStore, type Kind } from '../lib/store.ts'
import { Cells } from '../ui/Cells.tsx'
import { Grades } from '../ui/Grades.tsx'
import { Semester } from '../ui/Semester.tsx'

export const ACTION: Record<Kind, string> = { lesson: 'Read the lesson', question: 'Take the quiz', trace: 'Trace a program', bug: 'Find a bug', problem: 'Write some code' }

const riyadhDate = (iso: string, style: 'long' | 'short') =>
  new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Riyadh', weekday: style, day: 'numeric', month: style }).format(new Date(iso))

const reasonFor = (s: Suggestion, exam: string) => ({
  start: `You haven't started this topic, and ${exam} may cover it.`,
  continue: `You're ${Math.round(s.mastery * 100)}% through it. Finish it before moving on.`,
  weakest: `At ${Math.round(s.mastery * 100)}%, it's your weakest topic for ${exam}.`,
})[s.reason]

export function TodayPage() {
  const { attempts, settings } = useStore()
  const now = Date.now()
  const next = nextAssessment(assessments, now)
  const { covered, suggestion } = planFor(next, settings.presets, attempts)
  const plan = planProgress(settings.plan)
  const due = dueNow(notebook(attempts), now).length
  const days = next ? daysUntil(next.start, now) : 0
  return (
    <>
      <div className="hero">
        {next ? (
          <header className="countdown">
            <p className="days"><strong>{days}</strong> {days === 1 ? 'day' : 'days'}</p>
            <h1>{days === 0 ? `${next.title} is today` : `until ${next.title}`}</h1>
            <p>{riyadhDate(next.start, 'long')}, {next.timeNote}</p>
          </header>
        ) : <header><h1>All assessments are done</h1><p>Everything stays here if you want to review.</p></header>}
        <Semester now={now} />
      </div>

      <div className="board">
        <div>
          {due > 0 && (
            <section className="suggest">
              <h2>Study this next</h2>
              <p className="topic">{due === 1 ? '1 mistake' : `${due} mistakes`} to review</p>
              <p>You got {due === 1 ? 'this' : 'these'} wrong before, and today is the right day to try again.</p>
              <a className="primary" href="#/review/today">Start the review</a>
              {suggestion && <p className="then">Then go on with <a href={`#/${pathOf(suggestion)}`}>{topicInfo(suggestion.topic).title}</a>.</p>}
            </section>
          )}
          {!due && suggestion && next && (
            <section className="suggest">
              <h2>Study this next</h2>
              <p className="topic">{topicInfo(suggestion.topic).title}</p>
              <p>{reasonFor(suggestion, next.title)}</p>
              <a className="primary" href={`#/${pathOf(suggestion)}`}>{ACTION[suggestion.kind]}</a>
            </section>
          )}
          <section>
            <h2>Course project</h2>
            <p>{plan.done === 0 ? 'Plan it with your team, and check that every OOP idea has its place.' : `${plan.done} of ${plan.total} points answered or checked.`}</p>
            <a className="secondary" href="#/project">{plan.done === 0 ? 'Start planning' : 'Open the plan'}</a>
          </section>
        </div>
        <div>
          {covered.length > 0 && next && (
            <section>
              <h2>Ready for {next.title}?</h2>
              <ul className="ready">
                {covered.map((t) => (
                  <li key={t.id}>
                    <a href={`#/t/${t.id}`}>
                      <span>{topicInfo(t.id).title}</span><b>{Math.round(topicProgress(t, attempts).mastery * 100)}%</b>
                      <Cells groups={statuses(t, attempts)} />
                    </a>
                  </li>
                ))}
              </ul>
              <p className="fine">Each cell is one item: lesson, quiz, tracing, bugs and code. The syllabus doesn't say what each exam covers, so this list assumes every topic scheduled before it.</p>
            </section>
          )}
          <section className="narrow-only">
            <h2>Assessments</h2>
            <ol className="dates">
              {assessments.map((a) => (
                <li key={a.id} className={daysUntil(a.start, now) < 0 ? 'past' : a === next ? 'next' : ''}>
                  <span>{riyadhDate(a.start, 'short')}</span>
                  <span><b>{a.title}</b><small>{a.timeNote}</small></span>
                  <span>{a.weight}%</span>
                </li>
              ))}
            </ol>
          </section>
        </div>
        <Grades />
      </div>
    </>
  )
}
