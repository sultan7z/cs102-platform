import { conceptById, exercisesOf, sectionLink } from '../lib/concepts.ts'
import { topicInfo } from '../lib/content.ts'
import { useT, type T } from '../lib/i18n.tsx'
import { ALONE, MASTERED, type ConceptState, type Condition, type Confidence, type Standing, type TopicState } from '../lib/mastery.ts'
import { PART_NAMES } from '../lib/links.ts'
import type { Learned } from '../lib/learn.ts'
import { linkTo, nextFor } from '../lib/recommend.ts'
import { Rich } from './Explain.tsx'
import { Icon } from './Icon.tsx'

export const STANDING: Record<Standing, string> = {
  new: 'Not started', unclear: 'Too early to say', weak: 'Needs work', growing: 'On the way', provisional: 'Mastered for now', mastered: 'Mastered',
}
export const CONFIDENCE: Record<Confidence, string> = { none: 'No evidence yet', limited: 'Little evidence', developing: 'Some evidence', strong: 'Strong evidence' }

export const percent = (n: number | undefined) => (n === undefined ? '–' : `${Math.round(n * 100)}%`)

export function StandingMark({ standing }: { standing: Standing }) {
  const t = useT()
  return <b className={`standing ${standing}`}>{standing === 'mastered' && <Icon name="check" />}{t(STANDING[standing])}</b>
}

/** What a topic still needs before it counts as mastered. */
export function conditionText(t: T, c: Condition, s: TopicState): string {
  const value = percent(c.value)
  switch (c.id) {
    case 'shown': return t('Mastery of at least {goal}, now {value}', { goal: percent(MASTERED), value })
    case 'alone': return s.independent === undefined && s.code.unknown > 0
      ? t('Code solved without help, at least {goal}. How much help your older solutions had was not saved, so solve one again.', { goal: percent(ALONE) })
      : t('Code solved without help, at least {goal}, now {value}', { goal: percent(ALONE), value })
    case 'evidence': return c.met ? t('Enough answers about every main concept') : t('More answers about {n} of the main concepts', { n: c.concepts.length })
    case 'needs': return c.met ? t('No weak concept that this topic builds on') : t('Refresh what this topic builds on: {list}', { list: t.list(c.concepts.map((id) => conceptById.get(id)!.title)) })
    case 'kept': return c.value === undefined ? t('Right answers after a pause of 3 days or more, none yet') : t('Right answers after a pause of 3 days or more, now {value}', { value })
  }
}

/** The numbers of one topic. Each one has its own sentence, because they are easy to confuse. */
export function TopicNumbers({ state }: { state: TopicState }) {
  const t = useT()
  const { code } = state
  const rows: [string, string, string][] = [
    [t('Finished'), percent(state.completion), t('Share of the work that is done. It says nothing about how well.')],
    [t('Right answers'), percent(state.accuracy), t('Exercises you tried whose newest answer is right.')],
    [t('Code without help'), percent(state.independent), code.tried === 0 ? t('No code problem tried yet.') : code.unknown > 0 ? t('{alone} solved alone, {helped} with help, {unknown} older ones where the help was not saved.', { alone: code.alone, helped: code.helped, unknown: code.unknown }) : t('{alone} solved alone, {helped} with help. Counted out of {goal} problems or more.', { alone: code.alone, helped: code.helped, goal: Math.min(5, code.offered) })],
    [t('Code with help'), percent(state.assisted), t('How much of the work was yours when you used hints or saw the solution.')],
    [t('Still known after a pause'), percent(state.kept.quality), state.kept.tried ? t('{answers} after 3 days or more.', { answers: t.count(state.kept.tried, 'answer') }) : t('Not measured yet. It needs answers after 3 days or more.')],
  ]
  return (
    <dl className="numbers">
      {rows.map(([name, value, note]) => <div key={name}><dt>{name}<small>{note}</small></dt><dd>{value}</dd></div>)}
    </dl>
  )
}

/** One concept: what was shown, what is missing and what to do next. */
export function ConceptDetails({ state, learned }: { state: ConceptState; learned: Learned }) {
  const t = useT()
  const { concept, kinds, code } = state
  const next = nextFor(concept.id, { works: learned.works, now: Date.now(), visited: learned.visited }, ['trace', 'bug', 'question', 'problem'])
  const link = sectionLink(concept)
  const { main } = exercisesOf(concept.id)
  return (
    <div className="concept-details">
      <p><Rich text={concept.about[t.lang]} arabic={t.lang === 'ar'} /></p>
      <p className="advice-goal">{t('Goal:')} <Rich text={concept.goal[t.lang]} arabic={t.lang === 'ar'} /></p>
      <dl className="numbers small">
        {kinds.filter((k) => k.offered || k.tried > 0).map((k) => <div key={k.kind}><dt>{t(PART_NAMES[k.kind])}</dt><dd>{k.tried ? t('{right} of {tried} right', { right: k.right, tried: k.tried }) : t('Not tried')}</dd></div>)}
        {code.offered > 0 && <div><dt>{t('Code without help')}</dt><dd>{code.alone}</dd></div>}
        <div><dt>{t('Still known after a pause')}</dt><dd>{state.kept.tried ? percent(state.kept.quality) : t('Not measured')}</dd></div>
        <div><dt>{t('How sure this is')}</dt><dd>{t(CONFIDENCE[state.confidence])}</dd></div>
      </dl>
      {main.length === 0 ? <p className="fine">{t('This concept has a lesson part, but no exercise of its own yet.')}</p> : main.length < 3 && <p className="fine">{t('There are only {exercises} about this concept, so this stays a rough estimate.', { exercises: t.count(main.length, 'exercise') })}</p>}
      {concept.needs.length > 0 && <p className="fine">{t('Builds on')} {concept.needs.map((id, i) => <span key={id}>{i > 0 && t.comma}<a href={`#/skills/${id}`} lang="en"><bdi>{conceptById.get(id)!.title}</bdi></a></span>)}</p>}
      <div className="details-actions">
        {next && <a className="primary" href={linkTo(next.topic, next.kind, next.id)}>{t('Practise this')}</a>}
        {link && <a className="secondary" href={link}>{t('Read this part')}</a>}
        <a className="secondary" href={`#/study/new/${concept.id}`}>{t('Study session about it')}</a>
      </div>
      <p className="fine"><a href={`#/t/${concept.topic}`} lang="en"><bdi>{topicInfo(concept.topic).title}</bdi></a></p>
    </div>
  )
}

export function ConceptList({ states, learned, open, onOpen }: { states: ConceptState[]; learned: Learned; open?: string; onOpen: (id?: string) => void }) {
  const t = useT()
  return (
    <ul className="concepts">
      {states.map((s) => {
        const selected = open === s.concept.id
        return (
          <li key={s.concept.id} id={`concept-${s.concept.id}`} className={selected ? 'open' : ''}>
            <button type="button" aria-expanded={selected} onClick={() => onOpen(selected ? undefined : s.concept.id)}>
              <span lang="en" dir="ltr">{s.concept.title}</span>
              <span className="meter" role="img" aria-label={t('Mastery {n}', { n: percent(s.mastery) })}><i style={{ width: percent(s.mastery) }} /></span>
              <StandingMark standing={s.standing} />
              <Icon name="down" />
            </button>
            {selected && <ConceptDetails state={s} learned={learned} />}
          </li>
        )
      })}
    </ul>
  )
}
