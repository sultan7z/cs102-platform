import { useT } from '../lib/i18n.tsx'
import type { ClassBox, Member } from '../../content/types.ts'

const base = (type: string) => type.replace(/<.*/, '')
const mentions = (text: string, name: string) => new RegExp(`\\b${name}\\b`).test(text)

/** A superclass from the Java library, such as Exception. Only its name is drawn. */
const library = (name: string): ClassBox => ({ name, kind: 'class', extends: [], implements: [], fields: [], methods: [] })

const Members = ({ list }: { list: Member[] }) => list.length > 0 && (
  <ul>{list.map((m) => <li key={m.text}><i>{m.sign}</i><span className={m.style}>{m.text}</span></li>)}</ul>
)

function Family({ box, boxes, under }: { box: ClassBox; boxes: ClassBox[]; under?: string }) {
  const name = base(box.name)
  const children = boxes.filter((b) => b !== box && parentOf(b, boxes) === name)
  const others = box.implements.filter((t) => base(t) !== under)
  const parts = boxes.filter((b) => b !== box && box.fields.some((f) => mentions(f.text.split(': ')[1], base(b.name))))
  return (
    <li className={box.implements.some((t) => base(t) === under) ? 'dashed' : undefined}>
      <div className="box">
        <p>{box.kind === 'interface' && <small>interface</small>}<b className={box.kind === 'abstract class' ? 'abstract' : undefined}>{box.name}</b></p>
        {others.length > 0 && <p className="also">implements {others.join(', ')}</p>}
        <Members list={box.fields} />
        <Members list={box.methods} />
        {parts.length > 0 && <p className="also">has {parts.map((p) => p.name).join(', ')}</p>}
      </div>
      {children.length > 0 && <ol>{children.map((c) => <Family key={c.name} box={c} boxes={boxes} under={name} />)}</ol>}
    </li>
  )
}

/** The superclass comes first. An interface is the parent only when no superclass is in the picture. */
const parentOf = (box: ClassBox, boxes: ClassBox[]) =>
  [...box.extends, ...box.implements].map(base).find((p) => boxes.some((b) => base(b.name) === p))

export function Diagram({ boxes, plain }: { boxes: ClassBox[]; plain?: boolean }) {
  const t = useT()
  const missing = new Set(boxes.flatMap((b) => b.extends).filter((t) => !boxes.some((b) => base(b.name) === base(t))))
  const all = [...[...missing].map(library), ...boxes]
  return (
    <figure className="classes" dir="ltr">
      <ol>{all.filter((b) => !parentOf(b, all)).map((b) => <Family key={b.name} box={b} boxes={all} />)}</ol>
      {!plain && <figcaption dir="auto"><a href="#/diagrams">{t('How to read a class diagram')}</a></figcaption>}
    </figure>
  )
}
