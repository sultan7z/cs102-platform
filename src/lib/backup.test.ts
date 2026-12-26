import { describe, expect, it } from 'vitest'
import { assessments } from '../../content/course.ts'
import backup from './backup-v1.json'
import { readBackup } from './backup.ts'

type Json = Record<string, any>
const read = (change: (b: Json) => void) => () => { const b: Json = structuredClone(backup); change(b); return readBackup(JSON.stringify(b)) }
const question = backup.exams[0].items.findIndex((i) => i.kind === 'question')
const preset = (more: Json) => (b: Json) => { b.settings.presets = { 'quiz-1': { minutes: 20, covers: ['arrays-2d'], mix: { questions: 8, traces: 2, bugs: 1, problems: 1 }, ...more } } }
const mix = (more: Json) => preset({ mix: { questions: 8, traces: 2, bugs: 1, problems: 1, ...more } })

describe('valid backups', () => {
  it('give the date and everything in the file', () => {
    const { savedAt, attempts, drafts, exams, settings } = read(() => {})()
    expect({ attempts, drafts, exams, settings }).toEqual({ attempts: backup.attempts, drafts: backup.drafts, exams: backup.exams, settings: backup.settings })
    expect(savedAt).toBe(Date.parse(backup.savedAt))
  })
  it.each<[string, (b: Json) => void]>([
    ['the settings of the first version', (b) => { b.settings = { language: 'en', suggestions: true, presets: {} } }],
    ['drafts of the first version', (b) => { b.drafts = [{ id: 'arrays-2d/p1', files: { 'Main.java': '' }, hints: 0, tried: [], runs: 3 }] }],
    ['no date', (b) => { delete b.savedAt }],
    ['no progress at all', (b) => { b.attempts = []; b.drafts = []; b.exams = []; b.settings = {} }],
    ['an exam that still runs', (b) => { delete b.exams[0].finishedAt; b.exams[0].items.forEach((i: Json) => { delete i.score; delete i.answer }) }],
    ['an exam format without topics chosen yet', preset({ covers: [] })],
    ['fields from a later version', (b) => { b.settings.later = 1; b.attempts[0].later = 1 }],
    ['the time of a hint', (b) => { b.drafts[0].hinted = 1.8e12; Object.assign(b.attempts.find((a: Json) => a.kind === 'problem'), { hints: 2, hinted: 1.8e12 }) }],
    ['help that was noted at the end of an exam, and an answer that was saved later', (b) => {
      b.exams[0].items.find((i: Json) => i.kind === 'problem').help = { hints: 2, hinted: 1.7e12, shown: 1.7e12 }
      b.attempts[0].graded = 1.8e12
    }],
  ])('may have %s', (_, change) => expect(read(change)).not.toThrow())
  it('accept the format of every assessment', () => {
    for (const { id, minutes, covers, mix } of assessments) expect(read((b) => { b.settings.presets = { [id]: { minutes, covers, mix } } })).not.toThrow()
  })
})

