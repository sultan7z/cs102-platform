import { useState } from 'react'
import type { Topic } from '../../content/types.ts'
import { exampleDiagram, exampleOutput, topicInfo } from '../lib/content.ts'
import { addAttempt } from '../lib/store.ts'
import { Code, Output } from '../ui/Code.tsx'
import { Diagram } from '../ui/Diagram.tsx'
import { Explain, LanguageChoice } from '../ui/Explain.tsx'
import { Dock } from '../ui/Layout.tsx'
import { Question } from '../ui/Question.tsx'

const RESULT = { 'does not compile': 'Does not compile', crashes: 'Crashes', 'wrong output': 'Wrong output' }

export function LessonPage({ topic }: { topic: Topic }) {
  const { lesson } = topic
  const diagram = exampleDiagram(topic.id)
  const [answers, setAnswers] = useState<Record<string, number>>({})
  const [shown, setShown] = useState(false)
  const answered = lesson.check.filter((q) => q.id in answers).length
  const choose = (id: string, answer: number, option: number) => {
    const all = { ...answers, [id]: option }
    setAnswers(all)
    addAttempt({ kind: 'question', topic: topic.id, item: id, correct: option === answer, given: String(option) })
    if (Object.keys(all).length === lesson.check.length) addAttempt({ kind: 'lesson', topic: topic.id, item: 'lesson', correct: true })
  }
  return (
    <>
      <header className="lesson-head">
        <div><h1>{topicInfo(topic.id).title}</h1><Explain text={lesson.intro} /></div>
        <LanguageChoice />
      </header>
      {lesson.sections.map((s) => (
        <section key={s.title} className="pair">
          <div><h2>{s.title}</h2><Explain text={s.body} /></div>
          {s.code && <Code code={s.code} />}
        </section>
      ))}
      <section>
        <h2>{lesson.example.title}</h2>
        <p>Read it and decide what it prints before you look.</p>
        <div className="pair">
          {diagram && <Diagram boxes={diagram} />}
          <div>{Object.entries(lesson.example.files).map(([name, code]) => <Code key={name} name={name} code={code} />)}</div>
        </div>
        {shown
          ? <><Output text={exampleOutput(topic.id)} label="Output, recorded on JDK 8" /><Explain text={lesson.example.notes} /></>
          : <button type="button" className="secondary" onClick={() => setShown(true)}>Show the output</button>}
        <a className="secondary" href={`#/t/${topic.id}/play`}>Change it and run it</a>
      </section>
      <section>
        <h2>Common mistakes</h2>
        {lesson.mistakes.map((m, i) => (
          <article key={i} className="mistake">
            <div><p className="bad">{RESULT[m.result]}</p><Code code={m.wrong} /></div>
            <div><p className="good">Fixed</p><Code code={m.right} /></div>
            <Explain text={m.why} />
          </article>
        ))}
      </section>
      <section>
        <h2>Check yourself</h2>
        {lesson.check.map((q) => <Question key={q.id} question={q} chosen={answers[q.id]} reveal={q.id in answers} onChoose={(o) => choose(q.id, q.answer, o)} />)}
      </section>
      <Dock back={`t/${topic.id}`}>
        {answered === lesson.check.length
          ? <a className="primary" href={`#/t/${topic.id}/trace/${topic.traces[0].id}`}>Start tracing</a>
          : <span className="status">Check: {answered} of {lesson.check.length} answered</span>}
      </Dock>
    </>
  )
}
