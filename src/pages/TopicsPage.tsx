import { assessments, outline } from '../../content/course.ts'
import { topicContent } from '../lib/content.ts'
import { nextAssessment, planFor, statuses, topicProgress } from '../lib/progress.ts'
import { useStore, type Kind } from '../lib/store.ts'
import { Cells } from '../ui/Cells.tsx'

const PART_NAMES: Record<Kind, string> = { lesson: 'Lesson', question: 'Quiz', trace: 'Tracing', bug: 'Bugs', problem: 'Code' }

/** The course drawn as a class diagram: every topic extends the one before it. */
export function TopicsPage() {
  const { attempts, settings } = useStore()
  const { suggestion } = planFor(nextAssessment(assessments, Date.now()), settings.presets, attempts)
  return (
    <>
      <header><h1>Topics</h1><p>Each topic builds on the one above it. Every cell is one item, and it turns green when you get it right. The boxes are a <a href="#/diagrams">class diagram</a>.</p></header>
      <ol className="diagram">
        {outline.map((info) => {
          const topic = topicContent(info.id)
          if (!topic) return null
          const next = suggestion?.topic === info.id
          const { mastery } = topicProgress(topic, attempts)
          return (
            <li key={info.id}>
              <a className={`uml ${mastery >= 1 ? 'full' : ''} ${next ? 'next' : ''}`} href={`#/t/${info.id}`}>
                <span className="weeks">{info.confirmTiming ? 'Confirm timing with instructor' : info.weeks}{next && <b>Next</b>}</span>
                <span className="name"><h2>{info.title}</h2><small>{info.summary}</small></span>
                <span className="state">
                  <span className="parts">{statuses(topic, attempts).map((g) => <small key={g.kind} style={{ flexGrow: g.cells.length }}>{PART_NAMES[g.kind]}</small>)}</span>
                  <Cells groups={statuses(topic, attempts)} />
                </span>
                <b>{Math.round(mastery * 100)}%</b>
              </a>
            </li>
          )
        })}
      </ol>
    </>
  )
}
