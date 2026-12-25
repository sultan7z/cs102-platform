import type { Files } from './types.ts'

const DECLARES_TYPE = /^(public |abstract |final )*(class|interface|enum) /m

export function snippetFiles(code: string): Files {
  if (/^public class Main /m.test(code) || !DECLARES_TYPE.test(code)) {
    return { 'Main.java': DECLARES_TYPE.test(code) ? code : wrap(code) }
  }
  return { 'Main.java': code.includes('class Main ') ? code : `${code}\nclass Main {\n    public static void main(String[] args) {}\n}\n` }
}

const wrap = (code: string) =>
  `import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n${code.replace(/^(?=.)/gm, '        ')}    }\n}\n`

export const testsFile = (tests: { code: string }[]) =>
  `import java.util.*;\n\n${tests
    .map((t, i) => `class Test${i + 1} {\n    public static void main(String[] args) throws Exception {\n${t.code.replace(/^(?=.)/gm, '        ')}    }\n}\n`)
    .join('\n')}`

export function lineNumber(files: Files, text: string, nth?: number): { file: string; line: number } {
  const hits = Object.entries(files).flatMap(([file, source]) =>
    source.split('\n').flatMap((line, i) => (line.includes(text) ? [{ file, line: i + 1 }] : [])))
  if (nth ? !hits[nth - 1] : hits.length !== 1) throw new Error(`"${text}" is on ${hits.length} lines`)
  return hits[(nth ?? 1) - 1]
}
