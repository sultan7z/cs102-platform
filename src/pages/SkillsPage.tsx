import { useEffect } from 'react'
import { useT } from '../lib/i18n.tsx'
import { useLearning } from '../lib/learn.ts'
import { ALONE, MASTERED, type Standing } from '../lib/mastery.ts'
import { go } from '../lib/router.ts'
import { conceptById } from '../lib/concepts.ts'
import { topicInfo } from '../lib/content.ts'
import { Icon } from '../ui/Icon.tsx'
import { ConceptList, percent, StandingMark, TopicStanding } from '../ui/Standing.tsx'

export const LEGEND: [Standing, string][] = [
  ['weak', 'You tried at least two exercises, and less than 60% of the work was right and your own.'],
  ['growing', 'It goes well so far, but something is still missing. Open a concept to see what.'],
  ['limited', 'Everything the app has about it here is right, but fewer than three different exercises are too little to be sure. That is a limit of the app, not of you.'],
  ['provisional', 'Everything is shown except that it stays. A question after a pause decides that.'],
  ['mastered', 'At least 80%, with code of your own where there is code, and still right after a pause.'],
]

/** What every number means and how it is made. Shown on request, because the words above are enough most of the time. */
function Meaning() {
  const t = useT()
  return (
    <section className="meaning" id="meaning">
      <h2>{t('What the numbers mean')}</h2>
      <details>
        <summary>{t('Finished is not the same as mastered')}</summary>
        <p>{t('Finished counts the work that is done. You can finish a lesson, all questions and all programs to trace without writing any code. That is 62.5% finished, but nobody can say yet that you can program it.')}</p>
      </details>
      <details>
        <summary>{t('How mastery is calculated')}</summary>
        <p>{t('Every concept gets points for what you showed: questions 15%, tracing 20%, finding bugs 15%, your own code 40%, and answers after a pause 10%. If a topic has no exercise of a kind, the others share its part. The mastery of a topic is the average of what you showed of its main concepts. Only exercises of the topic itself are needed, and those of later topics can add to it.')}</p>
        <p>{t('Harder exercises count more. A problem counts fully when you solve it alone, 70% with one or two hints, 50% with all hints, and 20% right after the solution. This is the same in an exam: your points stay, but a solution you had just read is not your own yet. After 3 days it counts fully again. Failed test runs on the way cost nothing. A later solution without help replaces the older one step by step.')}</p>
        <p>{t('Repeating the same exercise on one day changes nothing. Missing work keeps the number low, but it is not a mistake.')}</p>
      </details>
      <details>
        <summary>{t('When a topic counts as mastered')}</summary>
        <p>{t('Mastery of {mastery}, {code} of the code without help, enough answers about every main concept, no weak concept that it builds on, and right answers after a pause.', { mastery: percent(MASTERED), code: percent(ALONE) })}</p>
      </details>
      <details>
        <summary>{t('How sure the app is')}</summary>
        <p>{t('One right answer proves little. Little evidence means fewer than three exercises or only one kind. Strong evidence needs five or more, on different days, with code and with an answer after a pause.')}</p>
        <p>{t('Repeating one exercise shows that you remember it, not that you know the whole concept. Under three different exercises the app gives no number for a concept.')}</p>
      </details>
      <p className="fine">{t('These rules were chosen for this app. They are not a scientific measurement and not an expected grade.')}</p>
    </section>
  )
}

export function SkillsPage({ open }: { open?: string }) {
  const t = useT()
  const learned = useLearning()
  const { mastery } = learned
  const known = open && conceptById.has(open) ? open : undefined
  useEffect(() => { if (known) document.getElementById(`concept-${known}`)?.scrollIntoView({ block: 'center' }) }, [known])
  const weak = [...mastery.concepts.values()].filter((c) => c.standing === 'weak').sort((a, b) => a.performance! - b.performance!)
  const topics = [...mastery.topics.values()]
  const started = topics.some((x) => x.standing !== 'new')
  const show = (id?: string) => go(id ? `skills/${id}` : 'skills')
  const place = known && conceptById.get(known)!.topic
  return (
    <>
      <header><h1>{t('Skills')}</h1><p>{started ? t('What your answers show about every concept of the course. An estimate from practice, not a grade.') : t('Every topic is made of a few concepts. After your first exercises you see here which ones you know and which need work.')}</p></header>
      <div className="with-aside">
        <div>
          {topics.map((s) => (
            <details key={`${s.topic.id}${place === s.topic.id}`} className="skill-topic" open={place === s.topic.id || undefined}>
              <summary>
                <b lang="en" dir="ltr">{topicInfo(s.topic.id).title}</b>
                <span className="skill-numbers">{t('Mastery {n}', { n: percent(s.mastery) })}<small>{t('Finished {n}', { n: percent(s.completion) })}</small></span>
                <TopicStanding state={s} />
                <Icon name="down" />
              </summary>
              <ConceptList states={s.concepts} learned={learned} open={known} onOpen={show} />
            </details>
          ))}
        </div>
        <aside>
          {weak.length > 0 && (
            <section>
              <h2>{t('Weak concepts')}</h2>
              <ul className="rows compact">{weak.slice(0, 6).map((c) => <li key={c.concept.id}><a href={`#/skills/${c.concept.id}`}><span><bdi lang="en">{c.concept.title}</bdi><small><bdi lang="en">{topicInfo(c.concept.topic).title}</bdi></small></span><b className="again">{percent(c.performance)}</b></a></li>)}</ul>
            </section>
          )}
          <section>
            <h2>{t('The words')}</h2>
            <dl className="words">{LEGEND.map(([id, text]) => <div key={id}><dt><StandingMark standing={id} /></dt><dd>{t(text)}</dd></div>)}</dl>
          </section>
          <Meaning />
        </aside>
      </div>
    </>
  )
}
