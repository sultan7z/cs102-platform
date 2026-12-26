import type { Files, Text } from '../types.ts'

/** Lines and columns count from 1. `to` is the first column after the text. Without columns the whole line is meant. */
export interface SourceLocation { readonly file: string; readonly line: number; readonly from?: number; readonly to?: number }

/**
 * What a variable, a field or an array element holds.
 * A string is an object in Java too. It is drawn in its place, because it can never change. This is the only value that stands for an object without a card of its own.
 */
export type JavaValue =
  | { readonly kind: 'primitive'; readonly type: string; readonly text: string }
  | { readonly kind: 'string'; readonly text: string }
  | { readonly kind: 'null' }
  | ObjectReference
export interface ObjectReference { readonly kind: 'reference'; readonly id: string }

/** `type` is the declared type, as it is written in the program. */
export interface Variable { readonly name: string; readonly type: string; readonly value: JavaValue }
/** `owner` is the class that declares the field. */
export interface Field extends Variable { readonly owner?: string }

export interface StackFrame {
  readonly id: number
  readonly kind: 'static' | 'method' | 'constructor' | 'initializer'
  readonly class: string
  readonly method: string
  /** The object that `this` means. */
  readonly self?: ObjectReference
  readonly variables: readonly Variable[]
  /** The place in this call that ran last. */
  readonly at: SourceLocation
  /** Set between the return and the end of the call. */
  readonly returns?: JavaValue
}

export type Shape = 'object' | 'array' | 'list' | 'linked-list' | 'node'
/** `id` is a label of this page, such as "Student#1": the class, and a number in the order of creation. It is not an address. */
export interface HeapObject {
  readonly id: string
  /** The runtime type: the class after `new`. */
  readonly type: string
  readonly shape: Shape
  readonly fields?: readonly Field[]
  readonly elements?: readonly JavaValue[]
  /** A class of Java itself. The card shows only the parts that the lesson needs. */
  readonly library?: boolean
  /** An object that Java's own class creates inside, such as a node of a list. */
  readonly internal?: boolean
  /** Java itself created it, without `new` in the program. */
  readonly implicit?: boolean
}
export interface ClassArea { readonly name: string; readonly fields: readonly Variable[] }

export type NewFrame = Omit<StackFrame, 'variables' | 'at' | 'returns'>

/** Every event is complete when its state is shown: the place in `at` is what has just run. */
interface Base {
  readonly at: SourceLocation
  /** Variables whose block ended together with this event. */
  readonly gone?: readonly string[]
}
interface Named { readonly name: string; readonly type: string; readonly value: JavaValue; /** The variable or field that the value was copied from. Missing when it was calculated. */ readonly from?: string }
interface Runs { /** The method that runs, with the class it is written in. */ readonly runs: string }

export type ExecutionEvent = Base & (
  | { readonly kind: 'program-start' }
  | { readonly kind: 'program-end' }
  | { readonly kind: 'class-init'; readonly class: ClassArea }
  | { readonly kind: 'method-call'; /** The method that the compiler chose from the declared types. */ readonly compiled: string; readonly receiver?: ObjectReference } & Runs
  | { readonly kind: 'constructor-enter'; readonly id: string; readonly via: 'new' | 'super' | 'this'; /** The compiler added `super()`. */ readonly implicit?: boolean } & Runs
  | { readonly kind: 'frame-push'; readonly frame: NewFrame }
  | { readonly kind: 'bind' } & Named
  | { readonly kind: 'declare' } & Named
  | { readonly kind: 'assign' } & Named
  | { readonly kind: 'allocate' | 'allocate-array'; readonly object: HeapObject }
  | { readonly kind: 'field-init' | 'field-write'; readonly field: string; readonly value: JavaValue; /** The object, or `class` for a static field. */ readonly id?: string; readonly class?: string; readonly from?: string }
  | { readonly kind: 'element-write'; readonly id: string; readonly index: number; readonly value: JavaValue; readonly from?: string }
  | { readonly kind: 'collection'; readonly id: string; readonly call: string; /** Every object that changed or is new, complete. */ readonly objects: readonly HeapObject[] }
  | { readonly kind: 'branch'; readonly condition: string; readonly result: boolean }
  | { readonly kind: 'loop'; readonly condition: string; readonly result: boolean; readonly round: number; readonly each?: boolean }
  | { readonly kind: 'output'; readonly text: string }
  | { readonly kind: 'method-return'; readonly value?: JavaValue } & Runs
  | { readonly kind: 'constructor-exit'; readonly id: string } & Runs
  | { readonly kind: 'frame-pop'; readonly id: number }
  | { readonly kind: 'throw'; readonly id: string }
  | { readonly kind: 'propagate'; readonly id: string } & Runs
  | { readonly kind: 'catch'; readonly id: string; readonly type: string }
  | { readonly kind: 'finally'; readonly id: string }
)
export type EventKind = ExecutionEvent['kind']
export type EventOf<K extends EventKind> = Extract<ExecutionEvent, { kind: K }>

/** The recorded part of an example. `npm run traces -- --write` writes it, nobody edits it by hand. */
export interface ExecutionTrace {
  /** Fingerprint of the program that was recorded. */
  readonly source: string
  readonly output: string
  readonly events: readonly ExecutionEvent[]
}

/** Finds one event: its kind, text on its line, and which one of those, counting from 1. */
export interface Anchor { kind: EventKind; line?: string; nth?: number }

/** Added to the text that every event of this kind has. */
export interface Note { on: Anchor; why?: Text; mistake?: Text; deeper?: Text }

/** What is asked. The right answer is read from the trace and never typed. */
export type Ask =
  | { variable: string }
  | { objects: string }
  | { changed: true }
  | { method: true }
  | { output: true }
  /** The call that ends. With a name, it is told apart by the value of this variable. */
  | { frame: true | string }

export interface Checkpoint {
  /** The student is asked just before this event. */
  on: Anchor
  ask: Ask
  question: Text
  options: string[]
  mistake: Text
}

export interface VisualExample { files: Files; notes: Note[]; checkpoints: Checkpoint[] }

export interface CatalogEntry {
  id: string
  title: string
  objective: Text
  /** The lesson that teaches this idea. */
  topic: string
}
