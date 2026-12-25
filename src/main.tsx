import '@fontsource-variable/familjen-grotesk'
import { createRoot } from 'react-dom/client'
import { App } from './App.tsx'
import { openStore } from './lib/store.ts'
import './styles.css'

void openStore()
createRoot(document.getElementById('root')!).render(<App />)
