import { expect, test } from 'vitest'
import type { ClosetItem, Outfit } from '../types'
import {
  countMissingItems,
  dateKey,
  findSameOutfit,
  monthMatrix,
  outfitSignature,
  resolveOutfitItems,
  shiftMonth,
  toggleWorn,
  wornIndex,
} from './outfits'

function makeItem(id: string, category: ClosetItem['category']): ClosetItem {
  return {
    id,
    createdAt: 1,
    imageBlob: new Blob(['x']),
    category,
    seasons: [],
    colors: [],
  }
}

const outfit: Outfit = {
  id: 'o1',
  createdAt: 1,
  itemIds: { top: 't1', bottom: 'b1' },
  wornDates: ['2026-08-10'],
}

test('date key uses local calendar date', () => {
  expect(dateKey(new Date(2026, 7, 12))).toBe('2026-08-12')
})

test('same items mean the same outfit regardless of key order', () => {
  expect(outfitSignature({ bottom: 'b1', top: 't1' })).toBe(
    outfitSignature({ top: 't1', bottom: 'b1' }),
  )
  expect(findSameOutfit([outfit], { top: 't1', bottom: 'b1' })).toBe(outfit)
  expect(findSameOutfit([outfit], { top: 't1' })).toBeUndefined()
})

test('marking worn toggles the date and keeps dates sorted', () => {
  const added = toggleWorn(outfit, '2026-08-01')
  expect(added.wornDates).toEqual(['2026-08-01', '2026-08-10'])
  expect(toggleWorn(added, '2026-08-01').wornDates).toEqual(['2026-08-10'])
})

test('resolves items and reports the deleted ones', () => {
  const items = [makeItem('t1', 'top')]
  expect(Object.keys(resolveOutfitItems(outfit, items))).toEqual(['top'])
  expect(countMissingItems(outfit, items)).toBe(1)
  expect(countMissingItems(outfit, [...items, makeItem('b1', 'bottom')])).toBe(0)
})

test('worn index groups outfits by day', () => {
  const other: Outfit = { ...outfit, id: 'o2', wornDates: ['2026-08-10', '2026-08-11'] }
  const index = wornIndex([outfit, other])
  expect(index.get('2026-08-10')).toHaveLength(2)
  expect(index.get('2026-08-11')).toHaveLength(1)
})

test('month grid pads to full weeks starting on sunday', () => {
  const weeks = monthMatrix(2026, 7)
  expect(weeks[0]).toHaveLength(7)
  // 2026-08-01 是周六，所以第一周前面有 6 个空格
  expect(weeks[0].slice(0, 6).every((c) => c === null)).toBe(true)
  expect(weeks[0][6]).toBe('2026-08-01')
  expect(weeks.flat().filter(Boolean)).toHaveLength(31)
  expect(weeks.flat()).toHaveLength(weeks.length * 7)
})

test('month shift crosses year boundaries', () => {
  expect(shiftMonth(2026, 0, -1)).toEqual({ year: 2025, month0: 11 })
  expect(shiftMonth(2026, 11, 1)).toEqual({ year: 2027, month0: 0 })
})
