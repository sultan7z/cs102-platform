import { useT, type Lang } from '../lib/i18n.tsx'
import { CODE_SIZE, DAILY, saveSettings, useStore, type Settings } from '../lib/store.ts'
import { Backup } from '../ui/Backup.tsx'
import { ShortcutList } from '../ui/Shortcuts.tsx'
import { Stepper } from '../ui/Stepper.tsx'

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
  const { settings } = useStore()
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
        <Backup />
        <section className="only-wide">
          <h2>{t('Keyboard shortcuts')}</h2>
          <ShortcutList />
        </section>
        <section>
          <h2>{t('About')}</h2>
          <p>{t('Lessons, tracing and quizzes work offline after the first visit. Every example and answer was checked on a real JDK 8.')}</p>
          <p>{t('No account and no tracking. Your answers and your code never leave this device.')}</p>
          <p>{t('Everybody who uses this browser with the same profile shares this progress. Use your own browser profile on a shared computer.')}</p>
          <p className="fine" dir="ltr" lang="en"><a href="https://cheerpj.com/">Built with CheerpJ</a>. The Java compiler is OpenJDK 8 <code>javac</code>, under <a href="java/LICENSE-openjdk.txt">GPLv2 with the Classpath Exception</a>.</p>
        </section>
      </div>
    </>
  )
}
