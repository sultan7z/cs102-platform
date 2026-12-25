import type { Topic } from '../../content/types.ts'
import { useDraft } from '../lib/drafts.ts'
import { go } from '../lib/router.ts'
import { useStore } from '../lib/store.ts'
import { Workspace } from '../ui/Workspace.tsx'

export function PlayPage({ topic }: { topic: Topic }) {
  const { settings } = useStore()
  const { example } = topic.lesson
  const [draft, update] = useDraft(`${topic.id}/example`, example.files)
  return (
    <Workspace
      files={draft.files} onFiles={(files) => update({ files })} suggestions={settings.suggestions} onBack={() => go(`t/${topic.id}/lesson`)} backLabel="Lesson"
      header={<header className="small"><h1>{example.title}</h1><p>Change anything and run it.</p></header>}
    />
  )
}
