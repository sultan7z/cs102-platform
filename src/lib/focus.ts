import { useSyncExternalStore } from 'react'

let on = false
const listeners = new Set<() => void>()
const subscribe = (notify: () => void) => {
  listeners.add(notify)
  return () => void listeners.delete(notify)
}

/** Focus mode hides everything around the current page. It ends when the page is reloaded. */
export const useFocus = () => useSyncExternalStore(subscribe, () => on)
export const setFocus = (next: boolean) => {
  on = next
  listeners.forEach((notify) => notify())
}
