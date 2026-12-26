import { useEffect, useState } from 'react'
import type { Topic } from '../../content/types.ts'
import { exampleDiagram, exampleOutput, topicInfo } from '../lib/content.ts'
import { useT } from '../lib/i18n.tsx'
import { record, startExercise } from '../lib/record.ts'
import { Code, Output } from '../ui/Code.tsx'
import { Diagram } from '../ui/Diagram.tsx'
import { Explain } from '../ui/Explain.tsx'
import { Dock } from '../ui/Layout.tsx'
import { Question } from '../ui/Question.tsx'

const RESULT = { 'does not compile': 'Does not compile', crashes: 'Crashes', 'wrong output': 'Wrong output' }

const jump = (n: number) => document.getElementById(`part-${n}`)?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })

/** The part whose heading was scrolled past last. */
function useReading(count: number) {
  const [at, setAt] = useState(1)
  useEffect(() => {
    const look = () => {
      let now = 1
      for (let n = 1; n <= count; n++) if ((document.getElementById(`part-${n}`)?.getBoundingClientRect().top ?? Infinity) < innerHeight * 0.35) now = n
      const end = innerHeight + scrollY >= document.documentElement.scrollHeight - 4
      setAt(end && scrollY > 0 ? count : now)
    }
    look()
    addEventListener('scroll', look, { passive: true })
    return () => removeEventListener('scroll', look)
  }, [count])
  return at
}

export function LessonPage({ topic, section }: { topic: Topic; section?: number }) {
  const t = useT()
  const { lesson } = topic
  const diagram = exampleDiagram(topic.id)
  const [answers, setAnswers] = useState<Record<string, number>>({})
  const [shown, setShown] = useState(false)
  const answered = lesson.check.filter((q) => q.id in answers).length
  const parts = [...lesson.sections.map((s) => t(s.title)), t(lesson.example.title), t('Common mistakes'), t('Check yourself')]
  const count = parts.length
  const at = useReading(count)
  useEffect(startExercise, [])
  useEffect(() => { if (section) document.getElementById(`part-${section}`)?.scrollIntoView() }, [section])
  const choose = (id: string, answer: number, option: number) => {
    const all = { ...answers, [id]: option }
    setAnswers(all)
    record({ kind: 'question', topic: topic.id, item: id, correct: option === answer, given: String(option) })
    if (Object.keys(all).length === lesson.check.length) record({ kind: 'lesson', topic: topic.id, item: 'lesson', correct: true })
  }
  const contents = <ol>{parts.map((title, i) => <li key={i}><button type="button" aria-current={i + 1 === at ? 'true' : undefined} onClick={() => jump(i + 1)}><i aria-hidden="true">{i + 1}</i><span><bdi>{title}</bdi></span></button></li>)}</ol>
  const base = lesson.sections.length
  return (
    <div className="lesson">
      <div className="reading" role="progressbar" aria-label={t('Place in the lesson')} aria-valuemin={1} aria-valuemax={count} aria-valuenow={at}><span style={{ width: `${(at / count) * 100}%` }} /></div>
      <nav className="contents" aria-label={t('In this lesson')}><h2>{t('In this lesson')}</h2>{contents}</nav>
      <article className="lesson-text">
        <header>
          <h1 lang="en"><bdi>{topicInfo(topic.id).title}</bdi></h1>
          <Explain text={lesson.intro} />
          <details className="contents-small"><summary>{t('In this lesson')}</summary>{contents}</details>
        </header>
        {lesson.sections.map((s, i) => (
          <section key={s.title} id={`part-${i + 1}`}>
            <h2>{t(s.title)}</h2>
            <Explain text={s.body} />
            {s.code && <Code code={s.code} />}
          </section>
        ))}
        <section id={`part-${base + 1}`}>
          <h2>{t(lesson.example.title)}</h2>
          {diagram && <Diagram boxes={diagram} />}
          <p>{t('Read it and decide what it prints before you look.')}</p>
          {Object.entries(lesson.example.files).map(([name, code]) => <Code key={name} name={name} code={code} />)}
          <div className="pair">
            {!shown && <button type="button" className="secondary" onClick={() => setShown(true)}>{t('Show the output')}</button>}
            <a className="secondary" href={`#/t/${topic.id}/play`}>{t('Change it and run it')}</a>
          </div>
          {shown && <><Output text={exampleOutput(topic.id)} label={t('Output, recorded on JDK 8')} /><Explain text={lesson.example.notes} /></>}
        </section>
        <section id={`part-${base + 2}`}>
          <h2>{t('Common mistakes')}</h2>
          {lesson.mistakes.map((m, i) => (
            <article key={i} className="mistake">
              <div>
                <p className="bad">{t(RESULT[m.result])}</p>
                <Code code={m.wrong} />
              </div>
              <div>
                <p className="good">{t('Fixed')}</p>
                <Code code={m.right} />
              </div>
              <Explain text={m.why} />
            </article>
          ))}
        </section>
        <section id={`part-${base + 3}`}>
          <h2>{t('Check yourself')}</h2>
          {lesson.check.map((q) => <Question key={q.id} question={q} chosen={answers[q.id]} reveal={q.id in answers} onChoose={(o) => choose(q.id, q.answer, o)} />)}
        </section>
      </article>
      <Dock back={`t/${topic.id}`}>
        {answered === lesson.check.length
          ? <a className="primary" href={`#/t/${topic.id}/trace/${topic.traces[0].id}`}>{t('Start tracing')}</a>
          : <span className="status">{t('Check: {at} of {total} answered', { at: answered, total: lesson.check.length })}</span>}
      </Dock>
    </div>
  )
}
