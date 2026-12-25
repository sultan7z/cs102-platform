import { useSyncExternalStore } from 'react'

function useMedia(query: string) {
  return useSyncExternalStore((changed) => {
    const list = matchMedia(query)
    list.addEventListener('change', changed)
    return () => list.removeEventListener('change', changed)
  }, () => matchMedia(query).matches)
}

/** Room for task, code and result together. Tablets keep the phone editor, because their keyboard covers half the screen. */
export const useDesk = () => useMedia('(min-width: 64rem) and (pointer: fine)')
export const useTouch = () => useMedia('(pointer: coarse)')
