import { describe, expect, it } from 'vitest'
import { migrations } from '@/migrations'

import {
  comparePositions,
  positionOptions,
  positionRank,
  resolvePosition,
} from '@/collections/People/positions'

describe('people position order', () => {
  it('keeps 36 titles with President first, Vice President second, Assistant Website Manager last', () => {
    expect(positionOptions).toHaveLength(36)
    expect(positionOptions[0].label).toBe('President')
    expect(positionOptions[1].label).toBe('Vice President')
    expect(positionOptions.at(-1)?.label).toBe('Assistant Website Manager')
  })

  it('ranks known titles and puts Other or legacy text last', () => {
    expect(positionRank('President')).toBe(0)
    expect(positionRank('Vice President')).toBe(1)
    expect(positionRank('Assistant Website Manager')).toBe(35)
    expect(positionRank('Other')).toBe(36)
    expect(positionRank('Legacy title')).toBe(36)
    expect(positionRank(null)).toBe(36)
  })

  it('sorts President before Assistant Website Manager, then by name', () => {
    const rows = [
      { position: 'Assistant Website Manager', personName: 'Zed', startDate: null },
      { position: 'President', personName: 'Bea', startDate: null },
      { position: 'President', personName: 'Ana', startDate: null },
    ].sort(comparePositions)
    expect(rows.map((row) => `${row.position}:${row.personName}`)).toEqual([
      'President:Ana',
      'President:Bea',
      'Assistant Website Manager:Zed',
    ])
  })

  it('resolves codes and Other without leaking codes', () => {
    expect(resolvePosition('p01', null)).toBe('President')
    expect(resolvePosition('p35', null)).toBe('Assistant Website Manager')
    expect(resolvePosition('p36', null)).toBe('Vice President')
    expect(resolvePosition('other', 'Custom role')).toBe('Custom role')
  })
})

it('registers both People position migrations in order', () => {
  const names = migrations.map(({ name }) => name)
  const positionsIndex = names.indexOf('20261208_080916_people_positions')
  expect(positionsIndex).toBeGreaterThanOrEqual(0)
  expect(names[positionsIndex + 1]).toBe('20261208_085906_people_vice_president')
})
