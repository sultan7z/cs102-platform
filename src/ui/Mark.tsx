export type State = 'done' | 'tried' | 'part' | ''

const NAMES: Record<State, string> = { done: 'Done', tried: 'Tried, not right yet', part: 'Partly done', '': 'Not started' }

/** In front of an item: a tick when it is right, a dash when it was tried or partly done, an empty ring before that. */
export const Mark = ({ state }: { state: State }) => (
  <svg className={`mark ${state}`} viewBox="0 0 24 24" role="img" aria-label={NAMES[state]}>
    <circle cx="12" cy="12" r="10" />
    {state && <path d={state === 'done' ? 'M7.5 12.4l3.1 3.1 6-6.6' : 'M8 12h8'} />}
  </svg>
)

export const Forward = () => <svg className="forward" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
