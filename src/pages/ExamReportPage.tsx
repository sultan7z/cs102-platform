import { useEffect, useRef, useState } from 'react'
import type { Broken } from '../java/check.ts'
import { gradeCode } from '../java/grade.ts'
import { topicInfo, traceFacts } from '../lib/content.ts'
import { learningEvents } from '../lib/evidence.ts'
import { contentOf, summary, WEAK } from '../lib/exam.ts'
import { useT } from '../lib/i18n.tsx'
import { titleOfExam } from '../lib/learn.ts'
import { PART_NAMES } from '../lib/links.ts'
import { clueOf, titleOf } from '../lib/review.ts'
import { useStore, type ExamItem } from '../lib/store.ts'
import { Comparison } from '../ui/Comparison.tsx'
import { Dock } from '../ui/Layout.tsx'
import { Question } from '../ui/Question.tsx'
import { Unavailable } from '../ui/Result.tsx'

function Review({ entry, number }: { entry: ExamItem; number: number }) {
  const t = useT()
  const content = contentOf(entry)
  const clue = clueOf(content)
  const mark = entry.score === undefined ? t('Not graded') : `${entry.score} / ${entry.points}`
  return (
    <details className={entry.score === entry.points ? 'full' : 'part'}>
      <summary><span><bdi lang="en">{number}. {titleOf(content).replaceAll('`', '')}</bdi>{clue && <code className="clue" dir="ltr">{clue}</code>}<small><bdi lang="en">{topicInfo(entry.topic).title}</bdi>{t.comma}{t(PART_NAMES[entry.kind])}</small></span><b>{mark}</b></summary>
      {entry.detail && <p dir="ltr" lang="en">{entry.detail}.</p>}
      {content.kind === 'question' && <Question question={content.item} seed={1} chosen={entry.answer === undefined ? undefined : +entry.answer} reveal onChoose={() => {}} />}
      {content.kind === 'trace' && <Comparison expected={traceFacts(entry.topic, entry.item).output} given={entry.answer ?? ''} />}
      {content.kind !== 'question' && <a className="secondary" href={`#/t/${entry.topic}/${entry.kind}/${entry.item}`}>{content.kind === 'trace' ? t('Trace it step by step') : t('Try it again')}</a>}
    </details>
  )
}

export function ExamReportPage({ id }: { id: string }) {
  const t = useT()
  const { attempts, exams, settings } = useStore()
  const exam = exams.find((e) => e.id === id)!
  const { score, points, topics, ungraded } = summary(exam)
  const [stage, setStage] = useState('')
  const [failure, setFailure] = useState<Broken>()
  const started = useRef(false)
  const grade = async () => {
    setFailure(undefined)
    setStage(t('Starting Java'))
    const failed = await gradeCode(id, (text, vars) => setStage(t(text, vars)))
    setStage('')
    setFailure(failed)
  }
  useEffect(() => { if (ungraded && !started.current) { started.current = true; void grade() } }, [])
  const helped = learningEvents(attempts).filter((e) => e.exam === id && e.correct && e.help !== 'none' && e.help !== 'unknown')
  const weak = topics.filter((x) => x.share < WEAK)
  const minutes = Math.max(1, Math.round((exam.finishedAt! - exam.startedAt) / 60_000))
  const title = titleOfExam(exam.preset, settings.custom)
  const share = points ? Math.round((score / points) * 100) : 0
  return (
    <>
      <header className="finish">
        <h1>{t(title)}: {share}%</h1>
        <p>{t('{score} of {points} in {time}', { score, points: t.count(points, 'point'), time: t.count(minutes, 'minute') })}</p>
        <span className="track" aria-hidden="true"><span style={{ width: `${share}%` }} /></span>
      </header>
      {stage && <p className="notice" role="status">{t('Grading your code with real tests:')} {stage}</p>}
      {failure && ungraded > 0 && <><p>{t('Code questions without a grade: {n}. They are not counted in the score.', { n: ungraded })}</p><Unavailable failure={failure} retry={t('Grade the code now')} onRetry={() => void grade()} /></>}
      <section>
        <h2>{weak.length ? t('Weak topics') : ungraded ? t('Topics so far') : t('No weak topics')}</h2>
        <p>{weak.length ? t('Below {n}% in this exam. Start with the first one.', { n: WEAK * 100 }) : ungraded ? t('Your code is not graded yet, so this can still change.') : t('Every topic reached {n}% in this exam.', { n: WEAK * 100 })}</p>
        <ul className="bars">
          {topics.map((x) => (
            <li key={x.topic}><a href={`#/t/${x.topic}`}><span><bdi lang="en">{topicInfo(x.topic).title}</bdi></span><b className={x.share < WEAK ? 'bad' : 'good'} dir="ltr">{x.score} / {x.points}</b><span className={`track${x.share < WEAK ? ' low' : ''}`}><span style={{ width: `${x.share * 100}%` }} /></span></a></li>
          ))}
        </ul>
        <p className="fine">{t('One exam has only a few questions per topic, so repeat it before you trust a result.')}</p>
      </section>
      <section className="review">
        <h2>{t('Every question')}</h2>
        {exam.items.some((i) => i.score !== undefined && i.score < i.points) && <p>{t('What you missed comes back tomorrow. You find it here:')} <a href="#/review">{t('Mistakes')}</a>.</p>}
        {helped.length > 0 && <p>{t('Your points stay. For these problems hints or the solution were open shortly before, so they do not count as solved without help yet: {list}. Solve them again in a few days.', { list: t.list(helped.map((e) => titleOf(e.exercise.content))) })}</p>}
        {exam.items.map((entry, n) => <Review key={n} entry={entry} number={n + 1} />)}
      </section>
      <Dock back="exam">
        {weak[0] ? <a className="primary" href={`#/t/${weak[0].topic}`}>{t('Study {topic}', { topic: topicInfo(weak[0].topic).title })}</a> : <a className="primary" href="#/">{t('Back to Today')}</a>}
      </Dock>
    </>
  )
}
