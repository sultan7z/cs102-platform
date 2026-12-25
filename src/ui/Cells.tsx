import type { Level } from '../../content/types.ts'
import type { Group } from '../lib/progress.ts'
import { LEVELS } from './Layout.tsx'

const count = (groups: Group[], status: string) => groups.reduce((n, g) => n + g.cells.filter((c) => c === status).length, 0)

/** One cell for every item of a topic, like the cells of an array. */
export const Cells = ({ groups }: { groups: Group[] }) => (
  <span className="cells" role="img" aria-label={`${count(groups, 'right')} right, ${count(groups, 'wrong')} wrong, ${count(groups, 'open')} open`}>
    {groups.map((g) => <span key={g.kind} className={g.kind} style={{ flexGrow: g.cells.length }}>{g.cells.map((c, i) => <i key={i} className={c} />)}</span>)}
  </span>
)

export const LevelMark = ({ level }: { level: Level }) => (
  <span className={`level ${level}`}><i /><i /><i />{LEVELS[level]}</span>
)
