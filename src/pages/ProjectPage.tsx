import { useState } from 'react'
import { project } from '../../content/project.ts'
import { topicInfo } from '../lib/content.ts'
import { useT } from '../lib/i18n.tsx'
import { planText } from '../lib/project.ts'
import { saveSettings, useStore } from '../lib/store.ts'
import { Explain } from '../ui/Explain.tsx'

const Help = ({ topic }: { topic?: string }) => {
  const t = useT()
  return topic ? <a href={`#/t/${topic}/lesson`}>{t('Lesson')}: <bdi lang="en">{topicInfo(topic).title}</bdi></a> : null
}

export function ProjectPage() {
  const t = useT()
  const { settings: { plan } } = useStore()
  const [copied, setCopied] = useState('')
  const note = (id: string, text: string) => saveSettings({ plan: { ...plan, notes: { ...plan.notes, [id]: text } } })
  const tick = (id: string, on: boolean) => saveSettings({ plan: { ...plan, done: on ? [...plan.done, id] : plan.done.filter((d) => d !== id) } })
  const copy = () => navigator.clipboard.writeText(planText(plan)).then(() => setCopied(t('Copied. You can paste it into a message to your team.')), () => setCopied(t('Your browser did not allow copying.')))
  return (
    <>
      <header>
        <h1>{t('Course project')}</h1>
        <p>{t('A place to plan and check your team project, which is 10% of the grade. The ideas and the code come from your team, so this page only asks questions.')}</p>
      </header>
      {project.map((part) => (
        <section key={part.title}>
          <h2>{t(part.title)}</h2>
          <Explain text={part.say} />
          {part.notes?.map((n) => (
            <div key={n.id} className="note">
              <label htmlFor={n.id}>{t(n.label)}{n.hint && <small>{t(n.hint)}</small>}</label>
              <textarea id={n.id} dir="auto" rows={n.long ? 4 : 1} value={plan.notes[n.id] ?? ''} onChange={(e) => note(n.id, e.target.value)} />
              <Help topic={n.topic} />
            </div>
          ))}
          {part.checks && (
            <ul className="checks">
              {part.checks.map((c) => (
                <li key={c.id}>
                  <label className="toggle"><input type="checkbox" checked={plan.done.includes(c.id)} onChange={(e) => tick(c.id, e.target.checked)} /><span>{t(c.text)}</span></label>
                  <Help topic={c.topic} />
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
      <section>
        <button type="button" className="secondary" onClick={copy}>{t('Copy the plan as text')}</button>
        {copied && <p role="status">{copied}</p>}
        <p className="fine">{t('Your plan is saved on this device only. It is part of the export in Settings.')}</p>
      </section>
    </>
  )
}
