import { legend } from '../../content/diagrams.ts'
import { topics } from '../../content/index.ts'
import { exampleDiagram, topicInfo } from '../lib/content.ts'
import { useT } from '../lib/i18n.tsx'
import { Diagram } from '../ui/Diagram.tsx'
import { Explain } from '../ui/Explain.tsx'

export function DiagramsPage() {
  const t = useT()
  const drawn = topics.flatMap((topic) => { const boxes = exampleDiagram(topic.id); return boxes ? [{ topic, boxes }] : [] })
  return (
    <>
      <header><h1>{t('Class diagrams')}</h1><p>{t('A plan of the classes without the code inside them. Draw one before you write a program with several classes.')}</p></header>
      <div className="legend">
      {legend.map((part) => (
        <section key={part.title}>
          <h2>{t(part.title)}</h2>
          {part.signs && <dl className="signs">{part.signs.map(([sign, meaning]) => <div key={sign}><dt dir="ltr" lang="en">{sign}</dt><dd>{t(meaning)}</dd></div>)}</dl>}
          <Explain text={part.say} />
        </section>
      ))}
      </div>
      <section>
        <h2>{t('The examples of the lessons')}</h2>
        <p className="fine">{t('Drawn from the compiled programs.')}</p>
        <div className="gallery">
        {drawn.map(({ topic, boxes }) => (
          <article key={topic.id} className="drawn">
            <h3><a href={`#/t/${topic.id}/lesson`}><bdi lang="en">{topicInfo(topic.id).title}</bdi>: {t(topic.lesson.example.title)}</a></h3>
            <Diagram boxes={boxes} plain />
          </article>
        ))}
        </div>
      </section>
    </>
  )
}