describe('damaged backups', () => {
  it.each<[string, (b: Json) => void]>([
    ['version', (b) => { delete b.version }],
    ['savedAt', (b) => { b.savedAt = 'yesterday' }],
    ['attempts', (b) => { delete b.attempts }],
    ['drafts', (b) => { b.drafts = {} }],
    ['exams', (b) => { b.exams = null }],
    ['settings', (b) => { b.settings = [] }],
    ['attempts[0]', (b) => { b.attempts[0] = null }],
    ['attempts[0].hinted', (b) => { b.attempts[0].hinted = 'today' }],
    ['drafts[0].hinted', (b) => { b.drafts[0].hinted = -1 }],
    ['attempts[0].graded', (b) => { b.attempts[0].graded = 'later' }],
    ['exams[0].items[0].help.shown', (b) => { b.exams[0].items[0].help = { shown: 'yes' } }],
    ['attempts[0].at', (b) => { b.attempts[0].at = '2026' }],
    ['attempts[0].kind', (b) => { b.attempts[0].kind = 'game' }],
    ['attempts[3].correct', (b) => { b.attempts[3].correct = 1 }],
    ['attempts[0].given', (b) => { b.attempts[0].given = 3 }],
    ['attempts[2].exam', (b) => { b.attempts[2].exam = 'quiz-1-1' }],
    ['drafts[0].id', (b) => { b.drafts[0].id = '../x' }],
    ['drafts[0].files', (b) => { b.drafts[0].files = {} }],
    ['drafts[0].files.Main.java', (b) => { b.drafts[0].files = { 'Main.java': 1 } }],
    ['drafts[0].hints', (b) => { b.drafts[0].hints = -1 }],
    ['drafts[0].tried', (b) => { delete b.drafts[0].tried }],
    ['drafts[1]', (b) => { b.drafts[1] = b.drafts[0] }],
    ['exams[0].id', (b) => { b.exams[0].id = 'a/b' }],
    ['exams[0].minutes', (b) => { b.exams[0].minutes = 0 }],
    ['exams[0].items', (b) => { b.exams[0].items = [] }],
    ['exams[0].items[0].kind', (b) => { b.exams[0].items[0].kind = 'lesson' }],
    ['exams[0].items[0].score', (b) => { b.exams[0].items[0].score = 99 }],
    [`exams[0].items[${question}].answer`, (b) => { b.exams[0].items[question].answer = '9' }],
    [`exams[0].items[${question}].score`, (b) => { delete b.exams[0].items[question].score }],
    ['settings.language', (b) => { b.settings.language = 'fr' }],
    ['settings.goal', (b) => { b.settings.goal = 101 }],
    ['settings.grades.final', (b) => { b.settings.grades = { final: 1000 } }],
    ['settings.plan.done', (b) => { b.settings.plan = { notes: {} } }],
    ['settings.presets', (b) => { b.settings.presets = [] }],
    ['settings.presets.quiz-1.minutes', preset({ minutes: 0 })],
    ['settings.presets.quiz-1.minutes', preset({ minutes: 7.5 })],
    ['settings.presets.quiz-1.covers', preset({ covers: 'arrays-2d' })],
    ['settings.presets.quiz-1.covers[1]', preset({ covers: ['arrays-2d', 'arrays-2d'] })],
    ['settings.presets.quiz-1.mix', preset({ mix: undefined })],
    ['settings.presets.quiz-1.mix.questions', mix({ questions: 31 })],
    ['settings.presets.quiz-1.mix.traces', mix({ traces: '2' })],
    ['settings.presets.quiz-1.mix.bugs', mix({ bugs: 1.5 })],
    ['settings.presets.quiz-1.mix.problems', mix({ problems: undefined })],
  ])('%s', (place, change) => {
    let error: unknown
    try { read(change)() } catch (e) { error = e }
    expect(error).toMatchObject({ message: 'This progress file is damaged, so nothing was changed.', place })
  })
  it.each<[string, (b: Json) => void]>([
    ['attempts[0]', (b) => { b.attempts[0].item = 'q999' }],
    ['drafts[0].id', (b) => { b.drafts[0].id = 'kotlin/p1' }],
    ['exams[0].preset', (b) => { b.exams[0].preset = 'quiz-9' }],
    ['exams[0].items[0]', (b) => { b.exams[0].items[0].topic = 'kotlin' }],
    ['settings.presets.quiz-9', (b) => { b.settings.presets = { 'quiz-9': {} } }],
    ['settings.presets.quiz-1.covers[0]', preset({ covers: ['kotlin'] })],
    ['settings.grades.bonus', (b) => { b.settings.grades = { bonus: 1 } }],
  ])('names what it does not know: %s', (place, change) => {
    let error: unknown
    try { read(change)() } catch (e) { error = e }
    expect(error).toMatchObject({ message: expect.stringContaining('does not know'), place })
  })
  it('says what kind of file it is', () => {
    expect(() => readBackup('{')).toThrow('not valid JSON')
    expect(() => readBackup('[]')).toThrow('not a CS102 progress file')
    expect(read((b) => { b.version = 2 })).toThrow('newer version')
  })
})
