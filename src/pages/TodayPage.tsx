import { assessments, outline } from '../../content/course.ts'
import type { Topic } from '../../content/types.ts'
import { topicContent, topicInfo } from '../lib/content.ts'
import { useT, type T } from '../lib/i18n.tsx'
import { ACTIONS, partLink } from '../lib/links.ts'
import { daysUntil, nextAssessment, suggest, topicProgress, type Suggestion } from '../lib/progress.ts'
import { planProgress } from '../lib/project.ts'
import { dueNow, notebook, titleOf } from '../lib/review.ts'
import { recentDays, solvedProblems, streak, weakSpots } from '../lib/stats.ts'
import { DAILY, useStore } from '../lib/store.ts'
import { itemsOf } from '../lib/content.ts'
import { Grades } from '../ui/Grades.tsx'
import { Icon } from '../ui/Icon.tsx'
import { Parts } from '../ui/Parts.tsx'
import { Line, Program } from '../ui/Program.tsx'
import { WeekChart } from '../ui/WeekChart.tsx'

const reasonFor = (t: T, s: Suggestion, exam: string) => ({
  start: t("You haven't started this topic, and {exam} may cover it.", { exam }),
  continue: t("You're {n}% through it. Finish it before moving on.", { n: Math.round(s.mastery * 100) }),
  weakest: t("At {n}%, it's your least finished topic for {exam}.", { n: Math.round(s.mastery * 100), exam }),
})[s.reason]

