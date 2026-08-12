import { expect, test } from 'vitest'
import {
  buildAlphaMask,
  detectGarmentAnchors,
  featherAlpha,
  isCutoutUsable,
  maskBBox,
  maskCoverage,
  rowSpan,
  sampleBorderColor,
  type RgbaImage,
} from './cutout'

const W = 20
const H = 20

/** 白底 + 红色矩形（x 5~14, y 4~15），矩形内部挖一块白色 */
function makeFlatLay(): RgbaImage {
  const data = new Uint8ClampedArray(W * H * 4)
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const i = (y * W + x) * 4
      const inRect = x >= 5 && x <= 14 && y >= 4 && y <= 15
      const inHole = x >= 9 && x <= 10 && y >= 8 && y <= 9
      const red = inRect && !inHole
      data[i] = red ? 200 : 255
      data[i + 1] = red ? 30 : 255
      data[i + 2] = red ? 40 : 255
      data[i + 3] = 255
    }
  }
  return { data, width: W, height: H }
}

function alphaAt(alpha: Uint8ClampedArray, x: number, y: number): number {
  return alpha[y * W + x]
}

test('samples the dominant border color', () => {
  expect(sampleBorderColor(makeFlatLay())).toEqual([255, 255, 255])
})

test('clears connected background and keeps the garment', () => {
  const alpha = buildAlphaMask(makeFlatLay())
  expect(alphaAt(alpha, 0, 0)).toBe(0)
  expect(alphaAt(alpha, 19, 19)).toBe(0)
  expect(alphaAt(alpha, 7, 6)).toBe(255)
})

test('keeps background-colored holes inside the garment', () => {
  const alpha = buildAlphaMask(makeFlatLay())
  expect(alphaAt(alpha, 9, 8)).toBe(255)
})

test('bbox is normalized to image size', () => {
  const alpha = buildAlphaMask(makeFlatLay())
  expect(maskBBox(alpha, W, H)).toEqual({
    x: 0.25,
    y: 0.2,
    width: 0.5,
    height: 0.6,
  })
})

test('bbox is null for a fully transparent mask', () => {
  expect(maskBBox(new Uint8ClampedArray(W * H), W, H)).toBeNull()
})

test('row span reports opaque bounds', () => {
  const alpha = buildAlphaMask(makeFlatLay())
  expect(rowSpan(alpha, W, 6)).toEqual({ left: 5, right: 14 })
  expect(rowSpan(alpha, W, 0)).toBeNull()
})

test('detects a width line inside the garment box', () => {
  const alpha = buildAlphaMask(makeFlatLay())
  const anchors = detectGarmentAnchors(alpha, W, H, 'top')
  expect(anchors).not.toBeNull()
  expect(anchors!.widthLeftX).toBeCloseTo(0.25)
  expect(anchors!.widthRightX).toBeCloseTo(0.75)
  expect(anchors!.widthLineY).toBeGreaterThanOrEqual(0)
  expect(anchors!.widthLineY).toBeLessThan(0.3)
})

test('coverage reflects the opaque share', () => {
  const alpha = buildAlphaMask(makeFlatLay())
  expect(maskCoverage(alpha)).toBeCloseTo((10 * 12) / (W * H), 5)
})

test('rejects masks that kept everything or nothing', () => {
  expect(isCutoutUsable(0.3)).toBe(true)
  expect(isCutoutUsable(0.99)).toBe(false)
  expect(isCutoutUsable(0.01)).toBe(false)
})

test('feathering softens the edge without touching the core', () => {
  const alpha = buildAlphaMask(makeFlatLay())
  const soft = featherAlpha(alpha, W, H, 1)
  expect(alphaAt(soft, 9, 12)).toBe(255)
  expect(alphaAt(soft, 5, 4)).toBeGreaterThan(0)
  expect(alphaAt(soft, 5, 4)).toBeLessThan(255)
})
