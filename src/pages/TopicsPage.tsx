import { outline } from '../../content/course.ts'
import { topicContent } from '../lib/content.ts'
import { topicProgress } from '../lib/progress.ts'
import { useStore, type Kind } from '../lib/store.ts'

export const PART_NAMES: Record<Kind, string> = { lesson: 'lesson', question: 'quiz', trace: 'tracing', bug: 'bugs', problem: 'code' }

/** The course drawn as a class diagram: every topic extends the one before it. */
export function TopicsPage() {
  const { attempts } = useStore()
  return (
    <>
      <header><h1>Topics</h1><p>Each topic builds on the one above it. The boxes are a <a href="#/diagrams">class diagram</a>.</p></header>
      <ol className="diagram">
        {outline.map((info) => {
          const topic = topicContent(info.id)
          const progress = topic && topicProgress(topic, attempts)
          const body = (
            <>
              <h2>{info.title}</h2>
              <p>{info.summary}</p>
              {progress
                ? <ul>{progress.parts.map((p) => <li key={p.kind} className={p.done === p.total ? 'full' : ''}>{PART_NAMES[p.kind]} <b>{p.done}/{p.total}</b></li>)}</ul>
                : <p className="soon">Coming next</p>}
              {info.confirmTiming && <p className="soon">Confirm timing with instructor</p>}
            </>
          )
          return (
            <li key={info.id}>
              <span className="weeks">{info.weeks}</span>
              {topic ? <a className="uml" href={`#/t/${info.id}`}>{body}</a> : <div className="uml off">{body}</div>}
            </li>
          )
        })}
      </ol>
    </>
  )
}
