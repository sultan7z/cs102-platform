import { outline } from '../../content/course.ts'
import { topicGuides } from '../../content/guide-to-topics.ts'
import type { Topic } from '../../content/types.ts'
import { allQuestions, topicInfo } from '../lib/content.ts'
import { useT } from '../lib/i18n.tsx'
import { ACTIONS, LEVELS, partLink, PART_NAMES } from '../lib/links.ts'
import { latest, topicProgress } from '../lib/progress.ts'
import { minutesLeft, nextPart } from '../lib/stats.ts'
import { useStore } from '../lib/store.ts'
import { Rich } from '../ui/Explain.tsx'
import { Icon } from '../ui/Icon.tsx'
import { Parts } from '../ui/Parts.tsx'

export function TopicPage({ topic }: { topic: Topic }) {
  const t = useT()
  const { attempts } = useStore()
  const info = topicInfo(topic.id)
  const last = latest(attempts)
  const { parts } = topicProgress(topic, attempts)
  const next = nextPart(topic, attempts)
  const place = outline.indexOf(info)
  const state = (id: string) => {
    const attempt = last.get(`${topic.id}/${id}`)
    if (!attempt) return null
    return attempt.correct
      ? <b className="ok"><Icon name="check" />{t('Done')}</b>
      : <b className="again">{t('Try again')}</b>
  }
  const right = (ids: string[]) => {
    const n = ids.filter((id) => last.get(`${topic.id}/${id}`)?.correct).length
    return n > 0 && <b className={n === ids.length ? 'ok' : ''}>{n}/{ids.length}</b>
  }
  const list = (kind: 'trace' | 'bug' | 'problem', note: string, items: { id: string; title: string; level: keyof typeof LEVELS }[]) => items.length > 0 && (
    <section>
      <h2><Icon name={kind} />{t(PART_NAMES[kind])}</h2>
      <p className="fine">{t(note)}</p>
      <ul className="rows">
        {items.map((item) => (
          <li key={item.id}>
            <a href={partLink(topic.id, kind, item.id)}>
              <span><bdi lang="en">{item.title}</bdi><small>{t(LEVELS[item.level])}</small></span>
              {state(item.id)}
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
  return (
    <div className="topic">
      <header>
        <p>{t(info.weeks)}</p>
        <h1 lang="en"><bdi>{info.title}</bdi></h1>
        <p>{t(info.summary)}</p>
      </header>
      <section className="topic-state">
        <Parts parts={parts} labels />
        {next
          ? <div className="topic-next"><a className="primary" href={partLink(topic.id, next.kind, next.next)}>{t(ACTIONS[next.kind])}</a><p className="fine">{t('About {time} of work left. This is a rough estimate.', { time: t.count(minutesLeft(topic, attempts), 'minute') })}</p></div>
          : <p className="good">{t('Everything in this topic is right.')} {outline[place + 1] && <a href={`#/t/${outline[place + 1].id}`} lang="en"><bdi>{outline[place + 1].title}</bdi></a>}</p>}
      </section>
      <div className="topic-top">
        <section>
          <h2>{t('Learn')}</h2>
          <ul className="rows lead">
            <li><a href={partLink(topic.id, 'lesson')}><Icon name="lesson" /><span>{t('Lesson')}<small>{t('{parts} and a 3-question check', { parts: t.count(topic.lesson.sections.length, 'part') })}</small></span>{state('lesson')}</a></li>
            <li><a href={partLink(topic.id, 'question')}><Icon name="question" /><span>{t('Quiz')}<small>{t.count(allQuestions(topic).length, 'question')}</small></span>{right(allQuestions(topic).map((q) => q.id))}</a></li>
            {topic.guide && <li><a href={`#/t/${topic.id}/guide`}><Icon name="diagram" /><span>{t(topic.guide.title)}<small>{t('Compare {n} of them, then choose for {tasks} tasks', { n: topic.guide.cards.length, tasks: topic.guide.quiz.length })}</small></span>{right(topic.guide.quiz.map((q) => q.id))}</a></li>}
          </ul>
        </section>
        <section>
          <h2>{t('After this topic you can')}</h2>
          <ul className="goals">{topicGuides[topic.id].goals.map((g) => <li key={g.en}><Rich text={g[t.lang]} arabic={t.lang === 'ar'} /></li>)}</ul>
        </section>
      </div>
      <div className="lists">
        {list('trace', 'Predict the output before you see it.', topic.traces)}
        {list('bug', 'Choose the line that is wrong.', topic.bugs)}
        {list('problem', 'Your code runs against real tests.', topic.problems)}
      </div>
    </div>
  )
}
