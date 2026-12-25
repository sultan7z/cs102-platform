import { describe, expect, it } from 'vitest'
import { topics } from '../../content/index.ts'
import { translator } from './i18n.tsx'
import { find, searchIndex } from './search.ts'

const en = searchIndex(translator('en'))
const ar = searchIndex(translator('ar'))
const links = (hits: typeof en) => hits.map((h) => h.href)

describe('search', () => {
  it('contains every trace, bug and problem once', () => {
    const items = topics.reduce((n, t) => n + t.traces.length + t.bugs.length + t.problems.length, 0)
    expect(en.filter((h) => ['trace', 'bug', 'problem'].includes(h.kind))).toHaveLength(items)
    expect(new Set(links(en)).size).toBe(en.length)
  })
  it('finds a topic by its title first', () => expect(find(en, 'collections')[0].href).toBe('#/t/collections'))
  it('finds English titles in the Arabic interface', () => expect(links(find(ar, 'generics'))).toContain('#/t/generics'))
  it('ignores the spelling of alef and vowel signs', () => expect(links(find(ar, 'الاعدادات'))).toContain('#/settings'))
  it('needs every word', () => expect(find(en, 'collections zzz')).toEqual([]))
  it('returns nothing for an empty search', () => expect(find(en, '  ')).toEqual([]))
})
