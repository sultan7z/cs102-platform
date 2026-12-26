import { useState } from 'react'
import { topicInfo } from '../lib/content.ts'
import { ERRORS, type ErrorKind } from '../lib/errors.ts'
import { useT } from '../lib/i18n.tsx'
import { useLearning } from '../lib/learn.ts'
import { PART_NAMES } from '../lib/links.ts'
import { riyadhDay } from '../lib/progress.ts'
import { clueOf, conceptsOfReview, HARD_AFTER, HARD_WAITS, repeatedConcepts, titleOf, WAITS, type Review } from '../lib/review.ts'
import { timeOf, weakSpots } from '../lib/stats.ts'
import { Rich } from '../ui/Explain.tsx'
import { Icon } from '../ui/Icon.tsx'

const SHORT = 4
export const REASONS = { mistake: 'A mistake', redo: 'Solved with help', check: 'Still known?' } as const

/** What happened on each day, why an answer was wrong when that is known, and where to learn more. */
function History({ review }: { review: Review }) {
  const t = useT()
  const { content, days, error, reason } = review
  const why = content.kind === 'question' ? content.item.why : undefined
  return (
    <details className="history">
      <summary>{t('What happened')}</summary>
      <ul>
        {days.map((d, i) => <li key={i}><span>{t.date(timeOf(d.day), { day: 'numeric', month: 'short' })}</span><b className={d.right ? 'ok' : 'again'}>{d.right ? t('Right') : t('Wrong')}</b>{d.error && <span>{t(ERRORS[d.error])}</span>}</li>)}
      </ul>
      {reason === 'mistake' && error === 'unknown' && <p className="fine">{t('The app does not know why this answer was wrong, so it does not guess.')}</p>}
      {why && <details className="answer"><summary>{t('Show the explanation, it contains the answer')}</summary><p><Rich text={why[t.lang]} arabic={t.lang === 'ar'} /></p></details>}
      <p>{t('Concepts:')} {conceptsOfReview(review).map((c, i) => <span key={c.id}>{i > 0 && t.comma}<a href={`#/skills/${c.id}`} lang="en"><bdi>{c.title}</bdi></a></span>)}</p>
    </details>
  )
}

function Row({ review, today }: { review: Review; today: number }) {
  const t = useT()
  const { content, due, misses, stage, reason, waits, error } = review
  const wait = due - today
  const clue = clueOf(content)
  return (
    <li>
      <a href={`#/review/${review.key}`}>
        <Icon name={content.kind} />
        <span>
          <span dir="ltr" lang="en" className="row-title"><Rich text={titleOf(content)} /></span>
          {clue && <code className="clue" dir="ltr">{clue}</code>}
          <small><bdi lang="en">{topicInfo(content.topic).title}</bdi>{t.comma}{t(PART_NAMES[content.kind])}. {reason === 'mistake' ? <>{t('Missed {times}', { times: t.count(misses, 'time') })}{error && error !== 'unknown' && <>{t.comma}{t(ERRORS[error])}</>}.</> : <>{t(REASONS[reason])}</>}{review.before && <> {t('Moved before the next assessment.')}</>}</small>
          {reason === 'mistake' && <span className="steps" role="img" aria-label={t('{at} of {total} reviews done', { at: stage, total: waits.length })}>{waits.map((_, i) => <i key={i} className={i < stage ? 'on' : ''} />)}</span>}
        </span>
        <b className={wait <= 0 ? 'due' : ''}>{wait <= 0 ? t('Today') : wait === 1 ? t('Tomorrow') : t('In {days}', { days: t.count(wait, 'day') })}</b>
      </a>
      {review.days.length > 0 && <History review={review} />}
    </li>
  )
}

/** Kinds of the open mistakes, only those that are known. */
function kindsOf(reviews: Review[]) {
  const kinds = new Map<ErrorKind, number>()
  for (const { error } of reviews) if (error) kinds.set(error, (kinds.get(error) ?? 0) + 1)
  return [...kinds].sort((a, b) => b[1] - a[1])
}

