import type { Assessment } from '../../content/course.ts'
import { topicInfo } from '../lib/content.ts'
import { useT } from '../lib/i18n.tsx'
import type { Learned } from '../lib/learn.ts'
import { PARTS, readiness, type Band, type Limit, type Part } from '../lib/readiness.ts'
import { useStore, type ExamChoice } from '../lib/store.ts'
import { CONFIDENCE, percent } from './Standing.tsx'

export const BANDS: Record<Band, string> = { starting: 'At the beginning', building: 'Building up', ready: 'On track' }
export const PART_TEXTS: Record<Part, string> = {
  mastery: 'Mastery of the concepts', alone: 'Code without help', coverage: 'Finished work', kept: 'Still known after a pause', exams: 'Practice exams', recent: 'Practised in the last 14 days',
}
export const LIMITS: Record<Limit, string> = {
  topics: 'Some topics have no answers yet.',
  code: 'No code was solved alone yet, so this stays below "On track".',
  kept: 'Nobody knows yet what stays after a pause.',
  exams: 'No practice exam for this assessment in the last 45 days.',
  confidence: 'There are only a few answers for some topics, so this number is rough.',
}

export function ReadinessPanel({ exam, choice, learned }: { exam: Pick<Assessment, 'id'>; choice: ExamChoice; learned: Learned }) {
  const t = useT()
  const { exams } = useStore()
  const r = readiness(exam, choice, learned, exams, Date.now())
  const missing = r.missing.map((s) => topicInfo(s.topic.id).title)
  if (r.confidence === 'none') return <section className="readiness"><h3>{t('Readiness')}</h3><p className="empty">{t('No estimate yet. It appears after your first answers in the topics of this assessment.')}</p></section>
  return (
    <section className="readiness">
      <h3>{t('Readiness')}: {t(BANDS[r.band])}</h3>
      <span className={`track ${r.band}`} role="img" aria-label={t('About {n}', { n: percent(r.estimate) })}><span style={{ width: percent(r.estimate) }} /></span>
      <p>{t('About {n}', { n: percent(r.estimate) })}{t.comma}{t(CONFIDENCE[r.confidence])}. {t('An estimate from your practice here, not an expected grade.')}</p>
      {r.weakest && <p>{t('Strongest:')} <a href={`#/t/${r.strongest!.topic.id}`} lang="en"><bdi>{topicInfo(r.strongest!.topic.id).title}</bdi></a>. {t('Weakest:')} <a href={`#/t/${r.weakest.topic.id}`} lang="en"><bdi>{topicInfo(r.weakest.topic.id).title}</bdi></a>.</p>}
      <details>
        <summary>{t('Where this number comes from')}</summary>
        <dl className="numbers small">{r.parts.map((p) => <div key={p.id}><dt>{t(PART_TEXTS[p.id])}<small>{t('Counts {n}', { n: percent(PARTS[p.id]) })}</small></dt><dd>{p.value === undefined ? t('Not measured') : percent(p.value)}</dd></div>)}</dl>
        {r.limits.length > 0 && <><h4>{t('What is missing')}</h4><ul className="goals">{r.limits.map((l) => <li key={l}>{t(LIMITS[l])}{l === 'topics' && <> <bdi lang="en">{missing.join(', ')}</bdi>.</>}</li>)}</ul></>}
        <p className="fine">{t('Dates and weights come from the syllabus. Which topics an assessment covers is an assumption, and you can change it below.')}</p>
      </details>
    </section>
  )
}
