import type { Fixture } from './fixtures.ts'

/** Programs that nobody has looked at. The same seed gives the same program, so a failure can be repeated. */
export function randomProgram(seed: number): Fixture {
  let state = (seed * 2654435761) >>> 0
  const next = (n: number) => {
    state = (Math.imul(state ^ (state >>> 15), 2246822519) + 0x9e3779b9) >>> 0
    return state % n
  }
  const pick = <T>(list: T[]) => list[next(list.length)]
  let names = 0
  let budget = 14

  const value = (ints: string[], items: string[], depth = 0): string => {
    const kinds = [() => String(next(20) - 5), () => pick(ints), () => pick(ints)]
    if (items.length) kinds.push(() => `${pick(items)}.value`)
    if (depth < 2) kinds.push(
      () => `${value(ints, items, depth + 1)} ${pick(['+', '-', '*'])} (${value(ints, items, depth + 1)})`,
      () => `${pick(ints)}${pick(['++', '--'])}`,
      () => `step(${value(ints, items, depth + 1)}, ${value(ints, items, depth + 1)})`,
      () => `(${value(ints, items, depth + 1)}) % 7`,
      ...items.length ? [() => `${pick(items)}.twice()`] : [],
    )
    return pick(kinds)()
  }
  const compared = (ints: string[], items: string[]) => (items.length > 1 && next(4) === 0 ? `${pick(items)} ${pick(['==', '!='])} ${pick(items)}` : `${pick(ints)} ${pick(['<', '<=', '>', '>=', '==', '!='])} ${value(ints, items, 1)}`)

  const block = (ints: string[], items: string[], loops: number): string[] => {
    const lines: string[] = []
    const [mine, own] = [[...ints], [...items]]
    for (let n = 2 + next(4); n > 0 && budget > 0; n--) {
      budget--
      const kind = next(9)
      if (kind === 0) { const name = `n${++names}`; lines.push(`int ${name} = ${value(mine, own)};`); mine.push(name) }
      else if (kind === 1) { const name = `item${++names}`; lines.push(`Item ${name} = ${own.length && next(2) ? pick(own) : `new Item(${value(mine, own)})`};`); own.push(name) }
      else if (kind === 2) lines.push(`${pick(mine)} ${pick(['=', '+=', '-='])} ${value(mine, own)};`)
      else if (kind === 3 && own.length) lines.push(`${pick(own)}.value ${pick(['=', '+='])} ${value(mine, own)};`)
      else if (kind === 4 && own.length > 1) lines.push(`${pick(own)} = ${pick(own)};`)
      else if (kind === 5 && own.length) lines.push(`change(${pick(own)}, ${value(mine, own)});`)
      else if (kind === 6) lines.push(`if (${compared(mine, own)}) {`, ...block(mine, own, loops).map((l) => `    ${l}`), ...next(2) ? ['} else {', ...block(mine, own, loops).map((l) => `    ${l}`)] : [], '}')
      else if (kind === 7 && loops < 2) { const i = `i${++names}`; lines.push(`for (int ${i} = 0; ${i} < ${2 + next(2)}; ${i}++) {`, ...block(mine, own, loops + 1).map((l) => `    ${l}`), '}') }
      else lines.push(`System.out.println(${value(mine, own)});`)
    }
    // Every variable is used at the end of its block, so the compiler keeps all of them.
    lines.push(`System.out.println("${ints.length}: " + ${[...mine, ...own.map((o) => `${o}.value`)].join(' + " " + ')});`)
    return lines
  }

  const body = [`int a = ${next(30)};`, ...block(['a'], [], 0)].map((l) => `        ${l}`).join('\n')
  const code = `class Item {
    int value;

    Item(int value) {
        this.value = value;
    }

    int twice() {
        return value * 2;
    }
}

public class Main {
    static int step(int a, int b) {
        if (a > b) {
            return a - b;
        }
        return b;
    }

    static void change(Item item, int by) {
        item.value += by;
        item = new Item(by);
        item.value++;
    }

    public static void main(String[] args) {
${body}
    }
}
`
  return { id: `random-${seed}`, title: `Random program ${seed}`, files: { 'Main.java': code } }
}
