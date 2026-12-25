import { classHighlighter, highlightCode } from '@lezer/highlight'
import { parser } from '@lezer/java'
import { useEffect, useMemo, useRef, type CSSProperties, type ReactNode } from 'react'

function highlight(code: string): ReactNode[][] {
  const lines: ReactNode[][] = [[]]
  highlightCode(
    code.trimEnd(),
    parser.parse(code),
    classHighlighter,
    (text, classes) => {
      const line = lines[lines.length - 1]
      line.push(classes ? <span key={line.length} className={classes}>{text}</span> : text)
    },
    () => lines.push([]),
  )
  return lines.map(([first, ...rest]) => {
    const indent = typeof first === 'string' ? /^\s+/.exec(first)?.[0] : undefined
    return indent ? [<span key="indent" className="indent">{indent}</span>, first!.toString().slice(indent.length), ...rest] : [first, ...rest]
  })
}

interface Props { code: string; name?: string; active?: number; marked?: number; onPick?: (line: number) => void }

export function Code({ code, name, active, marked, onPick }: Props) {
  const lines = useMemo(() => highlight(code), [code])
  const source = code.split('\n')
  const current = useRef<HTMLDivElement>(null)
  useEffect(() => { current.current?.scrollIntoView({ block: 'nearest', inline: 'start' }) }, [active])
  return (
    <figure className="code" dir="ltr">
      {name && <figcaption>{name}</figcaption>}
      <div className="lines" aria-label={name ? `Code in ${name}` : 'Code'} role="group">
          {lines.map((line, i) => {
            const n = i + 1
            const state = `${n === active ? ' active' : ''}${n === marked ? ' marked' : ''}`
            const hang = { '--hang': `${source[i].search(/\S|$/) + 4}ch` } as CSSProperties
            const body = <><i aria-hidden="true">{n}</i><span style={hang}>{line[0] || line.length > 1 ? line : '\u200b'}</span></>
            return onPick
              ? <button key={n} type="button" className={`line${state}`} onClick={() => onPick(n)} aria-pressed={n === marked}>{body}</button>
              : <div key={n} ref={n === active ? current : undefined} className={`line${state}`}>{body}</div>
          })}
      </div>
    </figure>
  )
}

export const Output = ({ text, label = 'Output' }: { text: string; label?: string }) => (
  <figure className="output" dir="ltr">
    <figcaption>{label}</figcaption>
    <pre tabIndex={0}>{text || ' '}</pre>
  </figure>
)
