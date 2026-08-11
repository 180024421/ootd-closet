import 'fake-indexeddb/auto'
import { beforeEach, expect, test } from 'vitest'
import {
  clearAllItems,
  listItems,
  putItem,
  deleteItem,
  getSettings,
  putSettings,
} from './closetDb'

beforeEach(async () => {
  await clearAllItems()
  await putSettings({ showWatermark: true })
})

test('put and list items', async () => {
  const blob = new Blob(['x'], { type: 'image/jpeg' })
  await putItem({
    id: 'a1',
    createdAt: 1,
    imageBlob: blob,
    category: 'top',
    seasons: ['summer'],
    colors: ['white'],
  })
  const items = await listItems()
  expect(items).toHaveLength(1)
  expect(items[0].id).toBe('a1')
})

test('delete item', async () => {
  const blob = new Blob(['x'], { type: 'image/jpeg' })
  await putItem({
    id: 'a1',
    createdAt: 1,
    imageBlob: blob,
    category: 'top',
    seasons: ['summer'],
    colors: ['white'],
  })
  await deleteItem('a1')
  expect(await listItems()).toHaveLength(0)
})

test('settings roundtrip', async () => {
  await putSettings({ showWatermark: false, defaultSeason: 'autumn' })
  expect(await getSettings()).toEqual({
    showWatermark: false,
    defaultSeason: 'autumn',
  })
})
