import type { Level, Topic } from '../../content/types.ts'
import { allQuestions, topicInfo } from '../lib/content.ts'
import { latest, pathOf, statuses, suggest, topicProgress, type Status } from '../lib/progress.ts'
import { useStore } from '../lib/store.ts'
import { Cells, LevelMark } from '../ui/Cells.tsx'
import { ACTION } from './TodayPage.tsx'

const SAY: Record<Status, string> = { right: 'Done', wrong: 'Try again', open: '' }

export function TopicPage({ topic }: { topic: Topic }) {
  const { attempts } = useStore()
  const info = topicInfo(topic.id)
  const last = latest(attempts)
  const status = (id: string): Status => { const a = last.get(`${topic.id}/${id}`); return !a ? 'open' : a.correct ? 'right' : 'wrong' }
  const next = suggest([topic], attempts)
  const nextTitle = next && [...topic.traces, ...topic.bugs, ...topic.problems].find((x) => x.id === next.item)?.title
  const questions = allQuestions(topic)
  const right = (ids: { id: string }[]) => ids.filter((x) => status(x.id) === 'right').length
  const list = (kind: string, title: string, note: string, items: { id: string; title: string; level: Level }[]) => (
    <section>
      <h2>{title} <span>{right(items)} of {items.length}</span></h2>
      <p className="fine">{note}</p>
      <ul className="items">
        {items.map((item) => (
          <li key={item.id}>
            <a href={`#/t/${topic.id}/${kind}/${item.id}`} className={status(item.id)}>
              <i className="mark" aria-hidden="true" />
              <span>{item.title}<LevelMark level={item.level} /></span>
              <b>{SAY[status(item.id)]}</b>
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
  return (
    <>
      <header className="topic-head">
        <div>
          <p><a href="#/topics">Topics</a>, {info.weeks.toLowerCase()}</p>
          <h1>{info.title}</h1>
          <p>{info.summary}</p>
        </div>
        <div>
          <p className="percent"><strong>{Math.round(topicProgress(topic, attempts).mastery * 100)}</strong>% complete</p>
          <Cells groups={statuses(topic, attempts)} />
          {next && <a className="primary" href={`#/${pathOf(next)}`}>{nextTitle ? <>{ACTION[next.kind]}: {nextTitle}</> : ACTION[next.kind]}</a>}
        </div>
      </header>
      <ul className="tiles">
        <li><a href={`#/t/${topic.id}/lesson`} className={status('lesson')}><h2>Lesson</h2><span>{topic.lesson.sections.length} short parts and a 3-question check</span><b>{SAY[status('lesson')]}</b></a></li>
        <li><a href={`#/t/${topic.id}/question`} className={right(questions) === questions.length ? 'right' : 'open'}><h2>Quiz</h2><span>{questions.length} questions, the ones you missed first</span><b>{right(questions) > 0 && `${right(questions)} of ${questions.length}`}</b></a></li>
        {topic.guide && <li><a href={`#/t/${topic.id}/guide`} className={right(topic.guide.quiz) === topic.guide.quiz.length ? 'right' : 'open'}><h2>{topic.guide.title}</h2><span>Compare {topic.guide.cards.length} of them, then choose for {topic.guide.quiz.length} tasks</span><b>{right(topic.guide.quiz) > 0 && `${right(topic.guide.quiz)} of ${topic.guide.quiz.length}`}</b></a></li>}
      </ul>
      <div className="lists">
        {list('trace', 'Tracing', 'Predict the output before you see it.', topic.traces)}
        {list('bug', 'Find the bug', 'Choose the line that is wrong.', topic.bugs)}
        {list('problem', 'Write code', 'Your code runs against real tests.', topic.problems)}
      </div>
    </>
  )
}
