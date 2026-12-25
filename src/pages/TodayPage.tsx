import { assessments } from '../../content/course.ts'
import type { Topic } from '../../content/types.ts'
import { topicContent, topicInfo } from '../lib/content.ts'
import { daysUntil, nextAssessment, suggest, topicProgress, type Suggestion } from '../lib/progress.ts'
import { planProgress } from '../lib/project.ts'
import { dueNow, notebook } from '../lib/review.ts'
import { useStore, type Kind } from '../lib/store.ts'
import { Grades } from '../ui/Grades.tsx'

const ACTION: Record<Kind, string> = { lesson: 'Read the lesson', question: 'Take the quiz', trace: 'Trace a program', bug: 'Find a bug', problem: 'Write some code' }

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
  const covers = next ? settings.presets[next.id]?.covers ?? next.covers : []
  const covered = covers.map(topicContent).filter((t): t is Topic => !!t)
  const suggestion = suggest(covered, attempts)
  const plan = planProgress(settings.plan)
  const due = dueNow(notebook(attempts), now).length
  const days = next ? daysUntil(next.start, now) : 0
  return (
    <div className="board">
      <div>
        {next ? (
          <header className="countdown">
            <p className="days"><strong>{days}</strong> {days === 1 ? 'day' : 'days'}</p>
            <h1>{days === 0 ? `${next.title} is today` : `until ${next.title}`}</h1>
            <p>{riyadhDate(next.start, 'long')}, {next.timeNote}</p>
          </header>
        ) : <header><h1>All assessments are done</h1><p>Everything stays here if you want to review.</p></header>}

        {due > 0 ? (
          <section className="suggest">
            <h2>Study this next</h2>
            <p className="topic">{due === 1 ? '1 mistake' : `${due} mistakes`} to review</p>
            <p>You got {due === 1 ? 'this' : 'these'} wrong before, and today is the right day to try again.{suggestion && ` Then go on with ${topicInfo(suggestion.topic).title}.`}</p>
            <a className="primary" href="#/review/today">Start the review</a>
          </section>
        ) : suggestion && next && (
          <section className="suggest">
            <h2>Study this next</h2>
            <p className="topic">{topicInfo(suggestion.topic).title}</p>
            <p>{reasonFor(suggestion, next.title)}</p>
            <a className="primary" href={`#/t/${suggestion.topic}/${suggestion.kind}${suggestion.item && ['trace', 'bug', 'problem'].includes(suggestion.kind) ? `/${suggestion.item}` : ''}`}>{ACTION[suggestion.kind]}</a>
          </section>
        )}

      </div>
      <div>
        {covered.length > 0 && next && (
          <section>
            <h2>Ready for {next.title}?</h2>
            <ul className="bars">
              {covered.map((t) => {
                const percent = Math.round(topicProgress(t, attempts).mastery * 100)
                return (
                  <li key={t.id}>
                    <a href={`#/t/${t.id}`}>
                      <span>{topicInfo(t.id).title}</span><b>{percent}%</b>
                      <span className="track"><span style={{ width: `${percent}%` }} /></span>
                    </a>
                  </li>
                )
              })}
            </ul>
            <p className="fine">The syllabus doesn't say what each exam covers. This list assumes every topic scheduled before it.</p>
          </section>
        )}

        <section>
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

        <section>
          <h2>Course project</h2>
          <p>{plan.done === 0 ? 'Plan it with your team, and check that every OOP idea has its place.' : `${plan.done} of ${plan.total} points answered or checked.`}</p>
          <a className="secondary" href="#/project">{plan.done === 0 ? 'Start planning' : 'Open the plan'}</a>
        </section>
      </div>
      <Grades />
    </div>
  )
}
