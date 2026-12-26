import type { Topic } from '../../content/types.ts'
import { topicInfo } from '../lib/content.ts'
import { useT } from '../lib/i18n.tsx'
import { Dock } from '../ui/Layout.tsx'

/** A link to an exercise that is not there, for example an old bookmark. */
export function MissingPage({ topic }: { topic: Topic }) {
  const t = useT()
  return (
    <>
      <header><h1>{t('This exercise does not exist')}</h1><p>{t('The link may be old or incomplete. Your progress is not affected.')}</p></header>
      <p>{t('Everything else about this topic is here:')} <a href={`#/t/${topic.id}`} lang="en"><bdi>{topicInfo(topic.id).title}</bdi></a></p>
      <Dock back={`t/${topic.id}`}><a className="primary" href={`#/t/${topic.id}`}>{t('Open the topic')}</a></Dock>
    </>
  )
}
