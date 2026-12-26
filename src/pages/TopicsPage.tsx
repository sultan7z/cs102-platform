import { useState } from 'react'
import { assessments, outline } from '../../content/course.ts'
import { topicGuides } from '../../content/guide-to-topics.ts'
import { topicContent, topicInfo } from '../lib/content.ts'
import { useT } from '../lib/i18n.tsx'
import { ACTIONS, partLink } from '../lib/links.ts'
import { useWide } from '../lib/media.ts'
import { useLearning } from '../lib/learn.ts'
import { daysUntil, topicProgress } from '../lib/progress.ts'
import { StandingMark } from '../ui/Standing.tsx'
import { minutesLeft, nextPart } from '../lib/stats.ts'
import { useStore } from '../lib/store.ts'
import { Rich } from '../ui/Explain.tsx'
import { Icon } from '../ui/Icon.tsx'
import { Parts } from '../ui/Parts.tsx'
import { Line, Program } from '../ui/Program.tsx'

const topics = outline.flatMap((info) => topicContent(info.id) ?? [])

function Details({ id }: { id: string }) {
  const t = useT()
  const { attempts } = useStore()
  const topic = topicContent(id)!
  const info = topicInfo(id)
  const guide = topicGuides[id]
  const { parts } = topicProgress(topic, attempts)
  const next = nextPart(topic, attempts)
  const { mistakes, queue, mastery } = useLearning()
  const mine = mistakes.filter((r) => r.content.topic === id)
  const due = queue.today.filter((r) => r.content.topic === id && r.reason === 'mistake').length
  return (
    <div className="details">
      <p>{t(info.summary)}</p>
      {info.confirmTiming && <p className="notice">{t('Ask your instructor when this topic is taught. The weekly schedule does not list it.')}</p>}
      <Parts parts={parts} labels />
      <p className="split"><StandingMark standing={mastery.topics.get(id)!.standing} /><a href={`#/skills/${mastery.topics.get(id)!.concepts[0].concept.id}`}>{t('See its concepts')}</a></p>
      <h3>{t('After this topic you can')}</h3>
      <ul className="goals">{guide.goals.map((g) => <li key={g.en}><Rich text={g[t.lang]} arabic={t.lang === 'ar'} /></li>)}</ul>
      {guide.needs.length > 0 && <p>{t('Builds on')} {guide.needs.map((n, i) => <span key={n}>{i > 0 && t.comma}<a href={`#/t/${n}`} lang="en"><bdi>{topicInfo(n).title}</bdi></a></span>)}. {t('You can still open it at any time.')}</p>}
      {mine.length > 0 && <p><a href="#/review">{t.count(mine.length, 'mistake')}</a>{due > 0 && `${t.comma}${t('{n} to review today', { n: due })}`}</p>}
      <div className="details-actions">
        {next && <a className="primary" href={partLink(id, next.kind, next.next)}>{t(ACTIONS[next.kind])}</a>}
        <a className="secondary" href={`#/t/${id}`}>{t('Open the topic')}</a>
      </div>
      {next && <p className="fine">{t('About {time} of work left. This is a rough estimate.', { time: t.count(minutesLeft(topic, attempts), 'minute') })}</p>}
    </div>
  )
}

/** The whole course as one program: topics are lines, assessments are breakpoints after the topics they may cover. */
export function TopicsPage() {
  const t = useT()
  const wide = useWide()
  const { attempts } = useStore()
  const now = Date.now()
  const here = useLearning().advice.find((r) => r.topic)?.topic
  const [open, setOpen] = useState<string | undefined>(wide ? here ?? topics[0].id : undefined)
  const shown = open ?? (wide ? here ?? topics[0].id : undefined)
  const last = (covered: string[]) => outline.filter((o) => covered.includes(o.id)).at(-1)?.id
  return (
    <>
      <header><h1>{t('Path')}</h1><p>{t('Each topic builds on the ones above it. Red points are the assessments. You can open everything at any time.')}</p></header>
      <div className="split-view">
        <Program label={t('Topics and assessments')}>
          {topics.flatMap((topic, i) => {
            const info = topicInfo(topic.id)
            const { parts, completion } = topicProgress(topic, attempts)
            const selected = shown === topic.id
            return [
              <Line key={topic.id} number={i + 1} current={here === topic.id} selected={selected}>
                <button type="button" className="row-link" aria-expanded={wide ? undefined : selected} aria-pressed={wide ? selected : undefined} onClick={() => setOpen(selected && !wide ? undefined : topic.id)}>
                  <b lang="en" dir="ltr">{info.title}</b>
                  <Parts parts={parts} />
                  <small>{Math.round(completion * 100)}%</small>
                  <small className="weeks">{t(info.weeks)}</small>
                  <Icon name={wide ? 'next' : 'down'} />
                </button>
                {selected && !wide && <Details id={topic.id} />}
              </Line>,
              ...assessments.filter((a) => last(a.covers) === topic.id).map((a) => (
                <Line key={a.id} stop past={daysUntil(a.start, now) < 0}>
                  <a className="row-link" href="#/exam"><b>{t(a.title)}</b><span>{t.date(a.start, { weekday: 'short', day: 'numeric', month: 'short' })}</span><small>{a.weight}%</small></a>
                </Line>
              )),
            ]
          })}
        </Program>
        {wide && shown && <aside className="panel-side" aria-live="polite"><h2 lang="en" dir="ltr">{topicInfo(shown).title}</h2><Details key={shown} id={shown} /></aside>}
      </div>
      <p className="fine">{t('The lessons also have')} <a href="#/diagrams">{t('class diagrams')}</a>. {t('See programs run step by step in the')} <a href="#/visualizer">{t('visualizer')}</a>.</p>
    </>
  )
}
