import { Fragment, useState } from 'react'
import type { Text } from '../../content/types.ts'
import { useStore } from '../lib/store.ts'

/** Latin words, numbers and expressions such as "3 + 1 = 4" or "{3, 1}" that must keep their order inside Arabic. */
const LATIN = /(-?[[({"]*[A-Za-z0-9](?:[A-Za-z0-9\s+\-*/=<>(){}[\],.:;"'%!_]*[A-Za-z0-9)}\]"%!])?)/

const isolate = (text: string) => text.split(LATIN).map((part, i) => (i % 2 ? <bdi key={i} dir="ltr">{part}</bdi> : part))

export const Rich = ({ text, arabic }: { text: string; arabic?: boolean }) => (
  <>{text.split('`').map((part, i) => (i % 2 ? <code key={i} dir="ltr">{part}</code> : <Fragment key={i}>{arabic ? isolate(part) : part}</Fragment>))}</>
)

/** An explanation with its own English/Arabic switch. Settings decide which language comes first. */
export function Explain({ text }: { text: Text }) {
  const { settings } = useStore()
  const [chosen, choose] = useState<'en' | 'ar'>()
  const language = chosen ?? settings.language
  const arabic = language === 'ar'
  return (
    <div className="explain">
      <p lang={language} dir={arabic ? 'rtl' : 'ltr'}><Rich text={text[language]} arabic={arabic} /></p>
      <button type="button" className="switch" lang={arabic ? 'en' : 'ar'} onClick={() => choose(arabic ? 'en' : 'ar')}>{arabic ? 'English' : 'العربية'}</button>
    </div>
  )
}

/** English task text. Blank lines separate paragraphs. */
export const Prose = ({ text }: { text: string }) => <>{text.split('\n\n').map((p, i) => <p key={i}><Rich text={p} /></p>)}</>
