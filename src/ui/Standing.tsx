import { conceptById, exercisesOf, sectionLink } from '../lib/concepts.ts'
import { topicInfo } from '../lib/content.ts'
import { useT, type T } from '../lib/i18n.tsx'
import { ALONE, MASTERED, type ConceptState, type Condition, type Confidence, type Standing, type TopicState, type Want } from '../lib/mastery.ts'
import { PART_NAMES } from '../lib/links.ts'
import type { Learned } from '../lib/learn.ts'
import { nextFor, practiceLink, stepFor } from '../lib/recommend.ts'
import { Rich } from './Explain.tsx'
import { Icon } from './Icon.tsx'

export const STANDING: Record<Standing, string> = {
  new: 'Not started', unclear: 'Too early to say', weak: 'Needs work', growing: 'On the way', limited: 'Right, but few exercises', provisional: 'Mastered for now', mastered: 'Mastered',
}
export const CONFIDENCE: Record<Confidence, string> = { none: 'No evidence yet', limited: 'Little evidence', developing: 'Some evidence', strong: 'Strong evidence' }

/** What a topic on the way is missing, in a few words. */
const MISSING: Record<Condition['id'], string> = { shown: 'Missing: more exercises', alone: 'Missing: code without help', evidence: 'Missing: answers about some concepts', needs: 'Missing: an earlier topic', kept: 'Missing: answers after a pause' }
export const WANTS: Record<Want, string> = {
  retry: 'Get the exercises right that were wrong at the last try.', code: 'Solve its code problems without help.', harder: 'Solve one that is harder than easy.',
  more: 'Try the exercises that are still open.', pause: 'Answer again after a pause of 3 days or more.', again: 'Answer again in a few days. Right again soon after a mistake or with help counts less.',
}

export const percent = (n: number | undefined) => (n === undefined ? '–' : `${Math.round(n * 100)}%`)

export function StandingMark({ standing }: { standing: Standing }) {
  const t = useT()
  return <b className={`standing ${standing}`}>{standing === 'mastered' && <Icon name="check" />}{t(STANDING[standing])}</b>
}

/** The word for a topic. On the way always says what is missing, so that a high number next to it is no riddle. */
export function TopicStanding({ state }: { state: TopicState }) {
  const t = useT()
  const open = state.standing === 'growing' && state.conditions.find((c) => !c.met)
  return <span className="topic-standing"><StandingMark standing={state.standing} />{open && <small>{t(MISSING[open.id])}</small>}</span>
}

/** What helps with one open condition: a link, or the day from which it can be shown. */
export function ConditionStep({ state, condition, learned }: { state: TopicState; condition: Condition; learned: Learned }) {
  const t = useT()
  const step = condition.met || state.standing === 'new' ? undefined : stepFor(state, condition, learned, Date.now())
  if (!step) return null
  if (step.kind === 'wait') return <small>{t('Possible from {date}.', { date: t.date(step.day * 86_400_000, { weekday: 'long', day: 'numeric', month: 'long' }) })}</small>
  return <a href={step.link}>{t(step.kind === 'section' ? 'Read this part again' : 'Practise this')}{step.concept && <span className="sr">{t.comma}<bdi lang="en">{conceptById.get(step.concept)!.title}</bdi></span>}</a>
}

/** Concepts for which the topic itself has too little. The number of the topic is not lower because of them. */
export function ThinConcepts({ state }: { state: TopicState }) {
  const t = useT()
  if (!state.thin.length) return null
  return <p className="fine">{t('You tried everything here about these concepts, and it is still too little to be sure of them: {list}. That is a limit of the app. Your work counts in full.', { list: t.list(state.thin.map((id) => conceptById.get(id)!.title)) })}</p>
}

/** Why a concept has too little evidence, and whose turn it is. */
function gapText(t: T, { concept, gap }: ConceptState, tried: Learned['works']): string | undefined {
  const { main } = exercisesOf(concept.id)
  const open = main.filter((e) => !tried.get(e.key)?.seen.length)
  switch (gap) {
    case 'activity': return t('Too little to judge it yet. Open in this topic: {exercises}.', { exercises: t.count(open.filter((e) => e.topic === concept.topic).length, 'exercise') })
    case 'later': return t('You tried everything about it in this topic. More comes in {topics}, and then the app can say more.', { topics: t.list([...new Set(open.map((e) => topicInfo(e.topic).title))]) })
    case 'content': return t('The app has only {exercises} about this concept. That is too few to be sure, and it says nothing about you.', { exercises: t.count(main.length, 'exercise') })
  }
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
  const gap = gapText(t, state, learned.works)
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
      {gap && <p className="fine">{gap}</p>}
      {state.standing !== 'new' && state.wants.length > 0 && <><p>{t('What helps now:')}</p><ul className="goals">{state.wants.map((w) => <li key={w}>{t(WANTS[w])}</li>)}</ul></>}
      {!main.some((e) => e.kind === 'problem') && <p className="fine">{t('There is no code problem for it yet, so this shows that you can read it, not that you can write it.')}</p>}
      {concept.needs.length > 0 && <p className="fine">{t('Builds on')} {concept.needs.map((id, i) => <span key={id}>{i > 0 && t.comma}<a href={`#/skills/${id}`} lang="en"><bdi>{conceptById.get(id)!.title}</bdi></a></span>)}</p>}
      <div className="details-actions">
        {next && <a className="primary" href={practiceLink(next, learned.works)}>{t('Practise this')}</a>}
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
              <span className={`meter${s.mastery === undefined ? ' unsure' : ''}`} role="img" aria-label={s.mastery === undefined ? t('Shown so far {n}, too little to be sure', { n: percent(s.shown) }) : t('Mastery {n}', { n: percent(s.mastery) })}><i style={{ width: percent(s.shown) }} /></span>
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
