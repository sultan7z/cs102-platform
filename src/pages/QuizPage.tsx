import { useState } from 'react'
import type { Guide, Question as Q, Topic } from '../../content/types.ts'
import { allQuestions, topicInfo } from '../lib/content.ts'
import { latest } from '../lib/progress.ts'
import { addAttempt, getState } from '../lib/store.ts'
import { Dock, Onward } from '../ui/Layout.tsx'
import { Question } from '../ui/Question.tsx'

/** Questions you got wrong come first, then new ones, then the rest. */
function order(topic: Topic, questions: Q[]) {
  const last = latest(getState().attempts)
  const rank = (id: string) => { const a = last.get(`${topic.id}/${id}`); return !a ? 1 : a.correct ? 2 : 0 }
  return questions.map((q) => ({ q, r: rank(q.id) + Math.random() * 0.5 })).sort((a, b) => a.r - b.r).map((x) => x.q)
}

/** The quiz of a topic, or the one that belongs to its guide. */
export function QuizPage({ topic, guide }: { topic: Topic; guide?: Guide }) {
  const all = guide?.quiz ?? allQuestions(topic)
  const back = `t/${topic.id}${guide ? '/guide' : ''}`
  const [questions, setQuestions] = useState(() => order(topic, all))
  const [at, setAt] = useState(0)
  const [chosen, choose] = useState<number>()
  const [right, setRight] = useState(0)
  const question = questions[at]
  const restart = () => { setQuestions(order(topic, all)); setAt(0); choose(undefined); setRight(0) }
  if (!question) {
    return (
      <>
        <header><h1>{right} of {questions.length} correct</h1><p>{right === questions.length ? 'Every answer was right.' : 'The ones you missed come first next time.'}</p></header>
        <Dock back={back} backLabel={guide?.title}><button type="button" className="secondary" onClick={restart}>Go again</button><Onward topic={topic} path={`t/${topic.id}/${guide ? 'guide' : 'question'}`} /></Dock>
      </>
    )
  }
  const answer = (option: number) => {
    choose(option)
    const correct = option === question.answer
    if (correct) setRight(right + 1)
    addAttempt({ kind: 'question', topic: topic.id, item: question.id, correct, given: String(option) })
  }
  return (
    <>
      <header className="small"><p>{guide?.title ?? `${topicInfo(topic.id).title} quiz,`} {at + 1} of {questions.length}</p></header>
      <Question key={question.id} question={question} chosen={chosen} reveal={chosen !== undefined} onChoose={answer} />
      <Dock back={back} backLabel={guide?.title}>
        <button type="button" className="primary" disabled={chosen === undefined} onClick={() => { choose(undefined); setAt(at + 1); window.scrollTo(0, 0) }}>{at + 1 === questions.length ? 'See the result' : 'Next question'}</button>
      </Dock>
    </>
  )
}