export function ReviewPage() {
  const t = useT()
  const { mistakes, queue, resolved } = useLearning()
  const [topic, setTopic] = useState<string>()
  const today = riyadhDay(Date.now())
  const everything = [...queue.today, ...queue.waiting, ...queue.later]
  const only = (all: Review[]) => all.filter((r) => !topic || r.content.topic === topic)
  // Checks of things that went well are not mistakes. Those that are not due yet would only fill the page.
  const later = only(queue.later).filter((r) => r.reason !== 'check')
  const topics = weakSpots(everything.filter((r) => r.reason !== 'check'))
  const repeated = repeatedConcepts(mistakes)
  const kinds = kindsOf(mistakes)
  const rows = (all: Review[]) => <ul className="rows">{all.map((r) => <Row key={`${r.key}${r.concept ?? ''}`} review={r} today={today} />)}</ul>
  /** Only what counts today is shown at full length. */
  const list = (title: string, all: Review[], note?: string) => all.length > 0 && (
    <section>
      <h2>{title}</h2>
      {note && <p className="fine">{note}</p>}
      {rows(note ? all.slice(0, SHORT) : all)}
      {note && all.length > SHORT && <details className="more"><summary>{t('Show {n} more', { n: all.length - SHORT })}</summary>{rows(all.slice(SHORT))}</details>}
    </section>
  )
  return (
    <>
      <header>
        <h1>{t('Mistakes')}</h1>
        <p>{everything.length ? t('Everything you got wrong comes back until you know it.') : t('Nothing here. When you get something wrong, it comes back here the next day.')}</p>
      </header>
      <div className="with-aside">
        <div>
          {queue.today.length > 0 && (
            <section className="call">
              <h2>{t('{exercises} to repeat today', { exercises: t.count(queue.today.length, 'exercise') })}</h2>
              <a className="primary" href="#/review/today">{t('Start the review')}</a>
            </section>
          )}
          {topics.length > 1 && (
            <div className="chips" role="group" aria-label={t('Show one topic')}>
              <button type="button" aria-pressed={!topic} onClick={() => setTopic(undefined)}>{t('All')} <span>{topics.reduce((n, x) => n + x.open, 0)}</span></button>
              {topics.map((x) => <button key={x.topic} type="button" aria-pressed={topic === x.topic} onClick={() => setTopic(x.topic)}><bdi lang="en">{topicInfo(x.topic).title}</bdi> <span>{x.open}</span></button>)}
            </div>
          )}
          {list(t('Today'), only(queue.today))}
          {list(t('Waiting'), only(queue.waiting).filter((r) => r.reason !== 'check'), t('Also due, but too many for one day. The most useful ones are above, and these follow on the next days.'))}
          {list(t('Later'), later, t('You can open these early, but only an answer on the day or after it counts as a review.'))}
          {!everything.length && <a className="secondary" href="#/topics">{t('Choose a topic to practise')}</a>}
          {resolved.length > 0 && (
            <section>
              <h2>{t('Solved mistakes')}</h2>
              <details className="history"><summary>{t('{exercises} came back until they were right', { exercises: t.count(resolved.length, 'exercise') })}</summary>
                <ul>{resolved.slice(0, 30).map((r) => <li key={r.key}><span>{t.date(r.at, { day: 'numeric', month: 'short' })}</span><bdi lang="en">{titleOf(r.content).replaceAll('`', '')}</bdi></li>)}</ul>
              </details>
            </section>
          )}
        </div>
        <aside>
          {repeated.length > 0 && (
            <section>
              <h2>{t('The same concept again')}</h2>
              <p className="fine">{t('Mistakes in two or more different exercises.')}</p>
              <ul className="rows compact">{repeated.slice(0, 5).map(({ concept, reviews }) => <li key={concept.id}><a href={`#/skills/${concept.id}`}><span><bdi lang="en">{concept.title}</bdi></span><b className="again">{t.count(reviews.length, 'mistake')}</b></a></li>)}</ul>
            </section>
          )}
          {kinds.length > 0 && (
            <section>
              <h2>{t('Kinds of mistakes')}</h2>
              <ul className="plain">{kinds.map(([kind, n]) => <li key={kind} className="split"><span>{t(ERRORS[kind])}</span><span>{n}</span></li>)}</ul>
              <p className="fine">{t('Taken from the compiler, the exception or the output. "Unknown" means that these do not say why.')}</p>
            </section>
          )}
          <section>
            <h2>{t('How it works')}</h2>
            <ol className="waits">{WAITS.map((w) => <li key={w}>{t('After {days}', { days: t.count(w, 'day') })}</li>)}</ol>
            <p>{t('A mistake comes back after each of these waits. A wrong answer starts it again. After {n} right answers it leaves the list.', { n: WAITS.length })}</p>
            <p className="fine">{t('After {n} misses the waits get shorter: {days} days. An answer with hints does not move on, and one after a long break can skip a wait.', { n: HARD_AFTER, days: t.list(HARD_WAITS.map(String)) })}</p>
            <p className="fine">{t('For code, only the last test run of a day counts, so trying things out is free.')}</p>
          </section>
        </aside>
      </div>
    </>
  )
}
