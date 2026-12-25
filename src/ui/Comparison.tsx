import { compareOutput } from '../lib/progress.ts'

export function Comparison({ expected, given, labels = ['You', 'Java'] }: { expected: string; given: string; labels?: [string, string] }) {
  const { lines } = compareOutput(expected, given)
  return (
    <div className="compare" dir="ltr">
      <p className="head"><span>{labels[0]}</span><span>{labels[1]}</span></p>
      {lines.map((l, i) => (
        <p key={i} className={l.same ? 'same' : 'diff'}>
          <span>{l.got ?? <em>missing</em>}</span><span>{l.want ?? <em>nothing here</em>}</span>
        </p>
      ))}
    </div>
  )
}
