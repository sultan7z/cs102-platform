import type { Guide, Topic } from '../../content/types.ts'
import { guideOutput } from '../lib/content.ts'
import { Code, Output } from '../ui/Code.tsx'
import { Explain } from '../ui/Explain.tsx'
import { Dock, Onward } from '../ui/Layout.tsx'

export function GuidePage({ topic, guide }: { topic: Topic; guide: Guide }) {
  return (
    <>
      <header><h1>{guide.title}</h1><Explain text={guide.intro} /></header>
      <ol className="decide">
        {guide.steps.map((s) => <li key={s.use}><span>{s.ask}</span><b>{s.use}</b></li>)}
      </ol>
      <section>
        <h2>The same four words in each</h2>
        <p>The program adds kiwi, fig, kiwi and apple, and this is what comes out. Open one to see the code.</p>
        <div className="outcomes">
          {guide.cards.map((card) => {
            const output = guideOutput(topic.id, card.name)
            return (
              <details key={card.name}>
                <summary><b>{card.name}</b><code>{output}</code><small>{card.facts}</small></summary>
                <Explain text={card.say} />
                <Code code={card.code} />
                <Output text={output} label="Output, recorded on JDK 8" />
              </details>
            )
          })}
        </div>
      </section>
      <Dock back={`t/${topic.id}`}><a className="secondary" href={`#/t/${topic.id}/guide/quiz`}>Practise choosing</a><Onward topic={topic} path={`t/${topic.id}/guide`} /></Dock>
    </>
  )
}
