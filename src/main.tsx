import '@fontsource-variable/familjen-grotesk'
import { createRoot } from 'react-dom/client'
import { App } from './App.tsx'
import { openStore } from './lib/store.ts'
import './fonts.css'
import './styles.css'

void openStore()
createRoot(document.getElementById('root')!).render(<App />)

// iOS zooms into small text when it gets focus. This stops that, and pinch zoom still works there.
if (/iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent))) {
  const viewport = document.querySelector<HTMLMetaElement>('meta[name=viewport]')
  if (viewport) viewport.content += ', maximum-scale=1'
}
