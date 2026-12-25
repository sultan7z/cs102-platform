import type { Guide, Topic } from '../../content/types.ts'
import { guideOutput } from '../lib/content.ts'
import { useT } from '../lib/i18n.tsx'
import { Code, Output } from '../ui/Code.tsx'
import { Explain } from '../ui/Explain.tsx'
import { Dock } from '../ui/Layout.tsx'

export function GuidePage({ topic, guide }: { topic: Topic; guide: Guide }) {
  const t = useT()
  return (
    <>
      <header><h1>{t(guide.title)}</h1><Explain text={guide.intro} /></header>
      <ol className="decide">
        {guide.steps.map((s) => <li key={s.use}><span>{t(s.ask)}</span><b dir="ltr" lang="en">{s.use}</b></li>)}
      </ol>
      <section>
        <h2>{t('The same four words in each')}</h2>
        <p>{t('The program adds kiwi, fig, kiwi and apple, and this is what comes out. Open one to see the code.')}</p>
        <div className="outcomes">
          {guide.cards.map((card) => {
            const output = guideOutput(topic.id, card.name)
            return (
              <details key={card.name}>
                <summary><b dir="ltr">{card.name}</b><code dir="ltr">{output}</code><small>{t(card.facts)}</small></summary>
                <Explain text={card.say} />
                <Code code={card.code} />
                <Output text={output} label={t('Output, recorded on JDK 8')} />
              </details>
            )
          })}
        </div>
      </section>
      <Dock back={`t/${topic.id}`}><a className="primary" href={`#/t/${topic.id}/guide/quiz`}>{t('Practise choosing')}</a></Dock>
    </>
  )
}
