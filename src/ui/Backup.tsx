import { useEffect, useRef, useState } from 'react'
import { BackupError, readBackup } from '../lib/backup.ts'
import { useT } from '../lib/i18n.tsx'
import { freshBackup, importProgress, restoreProgress, useStore, type Recovery } from '../lib/store.ts'

function download(text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  const link = Object.assign(document.createElement('a'), { href: url, download: `cs102-progress-${new Date().toISOString().slice(0, 10)}.json` })
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

type Counts = Omit<Recovery, 'savedAt'> & { savedAt?: number }
/** What will replace the current progress: a file, or a recovery copy. */
interface Plan extends Counts { file?: string; run: () => Promise<number> }
type Message = { restored: number } | { failed: BackupError }

const WHEN = { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' } as const

/** Shows both sides before anything is replaced. */
function Preview({ plan, onCancel, onReplace }: { plan: Plan; onCancel: () => void; onReplace: () => void }) {
  const t = useT()
  const { attempts, drafts, exams } = useStore()
  const cancel = useRef<HTMLButtonElement>(null)
  useEffect(() => cancel.current?.focus(), [])
  const rows = [
    [t('Answers'), attempts.length, plan.attempts],
    [t('Saved code'), Object.keys(drafts).length, plan.drafts],
    [t('Exams'), exams.length, plan.exams],
  ] as const
  const less = rows.some(([, here, there]) => there < here)
  return (
    <div className="notice preview" role="alertdialog" aria-labelledby="replace-title" aria-describedby="replace-text" onKeyDown={(e) => e.key === 'Escape' && onCancel()}>
      <h3 id="replace-title">{t('Replace the progress on this device?')}</h3>
      {plan.file && <p><bdi>{plan.file}</bdi></p>}
      <p>{plan.savedAt === undefined ? t('Date of the backup: not known') : t('Date of the backup: {date}', { date: t.date(plan.savedAt, WHEN) })}</p>
      <table>
        <thead><tr><td /><th scope="col">{t('On this device')}</th><th scope="col">{t('In the backup')}</th></tr></thead>
        <tbody>{rows.map(([label, here, there]) => <tr key={label}><th scope="row">{label}</th><td>{here}</td><td className={there < here ? 'bad' : ''}>{there}</td></tr>)}</tbody>
      </table>
      {less && <p className="bad"><b>{t('The backup has less than this device.')}</b></p>}
      <p id="replace-text">{t('The backup replaces everything, it is not added. What you have now is kept as a recovery copy on this device.')}</p>
      <div className="pair">
        <button ref={cancel} type="button" className="secondary" onClick={onCancel}>{t('Cancel')}</button>
        <button type="button" className="primary" onClick={onReplace}>{t('Replace my progress')}</button>
      </div>
    </div>
  )
}

export function Backup() {
  const t = useT()
  const { attempts, recovery, unreadable } = useStore()
  const [plan, setPlan] = useState<Plan>()
  const [message, setMessage] = useState<Message>()
  const attempt = async <V,>(work: () => V | Promise<V>) => {
    setMessage(undefined)
    try { return await work() } catch (e) { setMessage({ failed: e instanceof BackupError ? e : new BackupError(String(e)) }) }
  }
  const choose = (file: File) => attempt(async () => {
    setPlan(undefined)
    const text = await file.text()
    const backup = readBackup(text)
    setPlan({ file: file.name, savedAt: backup.savedAt, attempts: backup.attempts.length, drafts: backup.drafts.length, exams: backup.exams.length, run: () => importProgress(text) })
  })
  const replace = () => attempt(async () => {
    setPlan(undefined)
    setMessage({ restored: await plan!.run() })
  })
  return (
    <section className="backup">
      <h2>{t('Your progress')}</h2>
      <p>{t('Saved on this device only: {answers}. Export a copy before you clear browser data or change devices.', { answers: t.count(attempts.length, 'answer') })}</p>
      {unreadable > 0 && <p className="fine">{t('{n} saved entries can not be read and are not shown. They were not deleted.', { n: unreadable })}</p>}
      <div className="pair">
        <button type="button" className="secondary" onClick={() => void freshBackup().then((text) => text && download(text))}>{t('Export progress')}</button>
        <label className="secondary file">
          {t('Import progress')}
          <input type="file" accept="application/json,.json" onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) void choose(file)
            e.target.value = ''
          }} />
        </label>
      </div>
      {plan && <Preview key={plan.file ?? plan.savedAt} plan={plan} onCancel={() => setPlan(undefined)} onReplace={() => void replace()} />}
      {message && 'restored' in message && <p role="status">{t('Done. This device now has {answers}.', { answers: t.count(message.restored, 'answer') })}</p>}
      {message && 'failed' in message && (
        <div className="notice failed" role="alert">
          <p>{t(message.failed.message)}</p>
          {message.failed.place && <p className="fine">{t('Place in the file:')} <code dir="ltr">{message.failed.place}</code></p>}
        </div>
      )}
      {recovery.length > 0 && (
        <>
          <h3>{t('Recovery copies')}</h3>
          <p className="fine">{t('Your progress from before the last replacements. Going back to one also keeps a copy of what you have now.')}</p>
          <ul className="copies">
            {recovery.map((copy) => (
              <li key={copy.savedAt}>
                <span>{t.date(copy.savedAt, WHEN)}<small>{copy.attempts + copy.drafts + copy.exams ? t.count(copy.attempts, 'answer') : t('Only settings')}{copy.why === 'update' && <>{t.comma}{t('Saved before the update')}</>}</small></span>
                <button type="button" className="secondary" onClick={() => { setMessage(undefined); setPlan({ ...copy, run: () => restoreProgress(copy.savedAt) }) }}>{t('Restore previous progress')}</button>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
