import { expect, test } from 'vitest'
import type { BodyAnchors, GarmentAnchors } from '../../types'
import {
  fullFrameAnchors,
  isBodyAnchorsComplete,
  placeGarment,
  shoulderSpanPx,
  shoulderTilt,
  TRYON_LAYER_ORDER,
} from './geometry'

const CANVAS = { canvasWidth: 1000, canvasHeight: 1000 }
const GARMENT = { garmentWidth: 100, garmentHeight: 200 }

const body: BodyAnchors = {
  shoulderL: { x: 0.3, y: 0.2 },
  shoulderR: { x: 0.7, y: 0.2 },
  hip: { x: 0.5, y: 0.55 },
  ankleY: 0.95,
}

/** 整张单品图都是衣服，参考线横跨全宽 */
const anchors: GarmentAnchors = {
  box: { x: 0, y: 0, width: 1, height: 1 },
  widthLineY: 0,
  widthLeftX: 0,
  widthRightX: 1,
}

test('shoulder span uses both axes', () => {
  expect(shoulderSpanPx(body, 1000, 1000)).toBeCloseTo(400)
})

test('level shoulders mean no rotation', () => {
  expect(shoulderTilt(body, 1000, 1000)).toBeCloseTo(0)
})

test('tilted shoulders rotate the garment', () => {
  const tilted: BodyAnchors = { ...body, shoulderR: { x: 0.7, y: 0.24 } }
  const placement = placeGarment({
    body: tilted, anchors, category: 'top', ...CANVAS, ...GARMENT,
  })
  expect(placement.rotation).toBeCloseTo(Math.atan2(40, 400), 5)
})

test('top is scaled to shoulder width and hung on the shoulder line', () => {
  const p = placeGarment({ body, anchors, category: 'top', ...CANVAS, ...GARMENT })
  // 参考线宽 100px → 目标 400*1.9 = 760px
  expect(p.width).toBeCloseTo(760)
  expect(p.height).toBeCloseTo(1520)
  expect(p.x).toBeCloseTo(500 - 380)
  // 肩线 y=200，再往上抬 0.06 个肩宽
  expect(p.y).toBeCloseTo(200 - 400 * 0.06)
  expect(p.pivotX).toBeCloseTo(500)
})

test('bottom aligns its waist line to the hip point', () => {
  const p = placeGarment({ body, anchors, category: 'bottom', ...CANVAS, ...GARMENT })
  expect(p.width).toBeCloseTo(400)
  expect(p.y).toBeCloseTo(550)
  expect(p.x).toBeCloseTo(500 - 200)
})

test('shoes sit on the ankle line without rotation', () => {
  const p = placeGarment({ body, anchors, category: 'shoes', ...CANVAS, ...GARMENT })
  expect(p.rotation).toBe(0)
  expect(p.y + p.height).toBeCloseTo(950)
})

test('fit scale and offsets adjust the auto placement', () => {
  const base = placeGarment({ body, anchors, category: 'top', ...CANVAS, ...GARMENT })
  const tuned = placeGarment({
    body, anchors, category: 'top', ...CANVAS, ...GARMENT,
    fit: { scale: 0.5, offsetX: 0.1, offsetY: -0.1 },
  })
  expect(tuned.width).toBeCloseTo(base.width / 2)
  expect(tuned.pivotX).toBeCloseTo(base.pivotX + 40)
  expect(tuned.pivotY).toBeCloseTo(base.pivotY - 40)
})

test('outer is the last layer so it covers the top', () => {
  expect(TRYON_LAYER_ORDER.indexOf('outer')).toBeGreaterThan(
    TRYON_LAYER_ORDER.indexOf('top'),
  )
  expect(TRYON_LAYER_ORDER.indexOf('top')).toBeGreaterThan(
    TRYON_LAYER_ORDER.indexOf('bottom'),
  )
})

test('full frame fallback keeps the garment usable without a cutout', () => {
  const p = placeGarment({
    body, anchors: fullFrameAnchors(), category: 'top', ...CANVAS, ...GARMENT,
  })
  expect(p.width).toBeCloseTo(760)
})

test('incomplete calibration is rejected', () => {
  expect(isBodyAnchorsComplete(null)).toBe(false)
  expect(isBodyAnchorsComplete({ shoulderL: { x: 0, y: 0 } })).toBe(false)
  expect(isBodyAnchorsComplete(body)).toBe(true)
})
