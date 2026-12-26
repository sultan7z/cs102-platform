import { useState } from 'react'
import type { Text } from '../../content/types.ts'
import { useT, type Lang } from '../lib/i18n.tsx'
import { useStore } from '../lib/store.ts'
import { Rich } from '../ui/Explain.tsx'
import { Icon } from '../ui/Icon.tsx'
import type { ExecutionExplanation } from './explain.ts'
import type { Question } from './questions.ts'

export interface Guess { step: number; given: string }

const Say = ({ text, lang }: { text: Text; lang: Lang }) => <p lang={lang} dir={lang === 'ar' ? 'rtl' : 'ltr'}><Rich text={text[lang]} arabic={lang === 'ar'} /></p>

/** One switch for all texts of the visualizer, like the one under every explanation of the app. */
export function useSpeech(): [Lang, () => void] {
  const { settings } = useStore()
  const [chosen, choose] = useState<Lang>()
  const lang = chosen ?? settings.language
  return [lang, () => choose(lang === 'ar' ? 'en' : 'ar')]
}

export const Switch = ({ lang, onSwitch }: { lang: Lang; onSwitch: () => void }) => <button type="button" className="switch" lang={lang === 'ar' ? 'en' : 'ar'} onClick={onSwitch}>{lang === 'ar' ? 'English' : 'العربية'}</button>

/** The question before an event. Answers live only on this page and are never saved. */
export function Ask({ question, lang, onAnswer, onSkip }: { question: Question; lang: Lang; onAnswer: (given: string) => void; onSkip: () => void }) {
  const t = useT()
  return (
    <section className="ask" aria-label={t('Your prediction')}>
      <h3>{t('What do you think?')}</h3>
      <Say text={question.checkpoint.question} lang={lang} />
      <div className="answers" dir="ltr">{question.checkpoint.options.map((o) => <button key={o} type="button" className="option mono" onClick={() => onAnswer(o)}><span>{o}</span></button>)}</div>
      <p className="fine">{t('Only for you. It is not saved and changes no result.')} <button type="button" className="link" onClick={onSkip}>{t('Skip and show it')}</button></p>
    </section>
  )
}

export function Verdict({ question, guess, lang }: { question: Question; guess: Guess; lang: Lang }) {
  const t = useT()
  const right = guess.given === question.answer
  return (
    <section className={`verdict ${right ? 'right' : 'wrong'}`} role="status">
      <p><Icon name={right ? 'check' : 'cross'} /><b>{right ? t('Right') : t('Not this time')}</b></p>
      {!right && <p>{t('You said')} <code dir="ltr">{guess.given}</code>{t.comma}{t('Java gives')} <code dir="ltr">{question.answer}</code></p>}
      <Say text={question.checkpoint.mistake} lang={lang} />
    </section>
  )
}

export function Explanation({ say, lang }: { say: ExecutionExplanation; lang: Lang }) {
  const t = useT()
  return (
    <div className="say">
      <Say text={say.what} lang={lang} />
      {say.why && <><h3>{t('Why')}</h3><Say text={say.why} lang={lang} /></>}
      {say.mistake && <div className="mistake-note"><h3>{t('Common mistake')}</h3><Say text={say.mistake} lang={lang} /></div>}
      {say.deeper && <details><summary>{t('More about it')}</summary><Say text={say.deeper} lang={lang} /></details>}
    </div>
  )
}
