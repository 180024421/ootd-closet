import { expect, test } from 'vitest'
import type { ClosetItem } from '../../types'
import { selectGarmentView, toTryOnLayer } from './compose'

function makeItem(overrides: Partial<ClosetItem> = {}): ClosetItem {
  return {
    id: 'i1',
    createdAt: 1,
    imageBlob: new Blob(['front'], { type: 'image/jpeg' }),
    category: 'top',
    seasons: ['summer'],
    colors: ['white'],
    ...overrides,
  }
}

test('prefers the cutout over the raw photo', () => {
  const cutoutBlob = new Blob(['cut'], { type: 'image/png' })
  const item = makeItem({ cutoutBlob })
  expect(selectGarmentView(item, 'front').blob).toBe(cutoutBlob)
})

test('uses the back image for the back view', () => {
  const backCutout = new Blob(['back-cut'], { type: 'image/png' })
  const item = makeItem({
    back: {
      imageBlob: new Blob(['back'], { type: 'image/jpeg' }),
      cutoutBlob: backCutout,
    },
  })
  const view = selectGarmentView(item, 'back')
  expect(view.blob).toBe(backCutout)
  expect(view.hasSide).toBe(true)
})

test('falls back to the front image when no back image exists', () => {
  const item = makeItem()
  const view = selectGarmentView(item, 'back')
  expect(view.blob).toBe(item.imageBlob)
  expect(view.hasSide).toBe(false)
})

test('layer carries the item category and its tuned fit', () => {
  const fit = { scale: 1.2, offsetX: 0, offsetY: 0.05 }
  const layer = toTryOnLayer(makeItem({ category: 'bottom', fit }), 'front')
  expect(layer.category).toBe('bottom')
  expect(layer.fit).toEqual(fit)
})
