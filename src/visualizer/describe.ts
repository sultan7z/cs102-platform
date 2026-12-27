import type { ExecutionEvent, JavaValue } from '../../content/visualizer/types.ts'
import type { Moving } from './engine.ts'

const escaped = (text: string, quote: string) => text.replace(/[\\\n\t\0]/g, (c) => ({ '\\': '\\\\', '\n': '\\n', '\t': '\\t', '\0': '\\u0000' })[c]!).replaceAll(quote, `\\${quote}`)

/** A value as it would be written in Java. An object is named by its label. */
export function valueText(value: JavaValue): string {
  if (value.kind === 'null') return 'null'
  if (value.kind === 'reference') return value.id
  if (value.kind === 'string') return `"${escaped(value.text, '"')}"`
  return value.type === 'char' ? `'${escaped(value.text, "'")}'` : value.text
}

/** Names of the events for the timeline. The words are English and go through t(). */
export const EVENTS = {
  'program-start': 'Program starts',
  'program-end': 'Program ends',
  'class-init': 'Class is prepared',
  'method-call': 'Method is called',
  'constructor-enter': 'Constructor is called',
  'frame-push': 'New frame on the stack',
  bind: 'Parameter gets a copy',
  declare: 'New variable',
  assign: 'Variable changes',
  allocate: 'New object',
  'allocate-array': 'New array',
  'field-init': 'Field gets its first value',
  'field-write': 'Field changes',
  'element-write': 'Array element changes',
  collection: 'List changes',
  branch: 'Condition of an if',
  loop: 'Condition of a loop',
  output: 'Output',
  'method-return': 'Method returns',
  'constructor-exit': 'Constructor is finished',
  'frame-pop': 'Frame disappears',
  throw: 'Exception is thrown',
  propagate: 'Exception leaves the method',
  catch: 'Exception is caught',
  finally: 'finally runs',
} as const satisfies Record<ExecutionEvent['kind'], string>

/** A value on its way has no name in the program, so words say what it is. They must not look like code. */
export const MOVING: Record<Moving['from'], string> = { new: 'new object, not stored yet', return: 'result of the call', caught: 'caught exception, not stored yet' }

export const COPIES = { primitive: 'Primitive value is copied', reference: 'Reference is copied' } as const

export function eventName(event: ExecutionEvent): string {
  if ((event.kind === 'declare' || event.kind === 'assign') && event.from) {
    if (event.value.kind === 'primitive') return COPIES.primitive
    if (event.value.kind === 'reference') return COPIES.reference
  }
  return EVENTS[event.kind]
}

/** The short fact beside the name of the event: which variable, which object, which method. Always Java and never translated. */
export function eventFact(event: ExecutionEvent): string {
  switch (event.kind) {
    case 'declare': case 'assign': case 'bind': return `${event.name} = ${valueText(event.value)}`
    case 'allocate': case 'allocate-array': return event.object.id
    case 'field-init': case 'field-write': return `${event.id ?? event.class}.${event.field} = ${valueText(event.value)}`
    case 'element-write': return `${event.id}[${event.index}] = ${valueText(event.value)}`
    case 'collection': return event.call
    case 'method-call': case 'constructor-enter': case 'constructor-exit': case 'propagate': return event.runs
    case 'method-return': return event.value ? `return ${valueText(event.value)}` : event.runs
    case 'frame-push': return event.frame.method
    case 'branch': return `${event.condition}: ${event.result}`
    case 'loop': return event.each ? '' : `${event.condition}: ${event.result}`
    case 'output': return valueText({ kind: 'string', text: event.text.replace(/\n$/, '') }).slice(1, -1)
    case 'class-init': return event.class.name
    case 'throw': case 'catch': case 'finally': return event.id
    default: return ''
  }
}
