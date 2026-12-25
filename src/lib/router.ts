import { useSyncExternalStore } from 'react'

const subscribe = (notify: () => void) => {
  window.addEventListener('hashchange', notify)
  return () => window.removeEventListener('hashchange', notify)
}

export const useRoute = () => useSyncExternalStore(subscribe, () => location.hash.slice(2)).split('/').filter(Boolean)

export const go = (path: string) => { location.hash = `#/${path}` }
