import { describe, expect, it } from 'vitest'

import { normalizeIdentifier } from '@/search/identifier'
import { plainSummary } from '@/search/searchRow'
import { richText } from '../helpers/searchFixtures'
import {
  ADVANCED_SEARCH_PATH,
  isRecent,
  MAX_POSTED_BY_NAMES,
  parseAdvancedSearchParams,
  parseSearchParams,
  type AdvancedSearchParams,
} from '@/search/params'
import { indexedCollections, liveCollections, searchCanonicalPath } from '@/search/searchTargets'

describe('normalizeIdentifier', () => {
  it('ignores case, spaces and punctuation', () => {
    const key = normalizeIdentifier('Res. No. 2026-014')
    expect(key).toBe('resno2026014')
    expect(normalizeIdentifier('res no 2026014')).toBe(key)
    expect(normalizeIdentifier('RES-NO-2026/014')).toBe(key)
  })

  it('collapses each reviewed prefix alias to one canonical form', () => {
    expect(normalizeIdentifier('Resolution No. 2026-014')).toBe(
      normalizeIdentifier('Res. No. 2026-014'),
    )
    expect(normalizeIdentifier('Executive Order 12')).toBe(normalizeIdentifier('EO 12'))
    expect(normalizeIdentifier('Executive Order 12')).toBe('eo12')
    expect(normalizeIdentifier('Memorandum 3')).toBe(normalizeIdentifier('Memo 3'))
  })

  it('only maps aliases at the start and keeps unrelated prefixes apart', () => {
    expect(normalizeIdentifier('Act 12')).toBe('act12')
    expect(normalizeIdentifier('Research 12')).toBe('research12')
    expect(normalizeIdentifier('Annual Resolution 12')).toBe('annualresolution12')
    expect(normalizeIdentifier('EO 12')).not.toBe(normalizeIdentifier('Act 12'))
  })

  it('normalizes unicode composition', () => {
    expect(normalizeIdentifier('Caf\u0065\u0301 1')).toBe(normalizeIdentifier('Caf\u00e9 1'))
  })

  it('yields no key for empty or markup-only input', () => {
    expect(normalizeIdentifier('')).toBe('')
    expect(normalizeIdentifier('  -- . ')).toBe('')
    expect(normalizeIdentifier('<b></b>')).toBe('')
    expect(normalizeIdentifier(null)).toBe('')
    expect(normalizeIdentifier(undefined)).toBe('')
  })
})

describe('parseSearchParams', () => {
  const parse = (raw: Record<string, string | string[] | undefined>) => parseSearchParams(raw)

  it('uses defaults for missing values', () => {
    expect(parse({})).toEqual({ q: null, type: 'all', page: 1 })
  })

  it('reads the first value of a repeated parameter', () => {
    expect(parse({ q: ['alpha', 'beta'] }).q).toBe('alpha')
    expect(parse({ q: [] }).q).toBeNull()
    expect(parse({ type: ['reports', 'updates'] }).type).toBe('reports')
  })

  it('treats empty, whitespace and one-character queries as the prompt state', () => {
    expect(parse({ q: '' }).q).toBeNull()
    expect(parse({ q: '   ' }).q).toBeNull()
    expect(parse({ q: 'a' }).q).toBeNull()
    expect(parse({ q: ' a ' }).q).toBeNull()
    expect(parse({ q: 'ab' }).q).toBe('ab')
  })

  it('limits the query to 100 characters', () => {
    expect(parse({ q: 'a'.repeat(101) }).q).toBe('a'.repeat(100))
    expect(Array.from(parse({ q: '\u{1F600}'.repeat(150) }).q ?? '')).toHaveLength(100)
  })

  it('collapses whitespace and normalizes to NFC', () => {
    expect(parse({ q: '  student \t\n  council  ' }).q).toBe('student council')
    expect(parse({ q: 'Caf\u0065\u0301' }).q).toBe('Caf\u00e9')
  })

  it('removes like wildcards but keeps other text', () => {
    expect(parse({ q: '%' }).q).toBeNull()
    expect(parse({ q: '50%_off\\x' }).q).toBe('50offx')
    expect(parse({ q: '<script>alert(1)</script>' }).q).toBe('<script>alert(1)</script>')
    expect(parse({ q: 'a&b #c' }).q).toBe('a&b #c')
  })

  it('maps an unknown type to all', () => {
    expect(parse({ type: 'updates' }).type).toBe('updates')
    expect(parse({ type: 'issuances' }).type).toBe('issuances')
    expect(parse({ type: 'reports' }).type).toBe('reports')
    expect(parse({ type: 'documents' }).type).toBe('all')
    expect(parse({ type: 'REPORTS' }).type).toBe('all')
    expect(parse({ type: '' }).type).toBe('all')
  })

  it('accepts only positive integer pages', () => {
    expect(parse({ page: '3' }).page).toBe(3)
    for (const bad of [
      '0',
      '-1',
      '1.5',
      'abc',
      '',
      '1e3',
      '99999999999999999999',
      ' 2',
      '+2',
      '0x2',
    ])
      expect(parse({ page: bad }).page, bad).toBe(1)
    expect(parse({ page: ['4', '5'] }).page).toBe(4)
  })
})

