import { assessments } from '../../content/course.ts'
import type { Topic } from '../../content/types.ts'
import { topicContent, topicInfo } from '../lib/content.ts'
import { daysUntil, nextAssessment, suggest, topicProgress, type Suggestion } from '../lib/progress.ts'
import { planProgress } from '../lib/project.ts'
import { dueNow, notebook } from '../lib/review.ts'
import { useStore, type Kind } from '../lib/store.ts'
import { Grades } from '../ui/Grades.tsx'
import { Icon, KindBar, Legend, lookOf, Tile } from '../ui/Kind.tsx'

const ACTION: Record<Kind, string> = { lesson: 'Read the lesson', question: 'Take the quiz', trace: 'Trace a program', bug: 'Find a bug', problem: 'Write some code' }

const riyadhDate = (iso: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Riyadh', ...options }).format(new Date(iso))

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
    <div className="today">
      {next ? (
        <header className="countdown">
          <p className={days ? 'days' : 'days word'}>{days || 'Today'}</p>
          <div>
            <h1>{days === 0 ? next.title : `${days === 1 ? 'day' : 'days'} until ${next.title}`}</h1>
            <p>{riyadhDate(next.start, { weekday: 'long', day: 'numeric', month: 'long' })}, {next.timeNote}</p>
          </div>
        </header>
      ) : <header className="countdown"><div><h1>All assessments are done</h1><p>Everything stays here if you want to review.</p></div></header>}

      {due > 0 ? (
        <section className="next-up">
          <Tile name="mistakes" />
          <h2>Study this next</h2>
          <p className="what">{due === 1 ? '1 mistake' : `${due} mistakes`} to review</p>
          <p>You got {due === 1 ? 'this' : 'these'} wrong before, and today is the right day to try again.{suggestion && ` Then go on with ${topicInfo(suggestion.topic).title}.`}</p>
          <a className="primary" href="#/review/today">Start the review<Icon name="arrow" /></a>
        </section>
      ) : suggestion && next && (
        <section className="next-up">
          <Tile name={suggestion.kind === 'question' ? 'quiz' : suggestion.kind} look={lookOf(suggestion.kind)} />
          <h2>Study this next</h2>
          <p className="what">{topicInfo(suggestion.topic).title}</p>
          <p>{reasonFor(suggestion, next.title)}</p>
          <a className="primary" href={`#/t/${suggestion.topic}/${suggestion.kind}${suggestion.item && ['trace', 'bug', 'problem'].includes(suggestion.kind) ? `/${suggestion.item}` : ''}`}>{ACTION[suggestion.kind]}<Icon name="arrow" /></a>
        </section>
      )}

      {covered.length > 0 && next && (
        <section className="card ready">
          <h2>Ready for {next.title}?</h2>
          <ul>
            {covered.map((t) => {
              const { parts, mastery } = topicProgress(t, attempts)
              return <li key={t.id}><a href={`#/t/${t.id}`}><span>{topicInfo(t.id).title}</span><b>{Math.round(mastery * 100)}%</b><KindBar parts={parts} /></a></li>
            })}
          </ul>
          <Legend />
          <p className="fine">The syllabus doesn't say what each exam covers. This list assumes every topic scheduled before it.</p>
        </section>
      )}

      <section className="agenda">
        <h2>Assessments</h2>
        <ol>
          {assessments.map((a) => (
            <li key={a.id} className={daysUntil(a.start, now) < 0 ? 'past' : a === next ? 'next' : ''}>
              <span className="day"><b>{riyadhDate(a.start, { day: 'numeric' })}</b>{riyadhDate(a.start, { month: 'short' })}</span>
              <span><b>{a.title}</b><small>{riyadhDate(a.start, { weekday: 'long' })}, {a.timeNote}</small></span>
              <span className="weight">{a.weight}%</span>
            </li>
          ))}
        </ol>
      </section>

      <Grades />

      <section className="card project">
        <Tile name="project" />
        <h2>Course project</h2>
        <p>{plan.done === 0 ? 'Plan it with your team, and check that every OOP idea has its place.' : `${plan.done} of ${plan.total} points answered or checked.`}</p>
        <a className="secondary" href="#/project">{plan.done === 0 ? 'Start planning' : 'Open the plan'}</a>
      </section>
    </div>
  )
}
