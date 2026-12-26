/** Line icons on a 24 px grid. They are always next to a text or inside a control that has a name. */
const PATHS = {
  today: 'M4 5.5h16v14H4zM4 9.5h16M8 3.5v4M16 3.5v4M8.5 14.5l2.3 2.3 4.7-4.8',
  path: 'M7 4v16M7 6.5h11M7 12h8M7 17.5h11M7 6.5h.01',
  mistakes: 'M20 11.5a8 8 0 1 0-2.3 6M20 5.5v6h-6M12 8v4.4l2.8 1.6',
  exam: 'M12 8.5v5l3.2 1.8M9.5 2.8h5M12 5.2a8 8 0 1 1 0 16 8 8 0 0 1 0-16z',
  settings: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.8v4.4M9 14.8v4.4',
  project: 'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3.5 19.5c.4-3.4 2.4-5.2 5.5-5.2s5.100 1.800 5.500 5.200M15.500 5.300a3 3 0 0 1 0 5.500M17 14.700c2 .6 3.200 2.200 3.500 4.800',
  diagram: 'M8 3.500h8v6H8zM3.500 15h7v5.500h-7zM13.500 15h7v5.500h-7zM12 9.500v2.700M7 15v-2.800h10V15',
  skills: 'M4 19.5V13M9.300 19.500V8.500M14.700 19.500V11M20 19.500V4.500',
  study: 'M12 4a8 8 0 1 1 0 16 8 8 0 0 1 0-16zM10 8.800v6.400l5-3.200z',
  memory: 'M3.500 5h6v5.500h-6zM3.500 13.500h6V19h-6zM14.500 8h6v8h-6zM9.500 7.700h2.200v3h2.800M9.500 16.300h2.200v-3h2.800',
  play: 'M8 5l11 7-11 7z',
  pause: 'M8.500 5.500v13M15.500 5.500v13',
  restart: 'M5.500 5.500v13M18.500 5.500 9 12l9.500 6.500z',
  search: 'M10.500 4a6.500 6.500 0 1 1 0 13 6.500 6.500 0 0 1 0-13zM15.300 15.300 20 20',
  sun: 'M12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM12 2.800v2M12 19.200v2M2.800 12h2M19.200 12h2M5.500 5.500l1.400 1.400M17.100 17.100l1.400 1.400M5.500 18.500l1.400-1.400M17.100 6.900l1.400-1.400',
  moon: 'M19.500 14.200A8 8 0 0 1 9.800 4.500a8 8 0 1 0 9.700 9.700z',
  rail: 'M4 5h16v14H4zM9.500 5v14',
  back: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
  down: 'M5 9l7 7 7-7',
  check: 'M5 12.500l4.500 4.500L19 7.500',
  cross: 'M6.500 6.500l11 11M17.500 6.500l-11 11',
  focus: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
  keyboard: 'M3 6.500h18v11H3zM6.500 10h.01M10 10h.01M14 10h.01M17.500 10h.01M8 14h8',
  lesson: 'M12 6.500C10 5 7.500 4.500 4 4.500v13.500c3.500 0 6 .5 8 2 2-1.500 4.500-2 8-2V4.500c-3.500 0-6 .5-8 2zM12 6.500V20',
  question: 'M9 9.200a3 3 0 1 1 4.300 2.700c-.9.500-1.300 1-1.300 2.100M12 17.300h.01M12 3.500a8.500 8.500 0 1 1 0 17 8.500 8.500 0 0 1 0-17z',
  trace: 'M4 6h9M4 12h6M4 18h9M15.500 8.500l5 3.500-5 3.500z',
  bug: 'M8 9.500h8v5a4 4 0 0 1-8 0zM9 9.500a3 3 0 0 1 6 0M12 9.500v9M4 13h4M16 13h4M5 7l3 2.500M19 7l-3 2.500M5 19.500l3.200-2.800M19 19.500l-3.200-2.800',
  problem: 'M8.500 7 3.500 12l5 5M15.500 7l5 5-5 5M13.500 4.500l-3 15',
} as const
export type IconName = keyof typeof PATHS

export const Icon = ({ name }: { name: IconName }) => <svg className={`icon icon-${name}`} viewBox="0 0 24 24" aria-hidden="true"><path d={PATHS[name]} /></svg>

/** The marker that a debugger shows beside the line that runs next. */
export const Pointer = () => <svg className="pointer" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 5h6V1.500L15 8l-7 6.500V11H2z" /></svg>

/** A breakpoint: the place where the course stops for an assessment. */
export const Breakpoint = () => <svg className="breakpoint" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6" /></svg>
