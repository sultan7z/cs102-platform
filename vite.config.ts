import react from '@vitejs/plugin-react'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { defineConfig, type Plugin } from 'vite'

const SHELL = ['./', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png']

/** Emits a service worker that caches the app shell. Java files are left to the network. */
function offline(): Plugin {
  return {
    name: 'offline',
    apply: 'build',
    generateBundle(_, bundle) {
      const files = [...SHELL, ...Object.keys(bundle).filter((f) => !/\.html$|\.map$|java-test/.test(f))]
      const version = createHash('sha256').update(JSON.stringify(files)).update(readFileSync('index.html')).digest('hex').slice(0, 10)
      const source = readFileSync('src/sw.js', 'utf8').replace('__VERSION__', JSON.stringify(version)).replace('__FILES__', JSON.stringify(files))
      this.emitFile({ type: 'asset', fileName: 'sw.js', source })
    },
  }
}

/** The course content is large and changes on its own schedule, so it is a file of its own. The examples of the visualizer load one by one when they are opened. */
const groups = [{ name: 'content', test: /\/content\/(?!visualizer\/)/ }, { name: 'react', test: /node_modules\/(react|react-dom|scheduler)\// }]

export default defineConfig({
  base: './',
  plugins: [react(), offline()],
  build: { target: 'es2022', rolldownOptions: { input: ['index.html', 'java-test/index.html'], output: { codeSplitting: { groups } } }, chunkSizeWarningLimit: 900 },
})
