import { useEffect, useRef, useState } from 'react'
import { clock } from '../lib/clock.ts'
import { conceptById, exercises } from '../lib/concepts.ts'
import { topicContent, topicInfo } from '../lib/content.ts'
import { useT } from '../lib/i18n.tsx'
import { useLearning } from '../lib/learn.ts'
import { go } from '../lib/router.ts'
import { LENGTHS, newSession, placeOf, planSession, ROLES, running, summarise, type Role } from '../lib/session.ts'
import { getState, saveLearning, saveSettings, SESSION, useStore, type StudySession, type StudyStep } from '../lib/store.ts'
import { AdviceTitle, reasonOf } from '../ui/Advice.tsx'
import { Code } from '../ui/Code.tsx'
import { Explain } from '../ui/Explain.tsx'
import { Icon } from '../ui/Icon.tsx'
import { Dock, type Flow } from '../ui/Layout.tsx'
import { Stepper } from '../ui/Stepper.tsx'
import { BugPage } from './BugPage.tsx'
import { ProblemPage } from './ProblemPage.tsx'
import { QuestionReview } from './ReviewRunPage.tsx'
import { TracePage } from './TracePage.tsx'

const update = (id: string, change: (s: StudySession) => StudySession) => saveLearning({ sessions: getState().learning.sessions.map((s) => (s.id === id ? change(s) : s)) })
const end = (id: string) => update(id, (s) => ({ ...s, endedAt: Date.now() }))

function StepName({ step }: { step: StudyStep }) {
  const t = useT()
  const content = step.kind === 'section' ? undefined : exercises.get(`${step.topic}/${step.item}`)?.content
  const concept = step.concept && conceptById.get(step.concept)
  const title = step.kind === 'section' ? t(topicContent(step.topic)!.lesson.sections[+step.item - 1].title) : content && 'title' in content.item ? content.item.title : concept ? concept.title : ''
  return <span><b>{t(ROLES[step.role as Role] ?? 'Exercise')}</b><small><bdi>{title}</bdi>{t.comma}<bdi lang="en">{topicInfo(step.topic).title}</bdi></small></span>
}

