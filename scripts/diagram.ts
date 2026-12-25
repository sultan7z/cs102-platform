import type { ClassBox, Files, Member } from '../content/types.ts'

export const CLASS_INFO = 'ClassInfo'

/** Every top-level type of a program except the ones that only start or test it. */
export const typeNames = (files: Files) =>
  Object.values(files).flatMap((code) => [...code.matchAll(/^(?:public |abstract |final )*(?:class|interface|enum) (\w+)/gm)].map((m) => m[1])).filter((name) => name !== 'Main')

const short = (type: string) => type.replace(/\b(?:[a-z]\w*\.)+(?=[A-Z])/g, '')

/** Turns the lines printed by ClassInfo.java into boxes. ClassInfo sorts the members, because reflection has no fixed order. Here they get the order of the source. */
export function readDiagram(printed: string, files: Files): ClassBox[] {
  const boxes: ClassBox[] = []
  let source = ''
  let found: (Member & { at: number; part: 'fields' | 'methods' })[] = []
  const finish = () => {
    const box = boxes.at(-1)
    for (const { at: _, part, ...member } of found.sort((a, b) => a.at - b.at || a.text.length - b.text.length)) box?.[part].push(member)
    found = []
  }
  for (const [what, ...rest] of printed.trim().split('\n').map((l) => l.split('\t'))) {
    if (what === 'type') {
      finish()
      const [kind, name, parameters] = rest
      const code = Object.values(files).join('\n')
      const start = code.search(new RegExp(`^(?:public |abstract |final )*(?:class|interface) ${name}\\b`, 'm'))
      source = code.slice(start).split(/^}/m)[0]
      boxes.push({ name: name + parameters, kind: kind as ClassBox['kind'], extends: [], implements: [], fields: [], methods: [] })
    } else if (what === 'extends' || what === 'implements') {
      boxes.at(-1)![what].push(short(rest[0]))
    } else {
      const [name, sign, style, text] = rest
      const at = source.search(new RegExp(what === 'field' ? `[\\w>\\]] ${name}\\b(?!\\()` : what === 'method' ? `[\\w>\\]] ${name}\\(` : `^\\s+(?:public |protected |private )?${name}\\(`, 'm'))
      if (at < 0 && what === 'constructor') continue
      if (at < 0) throw new Error(`diagram: ${name} is not in the source`)
      found.push({ sign, text: short(text), ...(style && { style: style as Member['style'] }), at, part: what === 'field' ? 'fields' : 'methods' })
    }
  }
  finish()
  return boxes
}
