import { useEffect, useRef } from 'react'
import { useT } from '../lib/i18n.tsx'

const KEYS: [string, string][] = [
  ['Ctrl K', 'Search'],
  ['Ctrl Enter', 'Run the tests, or run main when there are none'],
  ['← →', 'Previous and next step while tracing'],
  ['Space', 'Play or pause in the visualizer'],
  ['Home', 'Back to the start in the visualizer'],
  ['Tab', 'Indent the code. Press Esc first to move out of the editor'],
  ['?', 'Show this list'],
]

const typing = (target: EventTarget | null) => target instanceof HTMLElement && !!target.closest('input, textarea, [contenteditable=true]')

export const ShortcutList = () => {
  const t = useT()
  return <dl className="shortcuts">{KEYS.map(([keys, does]) => <div key={keys}><dt dir="ltr"><kbd>{keys}</kbd></dt><dd>{t(does)}</dd></div>)}</dl>
}

export function Shortcuts() {
  const t = useT()
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      if (e.key === '?' && !typing(e.target) && !document.querySelector('dialog[open]')) dialog.current?.showModal()
    }
    window.addEventListener('keydown', keys)
    return () => window.removeEventListener('keydown', keys)
  }, [])
  return (
    <dialog ref={dialog} className="sheet" aria-labelledby="shortcut-title">
      <h2 id="shortcut-title">{t('Keyboard shortcuts')}</h2>
      <ShortcutList />
      <form method="dialog"><button className="secondary">{t('Close')}</button></form>
    </dialog>
  )
}
