import type { Topic } from '../../content/types.ts'
import { useDraft } from '../lib/drafts.ts'
import { useT } from '../lib/i18n.tsx'
import { go } from '../lib/router.ts'
import { useStore } from '../lib/store.ts'
import { Workspace } from '../ui/Workspace.tsx'

export function PlayPage({ topic }: { topic: Topic }) {
  const t = useT()
  const { settings } = useStore()
  const { example } = topic.lesson
  const [draft, update] = useDraft(`${topic.id}/example`, example.files)
  return (
    <Workspace
      files={draft.files} onFiles={(files) => update({ files })} suggestions={settings.suggestions} onBack={() => go(`t/${topic.id}/lesson`)}
      header={<header className="small"><h1>{t(example.title)}</h1><p>{t('Change anything and run it.')}</p></header>}
    />
  )
}
