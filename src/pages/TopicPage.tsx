import type { Topic } from '../../content/types.ts'
import { topicInfo } from '../lib/content.ts'
import { suggest } from '../lib/progress.ts'
import { stepOf, stepProgress, stepsOf } from '../lib/steps.ts'
import { useStore } from '../lib/store.ts'
import { grouped, LEVELS, Mark } from '../ui/Layout.tsx'

export function TopicPage({ topic }: { topic: Topic }) {
  const { attempts } = useStore()
  const info = topicInfo(topic.id)
  const progress = stepProgress(topic, attempts)
  const suggestion = suggest([topic], attempts)
  const next = suggestion && stepOf(suggestion)
  return (
    <>
      <header>
        <p className="crumbs"><a href="#/">Course</a> / {info.weeks}</p>
        <h1>{info.title}</h1>
        <p>{info.summary}</p>
        {next && <a className="primary next" href={`#/${next.path}`}>{suggestion.mastery ? 'Continue' : 'Start'}<span>{next.title}</span></a>}
      </header>
      {grouped(stepsOf(topic)).map(({ group, steps }) => (
        <section key={group}>
          <h2>{group}</h2>
          <ul className="steps">
            {steps.map((s) => {
              const p = progress(s)
              return (
                <li key={s.path}>
                  <a href={`#/${s.path}`}><Mark {...p} /><span>{s.title}</span><small>{s.level ? LEVELS[s.level] : p.total > 1 ? `${p.done} of ${p.total} right` : `${topic.lesson.sections.length} short parts`}</small></a>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </>
  )
}
