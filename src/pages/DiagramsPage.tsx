import { legend } from '../../content/diagrams.ts'
import { topics } from '../../content/index.ts'
import { exampleDiagram, topicInfo } from '../lib/content.ts'
import { Diagram } from '../ui/Diagram.tsx'
import { Explain } from '../ui/Explain.tsx'

export function DiagramsPage() {
  const drawn = topics.flatMap((topic) => { const boxes = exampleDiagram(topic.id); return boxes ? [{ topic, boxes }] : [] })
  return (
    <>
      <header><p className="crumbs"><a href="#/">Course</a></p><h1>Class diagrams</h1><p>A plan of the classes without the code inside them. Draw one before you write a program with several classes.</p></header>
      {legend.map((part) => (
        <section key={part.title}>
          <h2>{part.title}</h2>
          {part.signs && <dl className="signs">{part.signs.map(([sign, meaning]) => <div key={sign}><dt>{sign}</dt><dd>{meaning}</dd></div>)}</dl>}
          <Explain text={part.say} />
        </section>
      ))}
      <section>
        <h2>The examples of the lessons</h2>
        <p className="fine">Drawn from the compiled programs.</p>
        {drawn.map(({ topic, boxes }) => (
          <article key={topic.id} className="drawn">
            <h3><a href={`#/t/${topic.id}/lesson`}>{topicInfo(topic.id).title}: {topic.lesson.example.title.toLowerCase()}</a></h3>
            <Diagram boxes={boxes} plain />
          </article>
        ))}
      </section>
    </>
  )
}
