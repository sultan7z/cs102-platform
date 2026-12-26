import { useEffect, useState } from 'react'
import type { Guide, Question as Q, Topic } from '../../content/types.ts'
import { allQuestions, topicInfo, type Item } from '../lib/content.ts'
import { useT } from '../lib/i18n.tsx'
import { latest } from '../lib/progress.ts'
import { record, startExercise } from '../lib/record.ts'
import { go } from '../lib/router.ts'
import { getState } from '../lib/store.ts'
import { Dock } from '../ui/Layout.tsx'
import { Question } from '../ui/Question.tsx'
import { QuestionReview } from './ReviewRunPage.tsx'

/** Questions you got wrong come first, then new ones, then the rest. */
function order(topic: Topic, questions: Q[]) {
  const last = latest(getState().attempts)
  const rank = (id: string) => { const a = last.get(`${topic.id}/${id}`); return !a ? 1 : a.correct ? 2 : 0 }
  return questions.map((q) => ({ q, r: rank(q.id) + Math.random() * 0.5 })).sort((a, b) => a.r - b.r).map((x) => x.q)
}

/** Exactly one question, from the quiz, the lesson or the guide of a topic. After it the quiz goes on as usual. */
export function QuestionPage({ topic, content }: { topic: Topic; content: Extract<Item, { kind: 'question' }> }) {
  const t = useT()
  const guide = topic.guide?.quiz.some((q) => q.id === content.item.id)
  const flow = { back: `t/${topic.id}${guide ? '/guide' : ''}`, label: t('More questions'), next: () => go(`t/${topic.id}/${guide ? 'guide/quiz' : 'question'}`) }
  return <QuestionReview content={content} flow={flow} />
}

/** The quiz of a topic, or the one that belongs to its guide. */
export function QuizPage({ topic, guide }: { topic: Topic; guide?: Guide }) {
  const t = useT()
  const all = guide?.quiz ?? allQuestions(topic)
  const back = `t/${topic.id}${guide ? '/guide' : ''}`
  const [questions, setQuestions] = useState(() => order(topic, all))
  const [at, setAt] = useState(0)
  const [chosen, choose] = useState<number>()
  const [right, setRight] = useState(0)
  const question = questions[at]
  useEffect(startExercise, [])
  const restart = () => { setQuestions(order(topic, all)); setAt(0); choose(undefined); setRight(0) }
  if (!question) {
    return (
      <>
        <header className="finish"><h1>{t('{at} of {total} correct', { at: right, total: questions.length })}</h1><p>{right === questions.length ? t('Every answer was right.') : t('The ones you missed come first next time.')}</p></header>
        <Dock back={back}><button type="button" className="primary" onClick={restart}>{t('Go again')}</button></Dock>
      </>
    )
  }
  const answer = (option: number) => {
    choose(option)
    const correct = option === question.answer
    if (correct) setRight(right + 1)
    record({ kind: 'question', topic: topic.id, item: question.id, correct, given: String(option) })
  }
  return (
    <>
      <header className="quiz-head"><h1>{guide ? t(guide.title) : <><bdi lang="en">{topicInfo(topic.id).title}</bdi> <span>{t('Quiz')}</span></>}</h1><p>{t('{at} of {total}', { at: at + 1, total: questions.length })}</p><span className="track" aria-hidden="true"><span style={{ width: `${((at + (chosen === undefined ? 0 : 1)) / questions.length) * 100}%` }} /></span></header>
      <Question key={question.id} question={question} chosen={chosen} reveal={chosen !== undefined} onChoose={answer} />
      <Dock back={back}>
        <button type="button" className="primary" disabled={chosen === undefined} onClick={() => { choose(undefined); setAt(at + 1); window.scrollTo(0, 0) }}>{at + 1 === questions.length ? t('See the result') : t('Next question')}</button>
      </Dock>
    </>
  )
}
