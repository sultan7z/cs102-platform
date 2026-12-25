import { useState } from 'react'
import { LanguageChoice } from '../ui/Explain.tsx'
import { exportProgress, importProgress, saveSettings, useStore } from '../lib/store.ts'

function download(text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  const link = Object.assign(document.createElement('a'), { href: url, download: `cs102-progress-${new Date().toISOString().slice(0, 10)}.json` })
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

export function SettingsPage() {
  const { settings, attempts } = useStore()
  const [message, setMessage] = useState('')
  const [pending, setPending] = useState<{ name: string; text: string }>()
  const restore = async () => {
    try {
      const count = await importProgress(pending!.text)
      setMessage(`Restored ${count} answers from ${pending!.name}.`)
    } catch (e) {
      setMessage((e as Error).message)
    }
    setPending(undefined)
  }
  return (
    <>
      <header><h1>Settings</h1></header>
      <section>
        <h2>Explanations open in</h2>
        <LanguageChoice />
        <p className="fine">Every explanation also has its own switch. Code and exam questions stay in English.</p>
      </section>
      <section>
        <h2>Colours</h2>
        <div className="choice" role="radiogroup" aria-label="Colours">
          {([['auto', 'Same as device'], ['light', 'Light'], ['dark', 'Dark']] as const).map(([value, label]) => (
            <button key={value} type="button" role="radio" aria-checked={settings.theme === value} onClick={() => saveSettings({ theme: value })}>{label}</button>
          ))}
        </div>
      </section>
      <section>
        <h2>Code editor</h2>
        <label className="toggle"><input type="checkbox" checked={settings.suggestions} onChange={(e) => saveSettings({ suggestions: e.target.checked })} />Suggest words while I type</label>
        <p className="fine">Suggestions are always off in exam mode.</p>
      </section>
      <section>
        <h2>Your progress</h2>
        <p>{attempts.length} answers saved on this device only. Export a copy before you clear browser data or change devices.</p>
        <button type="button" className="secondary" onClick={() => download(exportProgress())}>Export progress</button>
        <label className="secondary file">
          Import progress
          <input type="file" accept="application/json,.json" onChange={async (e) => {
            const file = e.target.files?.[0]
            if (file) setPending({ name: file.name, text: await file.text() })
            e.target.value = ''
          }} />
        </label>
        {pending && (
          <div className="notice">
            <p>Replace all progress on this device with {pending.name}?</p>
            <button type="button" className="secondary" onClick={() => setPending(undefined)}>Cancel</button>
            <button type="button" className="primary" onClick={restore}>Replace</button>
          </div>
        )}
        {message && <p role="status">{message}</p>}
      </section>
      <section>
        <h2>About</h2>
        <p>Lessons, tracing and quizzes work offline after the first visit. Every example and answer was checked on a real JDK 8.</p>
        <p className="fine"><a href="https://cheerpj.com/">Built with CheerpJ</a>. The Java compiler is OpenJDK 8 <code>javac</code>, under <a href="java/LICENSE-openjdk.txt">GPLv2 with the Classpath Exception</a>.</p>
      </section>
    </>
  )
}
