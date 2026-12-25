import { useT } from '../lib/i18n.tsx'

interface Props { label: string; value: number; step?: number; min?: number; max: number; onChange: (value: number) => void }

export function Stepper({ label, value, step = 1, min = 0, max, onChange }: Props) {
  const t = useT()
  return (
    <div className="stepper-row" role="group" aria-label={label}>
      <span>{label}</span>
      <button type="button" aria-label={t('Less: {label}', { label })} disabled={value <= min} onClick={() => onChange(Math.max(min, value - step))}>−</button>
      <output>{value}</output>
      <button type="button" aria-label={t('More: {label}', { label })} disabled={value >= max} onClick={() => onChange(Math.min(max, value + step))}>+</button>
    </div>
  )
}
