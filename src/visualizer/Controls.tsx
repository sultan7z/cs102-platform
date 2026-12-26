import { useT } from '../lib/i18n.tsx'
import { Icon } from '../ui/Icon.tsx'
import { SPEEDS, type Playback, type PlaybackState, type Speed } from './playback.ts'

interface Props { playback: Playback; now: PlaybackState; length: number; name: string; questions: ReadonlySet<number>; back: string }

/** Playback and timeline, always in the same place under the thumb. */
export function Controls({ playback, now, length, name, questions, back }: Props) {
  const t = useT()
  const { step, playing, speed, asking } = now
  const last = length - 1
  const button = (label: string, icon: 'restart' | 'back' | 'next', act: () => void, disabled: boolean) => <button type="button" className="tool" aria-label={label} title={label} disabled={disabled} onClick={act}><Icon name={icon} /></button>
  return (
    <div className="dock actions viz-dock" role="group" aria-label={t('Playback')}>
      <a className="back" href={`#/${back}`} aria-label={t('Back to all programs')} title={t('Back to all programs')}><Icon name="cross" /></a>
      <div className="transport">
        {button(t('Restart'), 'restart', playback.restart, step === 0 && asking === undefined)}
        {button(t('Previous event'), 'back', playback.previous, step === 0 && asking === undefined)}
        <button type="button" className="primary play" aria-label={playing ? t('Pause') : t('Play')} title={playing ? t('Pause') : t('Play')} disabled={asking !== undefined} onClick={playback.toggle}><Icon name={playing ? 'pause' : 'play'} /></button>
        {button(t('Next event'), 'next', playback.next, step >= last || asking !== undefined)}
      </div>
      <div className="timeline">
        <span className="slider">
          <input type="range" min={0} max={last} value={step} aria-label={t('Step')} aria-valuetext={`${t('{at} of {total}', { at: step + 1, total: length })}, ${name}`} onChange={(e) => playback.jump(Number(e.target.value))} />
          <span className="marks" aria-hidden="true">{[...questions].map((q) => <i key={q} style={{ insetInlineStart: `${(q / last) * 100}%` }} />)}</span>
        </span>
        <output className="place" dir="ltr">{step + 1} / {length}</output>
      </div>
      <select className="speed" aria-label={t('Speed')} value={speed} onChange={(e) => playback.setSpeed(Number(e.target.value) as Speed)}>
        {SPEEDS.map((s) => <option key={s} value={s}>{s}x</option>)}
      </select>
    </div>
  )
}
