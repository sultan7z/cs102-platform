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
      <a href={`#/review/${review.key}`}>
        <span>
          <Rich text={titleOf(content)} />
          {clue && <code className="clue" dir="ltr">{clue}</code>}
          <small>{topicInfo(content.topic).title}, {kindName(content.kind)}{misses > 1 && `, missed ${misses} times`}</small>
        </span>
        <small>{wait > 0 ? (wait === 1 ? 'Tomorrow' : `In ${wait} days`) : `Review ${stage + 1} of ${WAITS.length}`}</small>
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
    <>
      <header>
        <h1>Mistakes</h1>
        <p>{all.length ? 'What you got wrong comes back until you know it.' : 'Nothing here. When you get something wrong, it comes back here the next day.'}</p>
      </header>
      {due.length > 0 && (
        <>
          <ul className="now"><li><p>{due.length === 1 ? '1 question' : `${due.length} questions`} to review today</p><a className="primary" href="#/review/today">Start the review</a></li></ul>
          <ul className="rows">{due.map((r) => <Row key={r.key} review={r} today={today} />)}</ul>
        </>
      )}
      {later.length > 0 && (
        <section>
          <h2>{due.length ? 'Later' : 'Nothing to review today'}</h2>
          <ul className="rows">{later.map((r) => <Row key={r.key} review={r} today={today} />)}</ul>
          <p className="fine">You can open these early, but only an answer on the day or after it counts as a review.</p>
        </section>
      )}
      <section>
        <h2>When does a mistake come back?</h2>
        <p>After {WAITS[0]} day, then after {WAITS.slice(1, -1).join(' and ')} and {WAITS.at(-1)} days. A wrong answer starts it again, and after {WAITS.length} right answers it leaves this list. For code, only the last test run of a day counts, so trying things out is free.</p>
      </section>
    </>
  )
}