/** Choose a time, see what comes, and start. */
export function StudyPage({ focus }: { focus?: string }) {
  const t = useT()
  const learned = useLearning()
  const { settings, learning } = useStore()
  const minutes = settings.minutes ?? SESSION.default
  const [custom, setCustom] = useState(!LENGTHS.includes(minutes))
  const concept = focus ? conceptById.get(focus) : undefined
  const steps = planSession(minutes, learned, Date.now(), concept?.id)
  const open = running(learning.sessions)
  const past = learning.sessions.filter((s) => s !== open).slice(-5).reverse()
  const total = steps.reduce((n, s) => n + s.minutes, 0)
  const start = () => {
    const now = Date.now()
    const others = getState().learning.sessions.map((s) => (s.endedAt === undefined ? { ...s, endedAt: now } : s))
    saveLearning({ sessions: [...others, newSession(minutes, steps, now)] })
    go('study/run')
  }
  return (
    <>
      <header><h1>{t('Study session')}</h1><p>{concept ? <>{t('Starts with')} <bdi lang="en">{concept.title}</bdi>. {t('What is due today comes first.')}</> : t('Say how much time you have. The app puts together what helps you most, from exercises that are really there.')}</p></header>
      {open && (
        <section className="call">
          <h2>{t('You have an open session')}</h2>
          <p>{t('{at} of {total} steps are done. It continues where you stopped.', { at: placeOf(open), total: open.steps.length })}</p>
          <div className="pair"><a className="primary" href="#/study/run">{t('Continue')}</a><button type="button" className="secondary" onClick={() => { end(open.id); go(`study/${open.id}`) }}>{t('End it')}</button></div>
        </section>
      )}
      <section>
        <h2>{t('How much time do you have?')}</h2>
        <div className="chips" role="group" aria-label={t('Minutes')}>
          {LENGTHS.map((n) => <button key={n} type="button" aria-pressed={!custom && minutes === n} onClick={() => { setCustom(false); saveSettings({ minutes: n }) }}>{t.count(n, 'minute')}</button>)}
          <button type="button" aria-pressed={custom} onClick={() => setCustom(true)}>{t('Other')}</button>
        </div>
        {custom && <Stepper label={t('Minutes')} value={minutes} step={5} min={SESSION.min} max={SESSION.max} onChange={(n) => saveSettings({ minutes: n })} />}
      </section>
      <section>
        <h2>{t('Your plan')}</h2>
        {steps.length ? (
          <>
            <ol className="plan">{steps.map((s, i) => <li key={i}><StepName step={s} /><span className="plan-time">{t.count(s.minutes, 'minute')}</span></li>)}</ol>
            <button type="button" className={open ? 'secondary' : 'primary'} onClick={start}>{t('Start, about {time}', { time: t.count(total, 'minute') })}</button>
            <p className="fine">{t('The times are rough estimates. You can skip a step, stop at any time and continue later.')}</p>
          </>
        ) : <p>{t('Nothing fits into this time. Choose a few more minutes.')}</p>}
      </section>
      {past.length > 0 && (
        <section>
          <h2>{t('Earlier sessions')}</h2>
          <ul className="rows compact">{past.map((s) => <li key={s.id}><a href={`#/study/${s.id}`}><span>{t.date(s.startedAt, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span><b>{t('{at} of {total}', { at: s.steps.filter((x) => x.state === 'done').length, total: s.steps.length })}</b></a></li>)}</ul>
        </section>
      )}
    </>
  )
}

function SectionStep({ step, flow }: { step: StudyStep; flow: Flow }) {
  const t = useT()
  const section = topicContent(step.topic)!.lesson.sections[+step.item - 1]
  return (
    <>
      <header className="small"><h1>{t(section.title)}</h1><p><bdi lang="en">{topicInfo(step.topic).title}</bdi></p></header>
      <Explain text={section.body} />
      {section.code && <Code code={section.code} />}
      <Dock back={flow.back}><button type="button" className="primary" onClick={flow.next}>{flow.label}</button></Dock>
    </>
  )
}

/** Adds the time of this visit to the session, also when the page is closed or hidden. */
function useSessionTime(id: string | undefined) {
  const from = useRef(0)
  useEffect(() => {
    if (!id) return
    from.current = clock.seconds()
    const save = () => {
      const now = clock.seconds()
      const more = Math.round(now - from.current)
      if (more < 1) return
      from.current = now
      update(id, (s) => ({ ...s, seconds: Math.min(s.seconds + more, 86_400) }))
    }
    const hide = () => { if (document.hidden) save() }
    document.addEventListener('visibilitychange', hide)
    return () => { document.removeEventListener('visibilitychange', hide); save() }
  }, [id])
}

/** Goes through the steps. Every answer and every step is saved at once, so closing the page loses nothing. */
export function StudyRunPage() {
  const t = useT()
  const { learning, attempts } = useStore()
  const session = running(learning.sessions)
  useSessionTime(session?.id)
  // The step stays while its answer is shown, and moves on only when the student does.
  const [at, setAt] = useState(() => {
    if (!session) return 0
    const place = placeOf(session)
    const step = session.steps[place]
    // Answered, and then the page was closed before going on.
    const answered = attempts.some((a) => a.session === session.id && a.topic === step.topic && a.item === step.item && (a.kind !== 'problem' || a.correct))
    return answered && place + 1 < session.steps.length ? place + 1 : place
  })
  // A problem that was solved before starts from an empty file again. Which ones is decided once, at the start of the step.
  const [solved] = useState(() => new Set(attempts.filter((a) => a.kind === 'problem' && a.correct && a.session !== session?.id).map((a) => `${a.topic}/${a.item}`)))
  if (!session) return <StudyPage />
  const step = session.steps[at]
  const last = at + 1 >= session.steps.length
  const move = (skip: boolean) => {
    const tried = step.kind === 'section' || getState().attempts.some((a) => a.session === session.id && a.topic === step.topic && a.item === step.item)
    update(session.id, (s) => ({ ...s, steps: s.steps.map((x, i) => (i < at && !x.state ? { ...x, state: 'done' } : i === at ? { ...x, state: skip || !tried ? 'skipped' : 'done' } : x)), ...(last && { endedAt: Date.now() }) }))
    if (last) go(`study/${session.id}`)
    else setAt(at + 1)
    window.scrollTo(0, 0)
  }
  const flow: Flow = {
    back: 'study',
    label: last ? t('Finish') : t('Next, {at} of {total}', { at: at + 2, total: session.steps.length }),
    next: () => move(false),
    draft: step.kind === 'problem' && solved.has(`${step.topic}/${step.item}`) ? `review/${step.topic}/problem/${step.item}/${session.startedAt}-${at}` : undefined,
    from: { session: session.id, ...(step.role === 'review' && { review: true as const }) },
  }
  const topic = topicContent(step.topic)!
  const props = { topic, id: step.item, flow }
  const content = exercises.get(`${step.topic}/${step.item}`)?.content
  return (
    <>
      <div className="session-bar">
        <span className="track" role="progressbar" aria-label={t('Place in the session')} aria-valuemin={0} aria-valuemax={session.steps.length} aria-valuenow={at}><span style={{ width: `${(at / session.steps.length) * 100}%` }} /></span>
        <p><b>{t(ROLES[step.role as Role] ?? 'Exercise')}</b> <span>{t('{at} of {total}', { at: at + 1, total: session.steps.length })}</span></p>
        <button type="button" className="link" onClick={() => move(true)}>{t('Skip')}</button>
        <a className="link" href="#/study">{t('Pause')}</a>
        <button type="button" className="link" onClick={() => { end(session.id); go(`study/${session.id}`) }}>{t('End')}</button>
      </div>
      {step.kind === 'section' && <SectionStep key={at} step={step} flow={flow} />}
      {step.kind === 'trace' && <TracePage key={at} {...props} />}
      {step.kind === 'bug' && <BugPage key={at} {...props} />}
      {step.kind === 'problem' && <ProblemPage key={at} {...props} />}
      {content?.kind === 'question' && <QuestionReview key={at} content={content} flow={flow} />}
    </>
  )
}

/** What happened in a session, counted from its answers. */
export function StudySummaryPage({ id }: { id: string }) {
  const t = useT()
  const learned = useLearning()
  const { learning, attempts } = useStore()
  const session = learning.sessions.find((s) => s.id === id)
  if (!session) return <StudyPage />
  const s = summarise(session, attempts, learned)
  const next = learned.advice[0]
  const links = (ids: string[]) => ids.map((x, i) => <span key={x}>{i > 0 && t.comma}<a href={`#/skills/${x}`} lang="en"><bdi>{conceptById.get(x)!.title}</bdi></a></span>)
  return (
    <>
      <header>
        <h1>{s.done === s.total ? t('Session done') : t('Session ended')}</h1>
        <p>{t.date(session.startedAt, { weekday: 'long', day: 'numeric', month: 'long' })}{t.comma}{t('{done} of {total} steps', { done: s.done, total: s.total })}</p>
      </header>
      <dl className="numbers">
        <div><dt>{t('Exercises answered')}</dt><dd>{s.answered}</dd></div>
        <div><dt>{t('Right')}</dt><dd>{s.right}</dd></div>
        <div><dt>{t('Code solved alone')}</dt><dd>{s.alone}</dd></div>
        <div><dt>{t('Code solved with help')}</dt><dd>{s.helped}</dd></div>
        <div><dt>{t('Active time')}<small>{t('An estimate. Hidden pages, long breaks and loading Java are left out.')}</small></dt><dd>{t.count(s.minutes, 'minute')}</dd></div>
      </dl>
      {s.concepts.length > 0 && <section><h2>{t('What you practised')}</h2><p>{links(s.concepts)}</p></section>}
      {s.weak.length > 0 && <section><h2>{t('Still needs work')}</h2><p>{links(s.weak)}</p></section>}
      {next && <section className="call"><h2>{t('Next')}: <AdviceTitle r={next} /></h2><p>{reasonOf(t, next)}</p><div className="pair"><a className="primary" href="#/study">{t('Plan the next session')}</a><a className="secondary" href={next.link}>{t('Do only this')}</a></div></section>}
      <section>
        <h2>{t('The steps')}</h2>
        <ol className="plan">{session.steps.map((x, i) => <li key={i} className={x.state ?? 'open'}><StepName step={x} /><span className="plan-time">{x.state === 'done' ? <b className="ok"><Icon name="check" />{t('Done')}</b> : x.state === 'skipped' ? t('Skipped') : t('Not reached')}</span></li>)}</ol>
      </section>
      <Dock back="study"><a className="primary" href="#/">{t('Back to Today')}</a></Dock>
    </>
  )
}
