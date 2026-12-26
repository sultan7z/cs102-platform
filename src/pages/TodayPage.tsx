import { outline } from '../../content/course.ts'
import { topicContent, topicInfo } from '../lib/content.ts'
import { useT } from '../lib/i18n.tsx'
import { allAssessments, useLearning } from '../lib/learn.ts'
import { partLink } from '../lib/links.ts'
import { daysUntil, topicProgress } from '../lib/progress.ts'
import { planProgress } from '../lib/project.ts'
import { readiness } from '../lib/readiness.ts'
import { titleOf } from '../lib/review.ts'
import { go } from '../lib/router.ts'
import { LENGTHS, placeOf, running } from '../lib/session.ts'
import { recentDays, solvedProblems, streak } from '../lib/stats.ts'
import { DAILY, saveSettings, useStore } from '../lib/store.ts'
import { NextStep } from '../ui/Advice.tsx'
import { itemsOf } from '../lib/content.ts'
import { Grades } from '../ui/Grades.tsx'
import { Icon } from '../ui/Icon.tsx'
import { Parts } from '../ui/Parts.tsx'
import { Line, Program } from '../ui/Program.tsx'
import { BANDS } from '../ui/Readiness.tsx'
import { percent, StandingMark } from '../ui/Standing.tsx'
import { WeekChart } from '../ui/WeekChart.tsx'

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

/** Choosing a time opens the plan of a session. */
function StudyNow() {
  const t = useT()
  const { learning } = useStore()
  const open = running(learning.sessions)
  return (
    <section className="study-now">
      <h2>{t('Study now')}</h2>
      {open && <p>{t('{at} of {total} steps of your last session are done.', { at: placeOf(open), total: open.steps.length })} <a href="#/study/run">{t('Continue it')}</a></p>}
      <p>{t('Choose your time and get a plan with reviews, reading, tracing, bugs and code.')}</p>
      <div className="chips" role="group" aria-label={t('How much time do you have?')}>
        {LENGTHS.map((n) => <button key={n} type="button" onClick={() => { saveSettings({ minutes: n }); go('study') }}>{t.count(n, 'minute')}</button>)}
        <button type="button" onClick={() => go('study')}>{t('Other')}</button>
      </div>
    </section>
  )
}

export function TodayPage() {
  const t = useT()
  const { attempts, settings, drafts, exams } = useStore()
  const learned = useLearning()
  const { next, plan: covers, mastery } = learned
  const now = Date.now()
  const covered = next ? covers.map((id) => topicContent(id)!) : []
  const plan = planProgress(settings.plan)
  const days = next ? daysUntil(next.start, now) : 0
  const week = recentDays(attempts, now)
  const today = week[week.length - 1]
  const goal = settings.daily ?? DAILY.default
  const doneToday = today.right + today.missed
  const code = solvedProblems(attempts, drafts)
  const run = streak(attempts, now)
  const weak = [...mastery.concepts.values()].filter((c) => c.standing === 'weak').sort((a, b) => a.performance! - b.performance!).slice(0, 4)
  const started = attempts.length > 0
  const ready = next && readiness(next, settings.presets[next.id] ?? next, learned, exams, now)
  const all = allAssessments(settings.custom)

  return (
    <div className="board">
      <header className="countdown">
        {next ? (
          <>
            <h1>{days === 0 ? t('{exam} is today', { exam: t(next.title) }) : t('{days} until {exam}', { days: t.count(days, 'day'), exam: t(next.title) })}</h1>
            <p>{t.date(next.start, { weekday: 'long', day: 'numeric', month: 'long' })}{!next.own && <>{t.comma}{t(next.timeNote)}. {t('{n}% of the grade.', { n: next.weight })}</>}</p>
          </>
        ) : <><h1>{t('All assessments are done')}</h1><p>{t('Everything stays here if you want to review.')}</p></>}
      </header>

      <section className="goal" aria-label={t('Goal for today')}>
        <p><b>{doneToday}</b> {t('of {goal} exercises today', { goal })}</p>
        <span className="track" role="img" aria-label={t('{done} of {goal} exercises today', { done: doneToday, goal })}><span style={{ width: `${Math.min(100, (doneToday / goal) * 100)}%` }} /></span>
      </section>

      <div className="board-main">
        <Program label={next ? t('What comes before {exam}', { exam: t(next.title) }) : t('What comes next')}>
          <Line current><NextStep learned={learned} /></Line>
          {covered.map((topic) => {
            const info = topicInfo(topic.id)
            const { parts, completion } = topicProgress(topic, attempts)
            return (
              <Line key={topic.id} number={outline.indexOf(info) + 1}>
                <a className="row-link" href={`#/t/${topic.id}`}>
                  <span className="row-name"><b lang="en" dir="ltr">{info.title}</b><StandingMark standing={mastery.topics.get(topic.id)!.standing} /></span>
                  <Parts parts={parts} />
                  <small>{percent(completion)}</small>
                </a>
              </Line>
            )
          })}
          {next && (
            <Line stop>
              <a className="row-link" href="#/exam"><span className="row-name"><b>{t(next.title)}</b>{ready && ready.confidence !== 'none' && <small>{t('Readiness')}: {t(BANDS[ready.band])}{t.comma}{percent(ready.estimate)}</small>}</span><span>{t.date(next.start, { weekday: 'short', day: 'numeric', month: 'short' })}</span></a>
            </Line>
          )}
        </Program>
        <p className="fine">{t('The bars and the percentage show finished work: lesson, quiz, tracing, bugs and code. The word under a topic says how well you know it so far. Neither is an expected grade.')} <a href="#/skills">{t('See all concepts')}</a>. {next && t("The syllabus doesn't say what each exam covers. This list assumes every topic scheduled before it.")}</p>
        <StudyNow />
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
            <h2>{t('Weak concepts')}</h2>
            <ul className="rows compact">
              {weak.map((c) => <li key={c.concept.id}><a href={`#/skills/${c.concept.id}`}><span><bdi lang="en">{c.concept.title}</bdi><small><bdi lang="en">{topicInfo(c.concept.topic).title}</bdi></small></span><b className="again">{t.count(c.wrong.length, 'mistake')}</b></a></li>)}
            </ul>
          </section>
        )}
        <Recent />
        <section>
          <h2>{t('Assessments')}</h2>
          <ol className="dates">
            {all.map((a) => (
              <li key={a.id} className={daysUntil(a.start, now) < 0 ? 'past' : a === next ? 'next' : ''}>
                <span>{t.date(a.start, { day: 'numeric', month: 'short' })}</span>
                <span><b>{t(a.title)}</b><small>{a.own ? t('Your own') : t(a.timeNote)}</small></span>
                <span>{a.weight > 0 && `${a.weight}%`}</span>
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
