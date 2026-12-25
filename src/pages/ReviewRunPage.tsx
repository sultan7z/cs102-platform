import { useState } from 'react'
import { topicContent, topicInfo, type Item } from '../lib/content.ts'
import { go } from '../lib/router.ts'
import { dueNow, notebook } from '../lib/review.ts'
import { addAttempt, getState } from '../lib/store.ts'
import { Dock, type Flow } from '../ui/Layout.tsx'
import { Question } from '../ui/Question.tsx'
import { BugPage } from './BugPage.tsx'
import { ProblemPage } from './ProblemPage.tsx'
import { TracePage } from './TracePage.tsx'

function QuestionReview({ content, flow }: { content: Extract<Item, { kind: 'question' }>; flow: Flow }) {
  const { item: question, topic } = content
  const [chosen, choose] = useState<number>()
  const answer = (option: number) => {
    choose(option)
    addAttempt({ kind: 'question', topic, item: question.id, correct: option === question.answer, given: String(option) })
  }
  return (
    <>
      <header className="small"><p>{topicInfo(topic).title}</p></header>
      <Question question={question} chosen={chosen} reveal={chosen !== undefined} onChoose={answer} />
      <Dock back={flow.back} backLabel="Mistakes"><button type="button" className="primary" disabled={chosen === undefined} onClick={flow.next}>{flow.label}</button></Dock>
    </>
  )
}

/** Goes through the items that were due when the page opened, or through one item from the list. */
export function ReviewRunPage({ path }: { path: string }) {
  const [queue] = useState(() => {
    const all = notebook(getState().attempts)
    const solved = new Set(getState().attempts.filter((a) => a.correct).map((a) => `${a.topic}/${a.kind}/${a.item}`))
    /** A problem solved before starts from an empty file again. An unsolved one keeps your code. */
    return (path === 'today' ? dueNow(all, Date.now()) : all.filter((r) => r.key === path))
      .map((r) => ({ content: r.content, draft: solved.has(r.key) ? `review/${r.key}/${r.misses}-${r.stage}` : undefined }))
  })
  const [at, setAt] = useState(0)
  const review = queue[at]
  if (!review) {
    return (
      <>
        <header><h1>{queue.length ? 'Review done' : 'Nothing to review'}</h1><p>{queue.length > 0 && 'What you got right comes back later. What you got wrong comes back tomorrow.'}</p></header>
        <Dock back="review" backLabel="Mistakes"><a className="primary" href="#/">Back to today</a></Dock>
      </>
    )
  }
  const { content, draft } = review
  const last = at + 1 === queue.length
  const flow: Flow = {
    back: 'review',
    label: last ? 'Finish' : `Next, ${at + 2} of ${queue.length}`,
    next: () => { if (path === 'today') setAt(at + 1); else go('review'); window.scrollTo(0, 0) },
    draft,
  }
  const topic = topicContent(content.topic)!
  const props = { topic, id: content.item.id, flow }
  if (content.kind === 'trace') return <TracePage {...props} key={at} />
  if (content.kind === 'bug') return <BugPage {...props} key={at} />
  if (content.kind === 'problem') return <ProblemPage {...props} key={at} />
  return <QuestionReview key={at} content={content} flow={flow} />
}
