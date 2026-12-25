import type { Topic } from '../../content/types.ts'
import { allQuestions, topicInfo } from '../lib/content.ts'
import { latest, topicProgress } from '../lib/progress.ts'
import { useStore } from '../lib/store.ts'
import { LEVELS } from '../ui/Layout.tsx'
import { Forward, Mark, type State } from '../ui/Mark.tsx'

export function TopicPage({ topic }: { topic: Topic }) {
  const { attempts } = useStore()
  const info = topicInfo(topic.id)
  const last = latest(attempts)
  const state = (id: string): State => {
    const attempt = last.get(`${topic.id}/${id}`)
    return attempt ? (attempt.correct ? 'done' : 'tried') : ''
  }
  const part = (n: number, of: number): State => (n === of ? 'done' : n ? 'part' : '')
  const right = allQuestions(topic).filter((q) => last.get(`${topic.id}/${q.id}`)?.correct).length
  const chosen = topic.guide?.quiz.filter((q) => last.get(`${topic.id}/${q.id}`)?.correct).length ?? 0
  const list = (kind: string, title: string, note: string, items: { id: string; title: string; level?: keyof typeof LEVELS }[]) => items.length > 0 && (
    <section>
      <h2>{title}<span className="count">{items.filter((item) => state(item.id) === 'done').length} of {items.length}</span></h2>
      <p className="fine">{note}</p>
      <ul className="rows">
        {items.map((item) => (
          <li key={item.id}>
            <a href={`#/t/${topic.id}/${kind}/${item.id}`}>
              <Mark state={state(item.id)} />
              <span>{item.title}{item.level && <small>{LEVELS[item.level]}{state(item.id) === 'tried' && <b className="again">Try again</b>}</small>}</span>
              <Forward />
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
  return (
    <>
      <header>
        <p><a href="#/topics">Topics</a></p>
        <h1>{info.title}</h1>
        <p>{info.weeks}. {Math.round(topicProgress(topic, attempts).mastery * 100)}% complete.</p>
      </header>
      <ul className="rows lead">
        <li><a href={`#/t/${topic.id}/lesson`}><Mark state={state('lesson')} /><span>Lesson<small>{topic.lesson.sections.length} short parts and a 3-question check</small></span><Forward /></a></li>
        <li><a href={`#/t/${topic.id}/question`}><Mark state={part(right, allQuestions(topic).length)} /><span>Quiz<small>{right > 0 ? `${right} of ${allQuestions(topic).length} questions right` : `${allQuestions(topic).length} questions`}</small></span><Forward /></a></li>
        {topic.guide && <li><a href={`#/t/${topic.id}/guide`}><Mark state={part(chosen, topic.guide.quiz.length)} /><span>{topic.guide.title}<small>{chosen > 0 ? `${chosen} of ${topic.guide.quiz.length} tasks right` : `Compare ${topic.guide.cards.length} of them, then choose for ${topic.guide.quiz.length} tasks`}</small></span><Forward /></a></li>}
      </ul>
      <div className="lists">
        {list('trace', 'Tracing', 'Predict the output before you see it.', topic.traces)}
        {list('bug', 'Find the bug', 'Choose the line that is wrong.', topic.bugs)}
        {list('problem', 'Write code', 'Your code runs against real tests.', topic.problems)}
      </div>
    </>
  )
}
