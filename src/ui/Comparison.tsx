import { useT } from '../lib/i18n.tsx'
import { compareOutput } from '../lib/progress.ts'

export function Comparison({ expected, given, labels }: { expected: string; given: string; labels?: [string, string] }) {
  const t = useT()
  const [mine, real] = labels ?? [t('You'), t('Java')]
  const { lines } = compareOutput(expected, given)
  return (
    <div className="compare" dir="ltr">
      <p className="head"><span>{mine}</span><span>{real}</span></p>
      {lines.map((l, i) => (
        <p key={i} className={l.same ? 'same' : 'diff'}>
          <span>{l.got ?? <em>{t('missing')}</em>}</span><span>{l.want ?? <em>{t('nothing here')}</em>}</span>
        </p>
      ))}
    </div>
  )
}
