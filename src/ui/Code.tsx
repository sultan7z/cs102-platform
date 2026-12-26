import { useT } from '../lib/i18n.tsx'
import { classHighlighter, highlightCode } from '@lezer/highlight'
import { parser } from '@lezer/java'
import { useEffect, useMemo, useRef, type CSSProperties, type ReactNode } from 'react'

type Token = [text: string, classes: string]

function highlight(code: string): Token[][] {
  const lines: Token[][] = [[]]
  highlightCode(
    code.trimEnd(),
    parser.parse(code),
    classHighlighter,
    (text, classes) => { lines[lines.length - 1].push([text, classes]) },
    () => lines.push([]),
  )
  return lines
}

const draw = (tokens: Token[]) => tokens.map(([text, classes], i): ReactNode => (classes ? <span key={i} className={classes}>{text}</span> : text))

/** The tokens between two columns, which count from 1. The second one is not included. */
function cut(tokens: Token[], from: number, to: number): Token[] {
  let at = 1
  return tokens.flatMap(([text, classes]): Token[] => {
    const part = text.slice(Math.max(0, from - at), Math.max(0, to - at))
    at += text.length
    return part ? [[part, classes]] : []
  })
}

const drawPiece = (tokens: Token[], [from, to]: [number, number]) => <>{draw(cut(tokens, 1, from))}<mark>{draw(cut(tokens, from, to))}</mark>{draw(cut(tokens, to, Infinity))}</>

interface Props {
  code: string
  name?: string
  active?: number
  /** The columns of the active line that are meant. */
  piece?: [from: number, to: number]
  marked?: number
  onPick?: (line: number) => void
}

export function Code({ code, name, active, piece, marked, onPick }: Props) {
  const t = useT()
  const lines = useMemo(() => highlight(code), [code])
  const source = code.split('\n')
  const current = useRef<HTMLDivElement>(null)
  useEffect(() => { current.current?.scrollIntoView({ block: 'nearest', inline: 'start' }) }, [active])
  return (
    <figure className="code" dir="ltr">
      {name && <figcaption>{name}</figcaption>}
      <div className="lines" aria-label={name ? t('Code in {name}', { name }) : t('Code')} role="group">
          {lines.map((line, i) => {
            const n = i + 1
            const state = `${n === active ? ' active' : ''}${n === marked ? ' marked' : ''}`
            const hang = { '--hang': `${source[i].search(/\S|$/) + 4}ch` } as CSSProperties
            const body = <><i aria-hidden="true">{n}</i><span style={hang}>{!line.length ? '\u200b' : piece && n === active ? drawPiece(line, piece) : draw(line)}</span></>
            return onPick
              ? <button key={n} type="button" className={`line${state}`} onClick={() => onPick(n)} aria-pressed={n === marked}>{body}</button>
              : <div key={n} ref={n === active ? current : undefined} className={`line${state}`}>{body}</div>
          })}
      </div>
    </figure>
  )
}

export function Output({ text, label }: { text: string; label?: string }) {
  const t = useT()
  return (
    <figure className="output" dir="ltr">
      <figcaption dir="auto">{label ?? t('Output')}</figcaption>
      <pre tabIndex={0}>{text || ' '}</pre>
    </figure>
  )
}
