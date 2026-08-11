import { canPickOutfit, filterItems, pickOutfit } from './randomOutfit'
import type { ClosetItem } from '../types'

const item = (
  id: string, category: ClosetItem['category'],
  seasons: ClosetItem['seasons'], colors: ClosetItem['colors'],
): ClosetItem => ({
  id, createdAt: 1, imageBlob: new Blob(), category, seasons, colors,
})

test('filter by season intersection', () => {
  const items = [
    item('1', 'top', ['summer'], ['white']),
    item('2', 'top', ['winter'], ['black']),
  ]
  expect(filterItems(items, { seasons: ['summer'], colors: [] }).map(i => i.id))
    .toEqual(['1'])
})

test('picks one per available category', () => {
  const items = [
    item('t', 'top', ['summer'], ['white']),
    item('b', 'bottom', ['summer'], ['blue']),
    item('s', 'shoes', ['summer'], ['black']),
  ]
  const pick = pickOutfit(items, { seasons: [], colors: [] }, () => 0)
  expect(pick.slots.top?.id).toBe('t')
  expect(pick.slots.bottom?.id).toBe('b')
  expect(pick.slots.shoes?.id).toBe('s')
  expect(pick.empty).toBe(false)
})

test('empty when no core pieces', () => {
  const items = [item('o', 'outer', ['summer'], ['beige'])]
  const pick = pickOutfit(items, { seasons: [], colors: [] }, () => 0)
  expect(pick.empty).toBe(true)
  expect(pick.missing).toContain('top')
})

test('canPickOutfit false when only outer exists', () => {
  const items = [item('o', 'outer', ['summer'], ['beige'])]
  expect(canPickOutfit(items, { seasons: [], colors: [] })).toBe(false)
})