function Recent() {
  const t = useT()
  const { attempts } = useStore()
  const rows = attempts.filter((a) => a.kind !== 'lesson').slice(-5).reverse().flatMap((a) => {
    const topic = topicContent(a.topic)
    const content = topic && itemsOf(topic).find((i) => i.kind === a.kind && i.item.id === a.item)
    return content ? [{ a, content }] : []
  })
  if (!rows.length) return null
  return (
    <section>
      <h2>{t('Last answers')}</h2>
      <ul className="rows compact">
        {rows.map(({ a, content }, i) => (
          <li key={i}>
            <a href={partLink(a.topic, a.kind, a.item)}>
              <Icon name={a.kind} />
              <span><bdi lang="en">{titleOf(content).replaceAll('`', '')}</bdi><small><bdi lang="en">{topicInfo(a.topic).title}</bdi></small></span>
              <b className={a.correct ? 'ok' : 'again'}>{a.correct ? t('Right') : t('Try again')}</b>
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function TodayPage() {
  const t = useT()
  const { attempts, settings, drafts } = useStore()
  const now = Date.now()
  const next = nextAssessment(assessments, now)
  const covers = next ? settings.presets[next.id]?.covers ?? next.covers : []
  const covered = outline.filter((o) => covers.includes(o.id)).map((o) => topicContent(o.id)).filter((x): x is Topic => !!x)
  const suggestion = suggest(covered, attempts)
  const plan = planProgress(settings.plan)
  const reviews = notebook(attempts)
  const due = dueNow(reviews, now).length
  const days = next ? daysUntil(next.start, now) : 0
  const week = recentDays(attempts, now)
  const today = week[week.length - 1]
  const goal = settings.daily ?? DAILY.default
  const doneToday = today.right + today.missed
  const code = solvedProblems(attempts, drafts)
  const run = streak(attempts, now)
  const weak = weakSpots(reviews).slice(0, 3)
  const started = attempts.length > 0

  return (
    <div className="board">
      <header className="countdown">
        {next ? (
          <>
            <h1>{days === 0 ? t('{exam} is today', { exam: t(next.title) }) : t('{days} until {exam}', { days: t.count(days, 'day'), exam: t(next.title) })}</h1>
            <p>{t.date(next.start, { weekday: 'long', day: 'numeric', month: 'long' })}{t.comma}{t(next.timeNote)}. {t('{n}% of the grade.', { n: next.weight })}</p>
          </>
        ) : <><h1>{t('All assessments are done')}</h1><p>{t('Everything stays here if you want to review.')}</p></>}
      </header>

      <section className="goal" aria-label={t('Goal for today')}>
        <p><b>{doneToday}</b> {t('of {goal} exercises today', { goal })}</p>
        <span className="track" role="img" aria-label={t('{done} of {goal} exercises today', { done: doneToday, goal })}><span style={{ width: `${Math.min(100, (doneToday / goal) * 100)}%` }} /></span>
      </section>

      <div className="board-main">
        <Program label={next ? t('What comes before {exam}', { exam: t(next.title) }) : t('What comes next')}>
          {due > 0 && (
            <Line current>
              <h2>{t('Review {mistakes}', { mistakes: t.count(due, 'mistake') })}</h2>
              <p>{t('You got these wrong before, and today is the right day to try again.')}</p>
              <a className="primary" href="#/review/today">{t('Start the review')}</a>
            </Line>
          )}
          {covered.map((topic) => {
            const info = topicInfo(topic.id)
            const { parts, completion } = topicProgress(topic, attempts)
            const here = suggestion?.topic === topic.id
            const link = here ? partLink(topic.id, suggestion.kind, suggestion.item) : ''
            return (
              <Line key={topic.id} number={outline.indexOf(info) + 1} current={here && !due}>
                <a className="row-link" href={`#/t/${topic.id}`}>
                  <b lang="en" dir="ltr">{info.title}</b>
                  <Parts parts={parts} />
                  <small>{Math.round(completion * 100)}%</small>
                </a>
                {here && next && (due
                  ? <p className="then">{t('After that')}: <a href={link}>{t(ACTIONS[suggestion.kind])}</a></p>
                  : <><p>{reasonFor(t, suggestion, t(next.title))}</p><a className="primary" href={link}>{t(ACTIONS[suggestion.kind])}</a></>)}
              </Line>
            )
          })}
          {next && (
            <Line stop>
              <a className="row-link" href="#/exam"><b>{t(next.title)}</b><span>{t.date(next.start, { weekday: 'short', day: 'numeric', month: 'short' })}</span></a>
            </Line>
          )}
        </Program>
        <p className="fine">{t('The bars show lesson, quiz, tracing, bugs and code. The percentage counts finished work. It is not an expected grade.')} {next && t("The syllabus doesn't say what each exam covers. This list assumes every topic scheduled before it.")}</p>
      </div>

      <aside className="board-side">
        <section>
          <h2>{t('Last 7 days')}</h2>
          {started ? <WeekChart days={week} /> : <p className="empty">{t('Your answers appear here after the first exercise.')}</p>}
          {started && (
            <dl className="facts">
              <div><dt>{t('Days in a row')}</dt><dd>{run}</dd></div>
              <div><dt>{t('Code problems solved')}</dt><dd>{code.solved}</dd></div>
              {code.solved > 0 && <div><dt>{t('Solved before seeing the solution')}</dt><dd>{t('{at} of {total}', { at: code.alone, total: code.solved })}</dd></div>}
            </dl>
          )}
        </section>
        {weak.length > 0 && (
          <section>
            <h2>{t('Most open mistakes')}</h2>
            <ul className="rows compact">
              {weak.map((w) => <li key={w.topic}><a href={`#/t/${w.topic}`}><span lang="en" dir="ltr">{topicInfo(w.topic).title}</span><b className="again">{t.count(w.open, 'mistake')}</b></a></li>)}
            </ul>
          </section>
        )}
        <Recent />
        <section>
          <h2>{t('Assessments')}</h2>
          <ol className="dates">
            {assessments.map((a) => (
              <li key={a.id} className={daysUntil(a.start, now) < 0 ? 'past' : a === next ? 'next' : ''}>
                <span>{t.date(a.start, { day: 'numeric', month: 'short' })}</span>
                <span><b>{t(a.title)}</b><small>{t(a.timeNote)}</small></span>
                <span>{a.weight}%</span>
              </li>
            ))}
          </ol>
        </section>
        <section>
          <h2>{t('Course project')}</h2>
          <p>{plan.done === 0 ? t('Plan it with your team, and check that every OOP idea has its place.') : t('{done} of {total} points answered or checked.', { done: plan.done, total: plan.total })}</p>
          <a className="secondary" href="#/project">{plan.done === 0 ? t('Start planning') : t('Open the plan')}</a>
        </section>
      </aside>
      <Grades />
    </div>
  )
}