describe('isRecent', () => {
  const now = new Date('2026-11-09T00:00:00.000Z')
  const daysAgo = (days: number) => new Date(now.getTime() - days * 86_400_000).toISOString()

  it('is true up to 30 days and false after', () => {
    expect(isRecent(daysAgo(0), now)).toBe(true)
    expect(isRecent(daysAgo(29), now)).toBe(true)
    expect(isRecent(daysAgo(30), now)).toBe(true)
    expect(isRecent(daysAgo(31), now)).toBe(false)
  })

  it('honors a custom window', () => {
    expect(isRecent(daysAgo(8), now, 7)).toBe(false)
    expect(isRecent(daysAgo(6), now, 7)).toBe(true)
  })

  it('is false for missing, invalid or future dates', () => {
    expect(isRecent(null, now)).toBe(false)
    expect(isRecent(undefined, now)).toBe(false)
    expect(isRecent('not a date', now)).toBe(false)
    expect(isRecent(daysAgo(-1), now)).toBe(false)
  })
})

describe('search targets', () => {
  it('indexes posts, issuances and reports and all have live routes', () => {
    expect([...indexedCollections].sort()).toEqual(['issuances', 'posts', 'reports'])
    expect([...liveCollections].sort()).toEqual(['issuances', 'posts', 'reports'])
  })

  it('builds encoded canonical paths', () => {
    expect(searchCanonicalPath('posts', 'hello-world')).toBe('/posts/hello-world')
    expect(searchCanonicalPath('issuances', 'res-1')).toBe('/issuances/res-1')
    expect(searchCanonicalPath('reports', 'q1')).toBe('/reports/q1')
    expect(searchCanonicalPath('posts', 'a b/../c?d#e%')).toBe('/posts/a%20b%2F..%2Fc%3Fd%23e%25')
  })

  it('throws for unregistered collections and empty slugs', () => {
    expect(() => searchCanonicalPath('documents', 'x')).toThrow()
    expect(() => searchCanonicalPath('constructor', 'x')).toThrow()
    expect(() => searchCanonicalPath('posts', '')).toThrow()
  })
})

describe('plainSummary', () => {
  it('caps_by_utf16_length_without_splitting_a_surrogate_pair', () => {
    const out = plainSummary(richText('x'.repeat(299) + '\u{1F600}\u{1F600}'))!
    expect(out.length).toBeLessThanOrEqual(300)
    expect(out).toBe('x'.repeat(299))
    expect(plainSummary(richText('\u{1F600}'.repeat(200)))!.length).toBe(300)
  })
})

