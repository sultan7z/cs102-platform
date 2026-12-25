import { topicInfo } from '../lib/content.ts'
import { KINDS } from '../lib/exam.ts'
import { riyadhDay } from '../lib/progress.ts'
import { clueOf, dueNow, notebook, titleOf, WAITS, type Review } from '../lib/review.ts'
import { useStore } from '../lib/store.ts'
import { Rich } from '../ui/Explain.tsx'

const kindName = (kind: string) => KINDS.find(([, k]) => k === kind)![2].toLowerCase()

function Row({ review, today }: { review: Review; today: number }) {
  const { content, due, misses, stage } = review
  const wait = due - today
  const clue = clueOf(content)
  return (
    <li>
      <a href={`#/review/${review.key}`} className={wait <= 0 ? 'wrong' : 'open'}>
        <span>
          <Rich text={titleOf(content)} />
          {clue && <code className="clue" dir="ltr">{clue}</code>}
          <small>{topicInfo(content.topic).title}, {kindName(content.kind)}. Missed {misses === 1 ? 'once' : `${misses} times`}.</small>
        </span>
        <b><span className="cells" role="img" aria-label={`${stage} of ${WAITS.length} reviews done`}><span>{WAITS.map((_, i) => <i key={i} className={i < stage ? 'right' : 'open'} />)}</span></span>{wait > 0 && (wait === 1 ? 'Tomorrow' : `In ${wait} days`)}</b>
      </a>
    </li>
  )
}

export function ReviewPage() {
  const { attempts } = useStore()
  const now = Date.now()
  const today = riyadhDay(now)
  const all = notebook(attempts)
  const due = dueNow(all, now)
  const later = all.slice(due.length)
  return (
    <div className="aside-left">
      <div>
        <header>
          <h1>Mistakes</h1>
          <p>{all.length ? 'Everything you got wrong comes back until you know it.' : 'Nothing here. When you get something wrong, it comes back here the next day.'}</p>
        </header>
        {due.length > 0 && (
          <section className="suggest">
            <h2>To review today</h2>
            <p className="topic">{due.length === 1 ? '1 mistake' : `${due.length} mistakes`}</p>
            <a className="primary" href="#/review/today">Start the review</a>
          </section>
        )}
        <section>
          <h2>Four reviews each</h2>
          <ol className="waits">
            {WAITS.map((days, i) => <li key={days}><b>{all.filter((r) => r.stage === i).length}</b><span>after {days} {days === 1 ? 'day' : 'days'}</span></li>)}
          </ol>
          <p>The numbers show how many mistakes wait at each step. A right answer moves one on, and a wrong one starts it again. After {WAITS.length} right answers it leaves the list.</p>
          <p className="fine">For code, only the last test run of a day counts, so trying things out is free.</p>
        </section>
      </div>
      <div>
        {due.length > 0 && <section><h2>Today</h2><ul className="items">{due.map((r) => <Row key={r.key} review={r} today={today} />)}</ul></section>}
        {later.length > 0 && (
          <section>
            <h2>{due.length ? 'Later' : 'Nothing to review today'}</h2>
            <ul className="items">{later.map((r) => <Row key={r.key} review={r} today={today} />)}</ul>
            <p className="fine">You can open these early, but only an answer on the day or after it counts as a review.</p>
          </section>
        )}
      </div>
    </div>
  )
}
