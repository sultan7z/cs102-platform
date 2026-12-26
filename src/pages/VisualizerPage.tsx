import { useEffect, useState } from 'react'
import { catalog, entries } from '../../content/visualizer/catalog.ts'
import { topicInfo } from '../lib/content.ts'
import { useT } from '../lib/i18n.tsx'
import { Rich } from '../ui/Explain.tsx'
import { useStore } from '../lib/store.ts'
import '../styles/visualizer.css'
import { loadExample, type Loaded } from '../visualizer/load.ts'
import { Player } from '../visualizer/Player.tsx'

function Catalog() {
  const t = useT()
  const { settings: { language } } = useStore()
  let number = 0
  return (
    <>
      <header><h1>{t('Visualizer')}</h1><p>{t('Watch what a Java program does in memory, one event at a time. Every example ran on Java 8 and its steps were compared with that run.')}</p></header>
      <div className="viz-catalog">
        {catalog.map((group) => (
          <section key={group.title}>
            <h2>{t(group.title)}</h2>
            <ol>
              {group.examples.map((e) => (
                <li key={e.id}>
                  <i aria-hidden="true">{++number}</i>
                  <div>
                    <h3><a href={`#/visualizer/${e.id}`}>{t(e.title)}</a></h3>
                    <p lang={language} dir={language === 'ar' ? 'rtl' : 'ltr'}><Rich text={e.objective[language]} arabic={language === 'ar'} /></p>
                    <a className="lesson-link" href={`#/t/${e.topic}/lesson`}>{t('Lesson')}: <bdi lang="en">{topicInfo(e.topic).title}</bdi></a>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>
      <p className="fine">{t('Nothing you do here is saved, and it does not change your progress. Only these programs can be shown. Your own code cannot.')}</p>
    </>
  )
}

export function VisualizerPage({ id }: { id?: string }) {
  const t = useT()
  const entry = entries.find((e) => e.id === id)
  const [loaded, setLoaded] = useState<Loaded>()
  const [problem, setProblem] = useState<string>()
  useEffect(() => {
    if (!entry) return
    let left = false
    loadExample(entry.id).then((l) => { if (!left) setLoaded(l) }, (e: Error) => { if (!left) setProblem(e.message) })
    return () => { left = true }
  }, [entry])
  if (!entry) return <Catalog />
  if (problem) return (
    <>
      <h1>{t(entry.title)}</h1>
      <p role="alert">{t('This example cannot be shown. If you have no connection, open it again when you are online.')}</p>
      <pre className="raw" dir="ltr">{problem}</pre>
      <a className="primary" href="#/visualizer">{t('Back to all programs')}</a>
    </>
  )
  return loaded ? <Player loaded={loaded} title={t(entry.title)} back="visualizer" /> : <><h1>{t(entry.title)}</h1><p className="fine">{t('Opening the example')}</p></>
}
