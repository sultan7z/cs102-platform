import { useState } from 'react'
import type { Text } from '../../content/types.ts'
import { useStore } from '../lib/store.ts'

export const Rich = ({ text }: { text: string }) => (
  <>{text.split('`').map((part, i) => (i % 2 ? <code key={i} dir="ltr">{part}</code> : part))}</>
)

/** An explanation with its own English/Arabic switch. Settings decide which language comes first. */
export function Explain({ text }: { text: Text }) {
  const { settings } = useStore()
  const [chosen, choose] = useState<'en' | 'ar'>()
  const language = chosen ?? settings.language
  const arabic = language === 'ar'
  return (
    <div className="explain">
      <p lang={language} dir={arabic ? 'rtl' : 'ltr'}><Rich text={text[language]} /></p>
      <button type="button" className="switch" lang={arabic ? 'en' : 'ar'} onClick={() => choose(arabic ? 'en' : 'ar')}>{arabic ? 'English' : 'العربية'}</button>
    </div>
  )
}
