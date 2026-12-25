import { useState } from 'react'
import { topicInfo } from '../lib/content.ts'
import { useT } from '../lib/i18n.tsx'
import { PART_NAMES } from '../lib/links.ts'
import { riyadhDay } from '../lib/progress.ts'
import { clueOf, dueNow, notebook, titleOf, WAITS, type Review } from '../lib/review.ts'
import { weakSpots } from '../lib/stats.ts'
import { useStore } from '../lib/store.ts'
import { Rich } from '../ui/Explain.tsx'
import { Icon } from '../ui/Icon.tsx'

function Row({ review, today }: { review: Review; today: number }) {
  const t = useT()
  const { content, due, misses, stage } = review
  const wait = due - today
  const clue = clueOf(content)
  return (
    <li>
      <a href={`#/review/${review.key}`}>
        <Icon name={content.kind} />
        <span>
          <span dir="ltr" lang="en" className="row-title"><Rich text={titleOf(content)} /></span>
          {clue && <code className="clue" dir="ltr">{clue}</code>}
          <small><bdi lang="en">{topicInfo(content.topic).title}</bdi>{t.comma}{t(PART_NAMES[content.kind])}. {t('Missed {times}', { times: t.count(misses, 'time') })}.</small>
          <span className="steps" role="img" aria-label={t('{at} of {total} reviews done', { at: stage, total: WAITS.length })}>{WAITS.map((_, i) => <i key={i} className={i < stage ? 'on' : ''} />)}</span>
        </span>
        <b className={wait <= 0 ? 'due' : ''}>{wait <= 0 ? t('Today') : wait === 1 ? t('Tomorrow') : t('In {days}', { days: t.count(wait, 'day') })}</b>
      </a>
    </li>
  )
}

export function ReviewPage() {
  const t = useT()
  const { attempts } = useStore()
  const [topic, setTopic] = useState<string>()
  const now = Date.now()
  const today = riyadhDay(now)
  const all = notebook(attempts)
  const dueAll = dueNow(all, now)
  const shown = topic ? all.filter((r) => r.content.topic === topic) : all
  const due = dueNow(shown, now)
  const later = shown.slice(due.length)
  const topics = weakSpots(all)
  return (
    <>
      <header>
        <h1>{t('Mistakes')}</h1>
        <p>{all.length ? t('Everything you got wrong comes back until you know it.') : t('Nothing here. When you get something wrong, it comes back here the next day.')}</p>
      </header>
      <div className="with-aside">
        <div>
          {dueAll.length > 0 && (
            <section className="call">
              <h2>{t('{mistakes} to review today', { mistakes: t.count(dueAll.length, 'mistake') })}</h2>
              <a className="primary" href="#/review/today">{t('Start the review')}</a>
            </section>
          )}
          {topics.length > 1 && (
            <div className="chips" role="group" aria-label={t('Show one topic')}>
              <button type="button" aria-pressed={!topic} onClick={() => setTopic(undefined)}>{t('All')} <span>{all.length}</span></button>
              {topics.map((x) => <button key={x.topic} type="button" aria-pressed={topic === x.topic} onClick={() => setTopic(x.topic)}><bdi lang="en">{topicInfo(x.topic).title}</bdi> <span>{x.open}</span></button>)}
            </div>
          )}
          {due.length > 0 && <section><h2>{t('Today')}</h2><ul className="rows">{due.map((r) => <Row key={r.key} review={r} today={today} />)}</ul></section>}
          {later.length > 0 && (
            <section>
              <h2>{t('Later')}</h2>
              <ul className="rows">{later.map((r) => <Row key={r.key} review={r} today={today} />)}</ul>
              <p className="fine">{t('You can open these early, but only an answer on the day or after it counts as a review.')}</p>
            </section>
          )}
          {!all.length && <a className="secondary" href="#/topics">{t('Choose a topic to practise')}</a>}
        </div>
        <aside>
          <section>
            <h2>{t('How it works')}</h2>
            <ol className="waits">{WAITS.map((w) => <li key={w}>{t('After {days}', { days: t.count(w, 'day') })}</li>)}</ol>
            <p>{t('A mistake comes back after each of these waits. A wrong answer starts it again. After {n} right answers it leaves the list.', { n: WAITS.length })}</p>
            <p className="fine">{t('For code, only the last test run of a day counts, so trying things out is free.')}</p>
          </section>
        </aside>
      </div>
    </>
  )
}
