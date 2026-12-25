import { autocompletion, closeBrackets, closeBracketsKeymap, completeAnyWord, completeFromList, completionKeymap, insertBracket, type CompletionSource } from '@codemirror/autocomplete'
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands'
import { java } from '@codemirror/lang-java'
import { bracketMatching, indentOnInput, indentUnit, syntaxHighlighting } from '@codemirror/language'
import { EditorState, RangeSetBuilder, StateEffect, StateField } from '@codemirror/state'
import { Decoration, drawSelection, EditorView, highlightActiveLine, keymap, lineNumbers, ViewPlugin, type DecorationSet, type ViewUpdate } from '@codemirror/view'
import { classHighlighter } from '@lezer/highlight'
import { useEffect, useRef, useState } from 'react'
import { useT } from '../lib/i18n.tsx'
import { useTouch } from '../lib/media.ts'
import { plainQuotes } from '../lib/text.ts'

const KEYS = ['{', '}', '(', ')', ';', '"', '<', '>']
const WORDS = ('abstract boolean break case catch char class continue default do double else extends final finally for if implements import instanceof int interface long new null package private protected public return static super switch this throw throws true false try void while '
  + 'String Integer Double Math Object Scanner System ArrayList Arrays Override length charAt equals toString substring indexOf println printf format parseInt').split(' ')

const listed = completeFromList(WORDS.map((label) => ({ label, type: 'keyword' })))
const afterTwoLetters = (source: CompletionSource): CompletionSource => (context) => (context.matchBefore(/\w{2,}$/) ? source(context) : null)

/** Wrapped lines continue four spaces deeper than the line they belong to. */
const hangingIndent = ViewPlugin.fromClass(class {
  decorations: DecorationSet
  constructor(view: EditorView) { this.decorations = this.build(view) }
  update(u: ViewUpdate) { if (u.docChanged || u.viewportChanged) this.decorations = this.build(u.view) }
  build({ state, visibleRanges }: EditorView) {
    const marks = new RangeSetBuilder<Decoration>()
    for (const { from, to } of visibleRanges) {
      for (let at = from; at <= to;) {
        const line = state.doc.lineAt(at)
        const indent = line.text.search(/\S|$/) + 4
        marks.add(line.from, line.from, Decoration.line({ attributes: { style: `--hang:${indent}ch` } }))
        at = line.to + 1
      }
    }
    return marks.finish()
  }
}, { decorations: (plugin) => plugin.decorations })

const setErrors = StateEffect.define<number[]>()
const errorLines = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(marks, tr) {
    let next = marks.map(tr.changes)
    for (const effect of tr.effects) {
      if (!effect.is(setErrors)) continue
      const lines = [...new Set(effect.value)].filter((n) => n >= 1 && n <= tr.state.doc.lines).sort((a, b) => a - b)
      next = Decoration.set(lines.map((n) => Decoration.line({ class: 'cm-error' }).range(tr.state.doc.line(n).from)))
    }
    return next
  },
  provide: (field) => EditorView.decorations.from(field),
})

/** iOS can turn quotes and dashes into typographic ones, which Java rejects. */
const plainInput = EditorView.inputHandler.of((view, from, to, text) => {
  const plain = plainQuotes(text)
  if (plain === text) return false
  view.dispatch({ changes: { from, to, insert: plain }, selection: { anchor: from + plain.length }, userEvent: 'input.type' })
  return true
})

const extensions = (suggestions: boolean, label: string) => [
  lineNumbers(), history(), drawSelection(), indentOnInput(), bracketMatching(), closeBrackets(), highlightActiveLine(),
  indentUnit.of('    '), EditorState.tabSize.of(4), EditorView.lineWrapping,
  java(), syntaxHighlighting(classHighlighter), errorLines, plainInput, hangingIndent,
  suggestions ? autocompletion({ override: [listed, completeAnyWord].map(afterTwoLetters), selectOnOpen: false, icons: false, maxRenderedOptions: 4 }) : [],
  EditorView.contentAttributes.of({ 'aria-label': label, autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false' }),
  EditorView.scrollMargins.of(() => ({ bottom: 70, top: 20 })),
  keymap.of([...closeBracketsKeymap, ...defaultKeymap, ...historyKeymap, ...completionKeymap, indentWithTab]),
]

function insert(view: EditorView, key: string) {
  const pair = insertBracket(view.state, key)
  view.dispatch(pair ?? { ...view.state.replaceSelection(key), userEvent: 'input.type', scrollIntoView: true })
  view.focus()
}

/** Sits directly above the phone keyboard, using the part of the page that is still visible. */
function KeyRow({ view }: { view: EditorView }) {
  const t = useT()
  const [bottom, setBottom] = useState(0)
  useEffect(() => {
    const viewport = window.visualViewport
    if (!viewport) return
    const place = () => setBottom(Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop))
    place()
    viewport.addEventListener('resize', place)
    viewport.addEventListener('scroll', place)
    return () => {
      viewport.removeEventListener('resize', place)
      viewport.removeEventListener('scroll', place)
    }
  }, [])
  return (
    <div className="keys" dir="ltr" style={{ bottom }} role="toolbar" aria-label={t('Java symbols')} onMouseDown={(e) => e.preventDefault()}>
      {KEYS.map((key) => <button key={key} type="button" tabIndex={-1} onClick={() => insert(view, key)}>{key}</button>)}
      <button type="button" tabIndex={-1} aria-label={t('Hide keyboard')} onClick={() => view.contentDOM.blur()}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9l7 7 7-7" /></svg>
      </button>
    </div>
  )
}

interface Props { name: string; code: string; suggestions: boolean; errors: number[]; focus?: { line: number; n: number }; onChange: (code: string) => void }

export default function Editor({ name, code, suggestions, errors, focus, onChange }: Props) {
  const t = useT()
  const touch = useTouch()
  const host = useRef<HTMLDivElement>(null)
  const [view, setView] = useState<EditorView>()
  const [focused, setFocused] = useState(false)
  const change = useRef(onChange)
  change.current = onChange
  const first = useRef(code)

  useEffect(() => {
    const listener = EditorView.updateListener.of((u) => {
      if (u.docChanged) change.current(u.state.doc.toString())
      if (u.focusChanged) setFocused(u.view.hasFocus)
    })
    const editor = new EditorView({ parent: host.current!, state: EditorState.create({ doc: first.current, extensions: [extensions(suggestions, t('Code in {name}', { name })), listener] }) })
    setView(editor)
    return () => editor.destroy()
  }, [name, suggestions])

  const lines = errors.join()
  useEffect(() => { view?.dispatch({ effects: setErrors.of(lines ? lines.split(',').map(Number) : []) }) }, [view, lines])

  useEffect(() => {
    if (!view || !focus || focus.line > view.state.doc.lines) return
    const anchor = view.state.doc.line(focus.line).to
    view.dispatch({ selection: { anchor }, effects: EditorView.scrollIntoView(anchor, { y: 'center' }) })
    if (!touch) view.focus()
  }, [view, focus?.n])

  return (
    <>
      <div ref={host} className="editor" dir="ltr" />
      {view && focused && touch && <KeyRow view={view} />}
    </>
  )
}
