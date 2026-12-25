import { useEffect, useMemo, useRef, useState } from 'react'
import { useT } from '../lib/i18n.tsx'
import { find, searchIndex, type Hit } from '../lib/search.ts'
import { Icon, type IconName } from './Icon.tsx'

const ICONS: Record<Hit['kind'], IconName> = { page: 'next', topic: 'path', lesson: 'lesson', question: 'question', trace: 'trace', bug: 'bug', problem: 'problem' }

export function Search({ open, onOpen }: { open: boolean; onOpen: (open: boolean) => void }) {
  const t = useT()
  const dialog = useRef<HTMLDialogElement>(null)
  const [query, setQuery] = useState('')
  const [at, setAt] = useState(0)
  const index = useMemo(() => (open ? searchIndex(t) : []), [open, t])
  const hits = useMemo(() => (query.trim() ? find(index, query) : index.filter((h) => h.kind === 'topic' || h.kind === 'page')), [index, query])

  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); onOpen(true) }
    }
    window.addEventListener('keydown', keys, true)
    return () => window.removeEventListener('keydown', keys, true)
  }, [])
  useEffect(() => {
    if (open && !dialog.current?.open) { setQuery(''); setAt(0); dialog.current?.showModal() }
    if (!open) dialog.current?.close()
  }, [open])
  useEffect(() => { dialog.current?.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' }) }, [at])

  const openHit = (hit?: Hit) => {
    if (!hit) return
    onOpen(false)
    location.hash = hit.href
  }
  const keys = (e: React.KeyboardEvent) => {
    if (e.nativeEvent.isComposing) return
    if (e.key === 'ArrowDown') setAt(Math.min(at + 1, hits.length - 1))
    else if (e.key === 'ArrowUp') setAt(Math.max(at - 1, 0))
    else if (e.key === 'Enter') openHit(hits[at])
    else return
    e.preventDefault()
  }
  return (
    <dialog ref={dialog} className="search" aria-label={t('Search')} onClose={() => onOpen(false)} onClick={(e) => { if (e.target === dialog.current) onOpen(false) }}>
      <div className="search-box">
        <div className="search-field">
          <Icon name="search" />
          <input
            type="text" role="combobox" aria-expanded aria-controls="hits" aria-activedescendant={hits[at] && `hit-${at}`} aria-label={t('Search topics and exercises')} placeholder={t('Topic, exercise or Java word')}
            dir="auto" autoComplete="off" autoCapitalize="off" spellCheck={false} value={query} onChange={(e) => { setQuery(e.target.value); setAt(0) }} onKeyDown={keys}
          />
          <button type="button" className="tool" aria-label={t('Close')} onClick={() => onOpen(false)}><Icon name="cross" /></button>
        </div>
        <ul id="hits" role="listbox" aria-label={t('Results')}>
          {hits.map((hit, i) => (
            <li key={`${hit.kind}${hit.href}${hit.title}`} id={`hit-${i}`} role="option" aria-selected={i === at} onPointerMove={() => { if (i !== at) setAt(i) }} onClick={() => openHit(hit)}>
              <Icon name={ICONS[hit.kind]} /><span><bdi>{hit.title}</bdi><small><bdi>{hit.note}</bdi></small></span>
            </li>
          ))}
        </ul>
        {!hits.length && <p className="fine" role="status">{t('Nothing found. Try one Java word, such as super or ArrayList.')}</p>}
      </div>
    </dialog>
  )
}
