import type { Loaded } from './load.ts'
import { useT } from '../lib/i18n.tsx'
import { Icon } from '../ui/Icon.tsx'
import { MOVING, valueText } from './describe.ts'
import type { Moving } from './engine.ts'
import { changes, references, slots } from './memory.ts'
import { Holders, type Selected, type View } from './Memory.tsx'

/** The last step, up to now, that changed this place or created this object. */
function lastChange({ timeline }: Loaded, key: string, now: number): number {
  for (let step = now; step > 0; step--) if (changes(timeline.at(step - 1), timeline.at(step)).has(key)) return step
  return 0
}

/** Facts about what was chosen. They stay while the student moves on, as long as the chosen thing exists. */
export function Inspector({ loaded, view, selected, onJump }: { loaded: Loaded; view: View; selected: Selected; onJump: (step: number) => void }) {
  const t = useT()
  const { state, alive, onSelect } = view
  const all = references(state)
  const slot = 'slot' in selected ? slots(state).find((s) => s.key === selected.slot) : undefined
  const object = 'object' in selected ? state.heap.find((o) => o.id === selected.object) : undefined
  if (!slot && !object) return null
  const step = lastChange(loaded, 'slot' in selected ? selected.slot : selected.object, state.step)
  const jump = <button type="button" className="link" onClick={() => onJump(step)}>{t('step {n}', { n: step + 1 })}</button>
  const caught = slot ? slot.kind === 'moving' && slot.name === 'caught' : all.some((r) => r.to === object!.id && r.slot.kind === 'moving' && r.slot.name === 'caught')
  const temporary = caught && <div><dt>{t('Only for a moment')}</dt><dd>{t('The JVM keeps this reference on the operand stack of the call until it is stored in the variable of catch. It is not a variable of the program.')}</dd></div>
  const target = slot?.value.kind === 'reference' ? state.heap.find((o) => o.id === (slot.value as { id: string }).id) : undefined
  return (
    <aside className="inspector" aria-label={t('Details')}>
      <h4>{slot?.kind === 'moving' ? <span>{t(MOVING[slot.name as Moving['from']])}</span> : <code dir="ltr">{slot ? slot.name : object!.id}</code>}<button type="button" className="tool" aria-label={t('Close')} onClick={() => onSelect(undefined)}><Icon name="cross" /></button></h4>
      {slot && (
        <dl>
          {slot.type && <div><dt>{t('Declared type')}</dt><dd><code dir="ltr">{slot.type}</code></dd></div>}
          <div><dt>{t('Holds')}</dt><dd>{slot.value.kind === 'reference' ? t('a reference') : slot.value.kind === 'null' ? t('no reference') : slot.value.kind === 'string' ? t('a string, which is an object that never changes and is drawn here in its place') : t('a primitive value')} <code dir="ltr">{valueText(slot.value)}</code></dd></div>
          {target && <div><dt>{t('Runtime type of the object')}</dt><dd><code dir="ltr">{target.type}</code></dd></div>}
          {temporary}
          <div><dt>{t('Last changed in')}</dt><dd>{jump}</dd></div>
        </dl>
      )}
      {object && (
        <dl>
          <div><dt>{t('Runtime type')}</dt><dd><code dir="ltr">{object.type}</code></dd></div>
          <div><dt>{t('Created in')}</dt><dd>{jump}</dd></div>
          <div><dt>{t('References to it')}</dt><dd>{alive.has(object.id) ? <Holders list={all.filter((r) => r.to === object.id)} flying={state.flying === object.id} /> : t('None that the program can still use. The object may be removed by garbage collection at a time that Java chooses.')}</dd></div>
          {temporary}
          <div><dt>{t('Label')}</dt><dd>{t('{id} is a name on this page. It is not an address.', { id: object.id })}</dd></div>
        </dl>
      )}
    </aside>
  )
}
