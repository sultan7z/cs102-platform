import { useMemo, useState } from 'react'
import type { Question as Q } from '../../content/types.ts'
import { useT } from '../lib/i18n.tsx'
import { Code } from './Code.tsx'
import { Explain, Rich } from './Explain.tsx'

interface Props { question: Q; seed?: number; chosen?: number; reveal?: boolean; onChoose: (option: number) => void }

export function shuffled(count: number, seed: number) {
  const order = Array.from({ length: count }, (_, i) => i)
  let s = seed | 0
  for (let i = count - 1; i > 0; i--) {
    s = (Math.imul(s, 1103515245) + 12345) | 0
    const j = Math.floor(((s >>> 0) / 2 ** 32) * (i + 1));
    [order[i], order[j]] = [order[j], order[i]]
  }
  return order
}

export function Question({ question, seed, chosen, reveal, onChoose }: Props) {
  const t = useT()
  const [fallback] = useState(() => Math.floor(Math.random() * 1e6))
  const order = useMemo(() => shuffled(question.options.length, seed ?? fallback), [question, seed, fallback])
  const move = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]
    if (!step) return
    const all = [...e.currentTarget.querySelectorAll<HTMLButtonElement>('button:enabled')]
    all[(all.indexOf(document.activeElement as HTMLButtonElement) + step + all.length) % all.length]?.focus()
    e.preventDefault()
  }
  const outputs = question.proof === 'output'
  return (
    <section className="question">
      <h3 dir="ltr" lang="en"><Rich text={question.prompt} /></h3>
      {question.code && <Code code={question.code} />}
      <div className="options" role="radiogroup" aria-label={t('Answers')} dir="ltr" lang="en" onKeyDown={move}>
        {order.map((option) => {
          const verdict = !reveal ? '' : option === question.answer ? ' right' : option === chosen ? ' wrong' : ''
          return (
            <button key={option} type="button" role="radio" aria-checked={chosen === option} disabled={reveal} className={`option${verdict}${outputs ? ' mono' : ''}`} onClick={() => onChoose(option)}>
              <span>{question.options[option]}</span>
              {verdict && <b>{verdict === ' right' ? t('Correct') : t('Your answer')}</b>}
            </button>
          )
        })}
      </div>
      {reveal && <Explain text={question.why} />}
    </section>
  )
}
