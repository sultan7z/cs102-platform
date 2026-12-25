import type { Topic } from '../../content/types.ts'
import { allQuestions, topicInfo } from '../lib/content.ts'
import { latest, topicProgress } from '../lib/progress.ts'
import { useStore } from '../lib/store.ts'
import { Icon, KindBar, Mark, NAMES, Ring, Tile, type State } from '../ui/Kind.tsx'
import { LEVELS } from '../ui/Layout.tsx'

const NOTES = { trace: 'Predict the output before you see it.', bug: 'Choose the line that is wrong.', problem: 'Your code runs against real tests.' }

export function TopicPage({ topic }: { topic: Topic }) {
  const { attempts } = useStore()
  const info = topicInfo(topic.id)
  const last = latest(attempts)
  const { parts, mastery } = topicProgress(topic, attempts)
  const state = (id: string): State => {
    const attempt = last.get(`${topic.id}/${id}`)
    return attempt ? (attempt.correct ? 'done' : 'tried') : ''
  }
  const count = (items: { id: string }[]) => items.filter((i) => state(i.id) === 'done').length
  const questions = allQuestions(topic)
  const read = state('lesson') === 'done'

  const list = (kind: keyof typeof NOTES, items: { id: string; title: string; level: keyof typeof LEVELS }[]) => items.length > 0 && (
    <section className={`work ${kind}`} data-look={kind}>
      <header>
        <Icon name={kind} />
        <div><h2>{NAMES[kind]}</h2><p>{NOTES[kind]}</p></div>
        <Ring done={count(items)} total={items.length} />
      </header>
      <ul>
        {items.map((item) => (
          <li key={item.id}>
            <a href={`#/t/${topic.id}/${kind}/${item.id}`}>
              <Mark state={state(item.id)} />
              <span>{item.title}<small>{LEVELS[item.level]}{state(item.id) === 'tried' && <b>, try again</b>}</small></span>
              <Icon name="arrow" />
            </a>
          </li>
        ))}
      </ul>
    </section>
  )

  return (
    <div className="topic">
      <header className="topic-head">
        <a className="crumb" href="#/topics"><Icon name="back" />Topics</a>
        <h1>{info.title}</h1>
        <p>{info.weeks}. {Math.round(mastery * 100)}% complete.</p>
        <KindBar parts={parts} />
      </header>
      <div className={topic.guide ? 'learn with-guide' : 'learn'}>
        <section className="lesson-card">
          <header><Icon name="lesson" /><h2>Lesson</h2></header>
          <p>{topic.lesson.sections.length} short parts and a 3-question check</p>
          <ol>{topic.lesson.sections.map((s) => <li key={s.title}>{s.title}</li>)}</ol>
          <a className={read ? 'on-solid' : 'primary'} href={`#/t/${topic.id}/lesson`}>{read ? <><Icon name="check" />Done, read it again</> : <>Start the lesson<Icon name="arrow" /></>}</a>
        </section>
        <a className="side-card" data-look="lesson" href={`#/t/${topic.id}/question`}>
          <Tile name="quiz" look="lesson" /><Ring done={count(questions)} total={questions.length} />
          <h2>Quiz</h2><p>{questions.length} questions on the lesson</p>
        </a>
        {topic.guide && (
          <a className="side-card" data-look="lesson" href={`#/t/${topic.id}/guide`}>
            <Tile name="topics" look="lesson" /><Ring done={count(topic.guide.quiz)} total={topic.guide.quiz.length} />
            <h2>{topic.guide.title}</h2><p>Compare {topic.guide.cards.length} of them, then choose for {topic.guide.quiz.length} tasks</p>
          </a>
        )}
      </div>
      <div className="practice">
        {list('trace', topic.traces)}
        {list('bug', topic.bugs)}
        {list('problem', topic.problems)}
      </div>
    </div>
  )
}
