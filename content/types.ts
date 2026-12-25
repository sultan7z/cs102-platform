export interface Text { en: string; ar: string }
export type Files = Record<string, string>
export type Level = 'easy' | 'medium' | 'exam'

export interface Section { title: string; body: Text; code?: string }

export interface Mistake {
  wrong: string
  right: string
  /** What the verifier must see when it runs `wrong`. */
  result: 'does not compile' | 'crashes' | 'wrong output'
  why: Text
}

export interface Question {
  id: string
  prompt: string
  code?: string
  options: string[]
  answer: number
  /** What the verifier must prove by running `code`. */
  proof?: 'output' | 'does not compile' | 'crashes'
  why: Text
}

export interface Lesson {
  intro: Text
  sections: Section[]
  example: { title: string; files: Files; notes: Text }
  mistakes: Mistake[]
  check: [Question, Question, Question]
}

/** `line` is text found on one line of the program. If several lines contain it, `nth` picks one, counting from 1. */
export interface Step { line: string; nth?: number; say: Text }

export interface Trace {
  id: string
  title: string
  level: Level
  files: Files
  steps: Step[]
}

export interface Bug {
  id: string
  title: string
  level: Level
  task: string
  files: Files
  line: string
  fix: string
  result: 'does not compile' | 'crashes' | 'wrong output'
  why: Text
}

export interface Test { name: string; code: string; stdin?: string }

export interface Problem {
  id: string
  title: string
  level: Level
  prompt: string
  starter: Files
  solution: Files
  tests: Test[]
  hints: [Text, Text, Text]
  note: Text
}

/** One class of a diagram. The recorder reads it from the compiled program. */
export interface ClassBox {
  name: string
  kind: 'class' | 'abstract class' | 'interface'
  extends: string[]
  implements: string[]
  fields: Member[]
  methods: Member[]
}

export interface Member { sign: string; text: string; style?: 'static' | 'abstract' }

export interface Topic {
  id: string
  lesson: Lesson
  quiz: Question[]
  traces: Trace[]
  bugs: Bug[]
  problems: Problem[]
  guide?: Guide
}

/** Helps to choose between similar tools: questions to ask, one runnable card for each, and a quiz. */
export interface Guide {
  title: string
  intro: Text
  /** Answered from top to bottom. The first yes decides. */
  steps: { ask: string; use: string }[]
  cards: { name: string; facts: string; code: string; say: Text }[]
  quiz: Question[]
}

export interface TopicInfo {
  id: string
  title: string
  className: string
  weeks: string
  summary: string
  confirmTiming?: boolean
}

export const java = (parts: TemplateStringsArray) => parts.raw[0].replace(/^\n/, '').trimEnd() + '\n'

const indent = (code: string, by: number) => code.replace(/^(?=.)/gm, ' '.repeat(by))

/** Wraps a static method and a few demo lines in a Main class. */
export const program = (method: string, demo: string, imports = ''): Files => ({
  'Main.java': `${imports && `${imports.trim()}\n\n`}public class Main {\n${indent(method, 4)}\n    public static void main(String[] args) {\n${indent(demo, 8)}    }\n}\n`,
})

/** A Main class for problems about classes, with room to try the code. */
export const demo = (code: string, fails = ''): Files => ({ 'Main.java': `public class Main {\n    public static void main(String[] args) ${fails && `throws ${fails} `}{\n${indent(code, 8)}    }\n}\n` })

/** A test that names every field that is not private. */
export const allPrivate = (type: string): Test => ({
  name: 'Every field is private',
  code: `for (java.lang.reflect.Field f : ${type}.class.getDeclaredFields()) {
    if (!java.lang.reflect.Modifier.isPrivate(f.getModifiers())) {
        System.out.println("Not private: " + f.getName());
    }
}
System.out.println("Checked");
`,
})