describe('parseAdvancedSearchParams', () => {
  const parse = (raw: Record<string, string | string[] | undefined>) =>
    parseAdvancedSearchParams(raw)

  it('exposes the advanced search route', () => {
    expect(ADVANCED_SEARCH_PATH).toBe('/advanced-search')
  })

  it('returns safe defaults for missing values', () => {
    const params: AdvancedSearchParams = parse({})
    expect(params).toEqual({
      q: null,
      type: 'all',
      page: 1,
      titleOnly: false,
      postedBy: [],
      newerThan: null,
      olderThan: null,
      order: 'relevance',
    })
  })

  it('keeps the base q, type and page rules', () => {
    expect(parse({ q: '  student \t\n  council  ' }).q).toBe('student council')
    expect(parse({ q: 'Caf\u0065\u0301' }).q).toBe('Caf\u00e9')
    expect(parse({ q: 'a' }).q).toBeNull()
    expect(parse({ q: '\u{1F600}' }).q).toBeNull()
    expect(parse({ q: '\u{1F600}\u{1F600}' }).q).toBe('\u{1F600}\u{1F600}')
    expect(parse({ q: '%' }).q).toBeNull()
    expect(parse({ q: '50%_off\\x' }).q).toBe('50offx')
    expect(parse({ q: 'a'.repeat(101) }).q).toBe('a'.repeat(100))
    expect(Array.from(parse({ q: '\u{1F600}'.repeat(150) }).q ?? '')).toHaveLength(100)
    expect(parse({ type: 'updates' }).type).toBe('updates')
    expect(parse({ type: 'issuances' }).type).toBe('issuances')
    expect(parse({ type: 'reports' }).type).toBe('reports')
    expect(parse({ type: 'documents' }).type).toBe('all')
    expect(parse({ type: 'REPORTS' }).type).toBe('all')
    expect(parse({ type: '' }).type).toBe('all')
  })

  it('accepts only positive integer pages with a maximum', () => {
    expect(parse({ page: '3' }).page).toBe(3)
    for (const bad of [
      '0',
      '-1',
      '1.5',
      'abc',
      '',
      '1e3',
      '99999999999999999999',
      ' 2',
      '+2',
      '0x2',
    ])
      expect(parse({ page: bad }).page, bad).toBe(1)
    expect(parse({ page: '10000' }).page).toBe(10000)
    expect(parse({ page: '10001' }).page).toBe(1)
    expect(parse({ page: ['4', '5'] }).page).toBe(4)
    expect(parse({ page: [] }).page).toBe(1)
  })

  it('reads the first value of a repeated parameter consistently', () => {
    expect(parse({ q: ['alpha', 'beta'] }).q).toBe('alpha')
    expect(parse({ type: ['reports', 'updates'] }).type).toBe('reports')
    expect(parse({ newerThan: ['2026-01-02', '2026-01-03'] }).newerThan).toBe('2026-01-02')
    expect(parse({ olderThan: ['2026-01-02', 'bogus'] }).olderThan).toBe('2026-01-02')
    expect(parse({ order: ['date', 'relevance'] }).order).toBe('date')
    expect(parse({ order: ['bogus', 'date'] }).order).toBe('relevance')
  })

  it('never throws on unknown, empty or malformed input', () => {
    expect(() => parseAdvancedSearchParams({})).not.toThrow()
    expect(() =>
      parseAdvancedSearchParams({
        q: [],
        type: [],
        page: [],
        titleOnly: [],
        postedBy: [],
        newerThan: [],
        olderThan: [],
        order: [],
      }),
    ).not.toThrow()
    expect(() => parseAdvancedSearchParams(null)).not.toThrow()
    expect(() => parseAdvancedSearchParams(undefined)).not.toThrow()
    expect(parseAdvancedSearchParams(null)).toEqual(parseAdvancedSearchParams({}))
    expect(parseAdvancedSearchParams(undefined)).toEqual(parseAdvancedSearchParams({}))
    const junk = {
      q: 5,
      type: 7,
      page: {},
      titleOnly: {},
      postedBy: {},
      newerThan: {},
      olderThan: {},
      order: {},
      unknownParam: 'x',
    } as unknown as Record<string, string>
    expect(() => parseAdvancedSearchParams(junk)).not.toThrow()
    expect(parseAdvancedSearchParams(junk)).toEqual({
      q: null,
      type: 'all',
      page: 1,
      titleOnly: false,
      postedBy: [],
      newerThan: null,
      olderThan: null,
      order: 'relevance',
    })
  })

  describe('titleOnly', () => {
    it('is true only for safe affirmative values', () => {
      expect(parse({ titleOnly: '1' }).titleOnly).toBe(true)
      expect(parse({ titleOnly: 'true' }).titleOnly).toBe(true)
      expect(parse({ titleOnly: 'on' }).titleOnly).toBe(true)
    })

    it('is false for missing, unknown or unsafe values', () => {
      expect(parse({}).titleOnly).toBe(false)
      expect(parse({ titleOnly: '' }).titleOnly).toBe(false)
      expect(parse({ titleOnly: '0' }).titleOnly).toBe(false)
      expect(parse({ titleOnly: 'off' }).titleOnly).toBe(false)
      expect(parse({ titleOnly: 'no' }).titleOnly).toBe(false)
      expect(parse({ titleOnly: 'yes' }).titleOnly).toBe(false)
      expect(parse({ titleOnly: 'TRUE' }).titleOnly).toBe(false)
      expect(parse({ titleOnly: 'True' }).titleOnly).toBe(false)
      expect(parse({ titleOnly: 'ON' }).titleOnly).toBe(false)
      expect(parse({ titleOnly: 'true ' }).titleOnly).toBe(false)
      expect(parse({ titleOnly: ' true' }).titleOnly).toBe(false)
      expect(parse({ titleOnly: '1 ' }).titleOnly).toBe(false)
      expect(parse({ titleOnly: 'onn' }).titleOnly).toBe(false)
      expect(parse({ titleOnly: [] }).titleOnly).toBe(false)
    })

    it('uses the first value when repeated', () => {
      expect(parse({ titleOnly: ['1', '0'] }).titleOnly).toBe(true)
      expect(parse({ titleOnly: ['0', '1'] }).titleOnly).toBe(false)
      expect(parse({ titleOnly: ['bogus', '1'] }).titleOnly).toBe(false)
      expect(parse({ titleOnly: ['true', 'off'] }).titleOnly).toBe(true)
      expect(parse({ titleOnly: ['on', 'off'] }).titleOnly).toBe(true)
    })
  })

  describe('postedBy', () => {
    it('parses comma-separated names, trimmed with collapsed whitespace', () => {
      expect(parse({ postedBy: 'Alice' }).postedBy).toEqual(['Alice'])
      expect(parse({ postedBy: 'Alice,Bob' }).postedBy).toEqual(['Alice', 'Bob'])
      expect(parse({ postedBy: ' Alice , Bob ' }).postedBy).toEqual(['Alice', 'Bob'])
      expect(parse({ postedBy: 'Alice   Smith' }).postedBy).toEqual(['Alice Smith'])
      expect(parse({ postedBy: 'Alice\t\nSmith' }).postedBy).toEqual(['Alice Smith'])
      expect(parse({ postedBy: 'Alice Smith,Bob Jones' }).postedBy).toEqual([
        'Alice Smith',
        'Bob Jones',
      ])
    })

    it('drops empty entries', () => {
      expect(parse({}).postedBy).toEqual([])
      expect(parse({ postedBy: '' }).postedBy).toEqual([])
      expect(parse({ postedBy: '   ' }).postedBy).toEqual([])
      expect(parse({ postedBy: ',,' }).postedBy).toEqual([])
      expect(parse({ postedBy: 'a,,b' }).postedBy).toEqual(['a', 'b'])
      expect(parse({ postedBy: ',a, ,b,' }).postedBy).toEqual(['a', 'b'])
      expect(parse({ postedBy: [] }).postedBy).toEqual([])
    })

    it('keeps case for later matching', () => {
      expect(parse({ postedBy: 'Alice' }).postedBy).toEqual(['Alice'])
      expect(parse({ postedBy: 'alice' }).postedBy).toEqual(['alice'])
    })

    it('is bounded in name count and name length', () => {
      const many = Array.from({ length: 1000 }, (_, i) => `name${i}`).join(',')
      const result = parse({ postedBy: many }).postedBy
      expect(result.length).toBeLessThanOrEqual(MAX_POSTED_BY_NAMES)
      expect(result.length).toBeGreaterThan(0)
      const longName = parse({ postedBy: 'x'.repeat(1000) }).postedBy[0]
      expect(longName.length).toBeLessThanOrEqual(100)
      expect(() => parse({ postedBy: many + ',' + 'y'.repeat(5000) })).not.toThrow()
    })

    it('uses the first value when repeated', () => {
      expect(parse({ postedBy: ['a,b', 'c'] }).postedBy).toEqual(['a', 'b'])
      expect(parse({ postedBy: ['bogus', 'a'] }).postedBy).toEqual(['bogus'])
    })
  })

  describe('newerThan and olderThan', () => {
    it('accepts only valid ISO YYYY-MM-DD calendar dates', () => {
      expect(parse({ newerThan: '2026-01-31' }).newerThan).toBe('2026-01-31')
      expect(parse({ olderThan: '2024-02-29' }).olderThan).toBe('2024-02-29')
      expect(parse({ newerThan: '2026-12-31' }).newerThan).toBe('2026-12-31')
    })

    it('ignores invalid dates', () => {
      for (const bad of [
        '',
        'bogus',
        '2026-1-1',
        '2026-01-1',
        '2026-1-01',
        '26-01-01',
        '2026-01-01T00:00:00Z',
        '2026-01-01T00:00:00.000Z',
        '2026-01-01 00:00:00',
        '2026/01/01',
        '01-01-2026',
        '2026-00-01',
        '2026-13-01',
        '2026-01-00',
        '2026-01-32',
        '2026-02-29',
        '2026-02-30',
        '2025-02-29',
        '2026-04-31',
        '2026-01-01x',
        'x2026-01-01',
        ' 2026-01-01',
        '2026-01-01 ',
      ]) {
        expect(parse({ newerThan: bad }).newerThan, bad).toBeNull()
        expect(parse({ olderThan: bad }).olderThan, bad).toBeNull()
      }
      expect(parse({ newerThan: '2024-02-29' }).newerThan).toBe('2024-02-29')
      expect(parse({}).newerThan).toBeNull()
      expect(parse({}).olderThan).toBeNull()
    })

    it('preserves an invalid range without throwing; range policy belongs to querying', () => {
      const params = parse({ newerThan: '2026-12-31', olderThan: '2026-01-01' })
      expect(params.newerThan).toBe('2026-12-31')
      expect(params.olderThan).toBe('2026-01-01')
    })

    it('does not reset page when filters are present', () => {
      const params = parse({ page: '4', titleOnly: '1', newerThan: '2026-01-01' })
      expect(params.page).toBe(4)
      expect(parse({ page: '4', order: 'bogus' }).page).toBe(4)
      expect(parse({ page: '4', order: 'date' }).page).toBe(4)
      expect(parse({ titleOnly: '1' }).page).toBe(1)
    })
  })

  describe('order', () => {
    it('defaults to relevance and accepts only relevance or date', () => {
      expect(parse({}).order).toBe('relevance')
      expect(parse({ order: 'relevance' }).order).toBe('relevance')
      expect(parse({ order: 'date' }).order).toBe('date')
      expect(parse({ order: 'newest' }).order).toBe('relevance')
      expect(parse({ order: 'DATE' }).order).toBe('relevance')
      expect(parse({ order: '' }).order).toBe('relevance')
      expect(parse({ order: ' date' }).order).toBe('relevance')
      expect(parse({ order: [] }).order).toBe('relevance')
    })
  })
})
