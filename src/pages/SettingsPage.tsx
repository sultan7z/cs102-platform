import { useState } from 'react'
import { useT, type Lang } from '../lib/i18n.tsx'
import { CODE_SIZE, DAILY, exportProgress, importProgress, saveSettings, useStore, type Settings } from '../lib/store.ts'
import { ShortcutList } from '../ui/Shortcuts.tsx'
import { Stepper } from '../ui/Stepper.tsx'

function download(text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  const link = Object.assign(document.createElement('a'), { href: url, download: `cs102-progress-${new Date().toISOString().slice(0, 10)}.json` })
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

interface ChoiceProps<V> { label: string; value: V; options: readonly (readonly [V, string, string?])[]; onChange: (value: V) => void }

/** A few options side by side. The third part of an option is its language. */
function Choice<V extends string>({ label, value, options, onChange }: ChoiceProps<V>) {
  return (
    <fieldset className="choice">
      <legend>{label}</legend>
      <div>{options.map(([id, text, lang]) => <label key={id} lang={lang}><input type="radio" name={label} checked={value === id} onChange={() => onChange(id)} /><span>{text}</span></label>)}</div>
    </fieldset>
  )
}

const LANGUAGES: [Lang, string, string][] = [['en', 'English', 'en'], ['ar', 'العربية', 'ar']]

export function SettingsPage() {
  const t = useT()
  const { settings, attempts } = useStore()
  const [message, setMessage] = useState('')
  const [pending, setPending] = useState<{ name: string; text: string }>()
  const restore = async () => {
    try {
      const count = await importProgress(pending!.text)
      setMessage(t('Restored {answers} from {file}.', { answers: t.count(count, 'answer'), file: pending!.name }))
    } catch (e) {
      setMessage(t((e as Error).message))
    }
    setPending(undefined)
  }
  const themes: [NonNullable<Settings['theme']>, string][] = [['system', t('Device')], ['light', t('Light')], ['dark', t('Dark')]]
  return (
    <>
      <header><h1>{t('Settings')}</h1></header>
      <div className="settings">
        <section>
          <h2>{t('Language')}</h2>
          <Choice label={t('Menus and buttons')} value={t.lang} options={LANGUAGES} onChange={(ui) => saveSettings({ ui })} />
          <Choice label={t('Explanations open in')} value={settings.language} options={LANGUAGES} onChange={(language) => saveSettings({ language })} />
          <p className="fine">{t('Every explanation also has its own switch. Code, exercises and exams stay in English.')}</p>
        </section>
        <section>
          <h2>{t('Appearance')}</h2>
          <Choice label={t('Theme')} value={settings.theme ?? 'system'} options={themes} onChange={(theme) => saveSettings({ theme })} />
          <Stepper label={t('Text size of the code')} value={settings.codeSize ?? CODE_SIZE.default} min={CODE_SIZE.min} max={CODE_SIZE.max} onChange={(codeSize) => saveSettings({ codeSize })} />
        </section>
        <section>
          <h2>{t('Studying')}</h2>
          <Stepper label={t('Exercises each day')} value={settings.daily ?? DAILY.default} min={DAILY.min} max={DAILY.max} onChange={(daily) => saveSettings({ daily })} />
          <label className="toggle"><input type="checkbox" checked={settings.suggestions} onChange={(e) => saveSettings({ suggestions: e.target.checked })} /><span>{t('Suggest words while I type code')}</span></label>
          <p className="fine">{t('Suggestions are always off in exam mode.')}</p>
        </section>
        <section>
          <h2>{t('Your progress')}</h2>
          <p>{t('Saved on this device only: {answers}. Export a copy before you clear browser data or change devices.', { answers: t.count(attempts.length, 'answer') })}</p>
          <div className="pair">
            <button type="button" className="secondary" onClick={() => download(exportProgress())}>{t('Export progress')}</button>
            <label className="secondary file">
              {t('Import progress')}
              <input type="file" accept="application/json,.json" onChange={async (e) => {
                const file = e.target.files?.[0]
                if (file) setPending({ name: file.name, text: await file.text() })
                e.target.value = ''
              }} />
            </label>
          </div>
          {pending && (
            <div className="notice" role="alertdialog" aria-label={t('Import progress')}>
              <p>{t('Replace all progress on this device with {file}?', { file: pending.name })}</p>
              {attempts.length > 0 && <p>{t('This cannot be undone. Export what you have now if you may need it.')}</p>}
              <div className="pair">
                <button type="button" className="secondary" onClick={() => setPending(undefined)}>{t('Cancel')}</button>
                <button type="button" className="primary" onClick={restore}>{t('Replace')}</button>
              </div>
            </div>
          )}
          {message && <p role="status">{message}</p>}
        </section>
        <section className="only-wide">
          <h2>{t('Keyboard shortcuts')}</h2>
          <ShortcutList />
        </section>
        <section>
          <h2>{t('About')}</h2>
          <p>{t('Lessons, tracing and quizzes work offline after the first visit. Every example and answer was checked on a real JDK 8.')}</p>
          <p>{t('No account and no tracking. Your answers and your code never leave this device.')}</p>
          <p className="fine" dir="ltr" lang="en"><a href="https://cheerpj.com/">Built with CheerpJ</a>. The Java compiler is OpenJDK 8 <code>javac</code>, under <a href="java/LICENSE-openjdk.txt">GPLv2 with the Classpath Exception</a>.</p>
        </section>
      </div>
    </>
  )
}
