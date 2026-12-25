import { useEffect, useRef, useState } from 'react'
import type { Files } from '../../content/types.ts'
import { getState, saveDraft, type Draft } from './store.ts'

const SAVE_AFTER_MS = 400

/** Code being edited, saved shortly after typing stops and whenever the page is hidden. */
export function useDraft(id: string, starter: Files) {
  const [draft, setDraft] = useState<Draft>(() => {
    const saved = getState().drafts[id]
    const usable = saved && Object.keys(starter).every((name) => name in saved.files)
    return usable ? saved : { id, files: starter, hints: 0, tried: [] }
  })
  const pending = useRef<Draft>(undefined)
  const flush = () => {
    if (pending.current) saveDraft(pending.current)
    pending.current = undefined
  }
  const update = (patch: Partial<Draft>) => {
    setDraft((old) => (pending.current = { ...old, ...patch }))
  }
  useEffect(() => { const t = setTimeout(flush, SAVE_AFTER_MS); return () => clearTimeout(t) }, [draft])
  useEffect(() => {
    document.addEventListener('visibilitychange', flush)
    return () => { document.removeEventListener('visibilitychange', flush); flush() }
  }, [])
  return [draft, update] as const
}
