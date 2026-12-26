import { useState } from 'react'
import { conceptById } from '../lib/concepts.ts'
import { topicInfo } from '../lib/content.ts'
import { useT, type T } from '../lib/i18n.tsx'
import type { Learned } from '../lib/learn.ts'
import { LEVELS } from '../lib/links.ts'
import { riyadhDay } from '../lib/progress.ts'
import { objective, type Recommendation } from '../lib/recommend.ts'
import { getState, saveLearning } from '../lib/store.ts'
import { Rich } from './Explain.tsx'

export const ADVICE = {
  lesson: 'Read the lesson', question: 'Answer the question', trace: 'Trace a program', bug: 'Find the wrong line', problem: 'Solve it alone',
  section: 'Read this part again', review: 'Start the review', exam: 'Choose a practice exam',
} as const

const percent = (n: number) => Math.round(n * 100)

/** One or two sentences with the numbers of the student. They say what was counted, never what somebody thinks or is. */
export function reasonOf(t: T, r: Recommendation): string {
  const w = r.why
  const concept = r.concept ? conceptById.get(r.concept)!.title : ''
  const topic = r.topic ? topicInfo(r.topic).title : ''
  switch (w.id) {
    case 'review': return w.overdue > 0 ? t('The oldest one has been waiting for {days}. Repeating at the right time is what makes it stay.', { days: t.count(w.overdue, 'day') }) : t('Today is the right day to try these again. Repeating at the right time is what makes it stay.')
    case 'prerequisite': return t('{topic} builds on this, and so far {right} of {tried} exercises about it are right. Refresh it first.', { topic: topicInfo(w.for).title, right: w.right, tried: w.tried })
    case 'weak': return w.missed > 0 ? t('{right} of {tried} exercises about it are right at the last try. One more, with the explanation, before you go on.', { right: w.right, tried: w.tried }) : t('You needed a lot of help with this one. Try an exercise about it by yourself.')
    case 'code': return w.tried === 0 ? t("Your answers in {topic} are {n}% right, but you haven't written any code for it yet. Reading code and writing it are different skills.", { topic, n: percent(w.quality) }) : t('Your answers in {topic} are {n}% right, but only {alone} of {tried} code problems were solved without help.', { topic, n: percent(w.quality), alone: w.alone, tried: w.tried })
    case 'helped': return t('You solved {n} code problems in {topic} with many hints or after the solution. Now try one from an empty file, without help.', { n: w.helped, topic })
    case 'forgotten': return t('You knew this before, but the answers after a pause were often wrong. A short refresher brings it back.')
    case 'check': return t('You got this right {days} ago. One quick question shows whether it is still there.', { days: t.count(w.days, 'day') })
    case 'first': return t('A good place to begin. Everything after it builds on this topic, and you can still open any other topic.')
    case 'start': return t("You haven't read this lesson yet, and it comes next in the course.")
    case 'continue': return t('You are working on {topic}. This kind of exercise has {done} of {total} done, the least of all.', { topic, done: w.done, total: w.total })
    case 'condition': return w.need === 'evidence' ? t('Everything else in {topic} is tried, but there are too few answers about this concept. One more helps.', { topic })
      : w.need === 'alone' ? t('Everything in {topic} is tried, but too little code was solved without help. Solve one again from an empty file.', { topic })
        : t('Everything in {topic} is tried and {n}% of it is shown. This concept has the most room left.', { topic, n: percent(w.value) })
    case 'mixed': return t('{days} left. A timed exam with mixed topics shows what a single topic can not show.', { days: t.count(w.days, 'day') })
    case 'deepen': return t('Nothing is urgent. {concept} has the most room left, so practise it once more.', { concept })
  }
}

/** Short facts under a recommendation. */
function Facts({ r }: { r: Recommendation }) {
  const t = useT()
  return (
    <p className="advice-facts">
      <span>{t('About {time}', { time: t.count(r.minutes, 'minute') })}</span>
      {r.level && <span>{t(LEVELS[r.level])}</span>}
      {r.topic && <span><bdi lang="en">{topicInfo(r.topic).title}</bdi></span>}
    </p>
  )
}

export function AdviceTitle({ r }: { r: Recommendation }) {
  const t = useT()
  if (r.kind === 'review') return <>{t('Repeat {exercises}', { exercises: t.count((r.why as { count: number }).count, 'exercise') })}</>
  if (r.kind === 'exam') return <>{t('Take a practice exam')}</>
  if (r.kind === 'lesson') return <bdi lang="en">{topicInfo(r.topic!).title}</bdi>
  return <bdi lang="en">{conceptById.get(r.concept!)!.title}</bdi>
}

/** The next step, why it is this one, and a way to say no. */
export function NextStep({ learned }: { learned: Learned }) {
  const t = useT()
  const [more, setMore] = useState(false)
  const [first, ...others] = learned.advice
  const skip = (r: Recommendation) => saveLearning({ skipped: { ...getState().learning.skipped, [r.id]: riyadhDay(Date.now()) } })
  if (!first) return <><h2>{t('Nothing to recommend right now')}</h2><p>{t('Choose any topic below, or practise a mixed exam.')}</p></>
  const goal = first.kind !== 'lesson' && objective(first)
  return (
    <>
      <h2><AdviceTitle r={first} /></h2>
      <p>{reasonOf(t, first)}</p>
      {goal && <p className="advice-goal">{t('Goal:')} <Rich text={goal[t.lang]} arabic={t.lang === 'ar'} /></p>}
      <Facts r={first} />
      <div className="advice-actions">
        <a className="primary" href={first.link}>{t(ADVICE[first.kind])}</a>
        <button type="button" className="link" onClick={() => skip(first)}>{t('Not today, show something else')}</button>
      </div>
      {others.length > 0 && (
        <details className="advice-more" open={more} onToggle={(e) => setMore(e.currentTarget.open)}>
          <summary>{t('Other good next steps')}</summary>
          <ul className="rows compact">{others.slice(0, 4).map((r) => <li key={r.id}><a href={r.link}><span><AdviceTitle r={r} /><small>{reasonOf(t, r)}</small></span><b>{t.count(r.minutes, 'minute')}</b></a></li>)}</ul>
        </details>
      )}
    </>
  )
}

