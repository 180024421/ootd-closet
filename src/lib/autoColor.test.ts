import { expect, test } from 'vitest'
import { classifyColor, dominantColorTags, rgbToHsv } from './autoColor'
import type { RgbaImage } from './cutout'

test('hsv keeps hue for a pure blue', () => {
  const hsv = rgbToHsv(0, 0, 255)
  expect(hsv.h).toBeCloseTo(240)
  expect(hsv.s).toBeCloseTo(1)
  expect(hsv.v).toBe(255)
})

test('classifies palette colors', () => {
  expect(classifyColor(20, 20, 22)).toBe('black')
  expect(classifyColor(250, 250, 250)).toBe('white')
  expect(classifyColor(232, 214, 180)).toBe('beige')
  expect(classifyColor(240, 150, 180)).toBe('pink')
  expect(classifyColor(60, 110, 200)).toBe('blue')
  expect(classifyColor(70, 160, 90)).toBe('green')
})

test('sends off-palette colors to other', () => {
  expect(classifyColor(140, 90, 200)).toBe('other')
  expect(classifyColor(130, 128, 129)).toBe('other')
})

/** 上半蓝、下半黑，其余透明 */
function makeTwoToneImage(): RgbaImage {
  const size = 10
  const data = new Uint8ClampedArray(size * size * 4)
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const i = (y * size + x) * 4
      const blue = y < 5
      data[i] = blue ? 60 : 15
      data[i + 1] = blue ? 110 : 15
      data[i + 2] = blue ? 200 : 18
      data[i + 3] = 255
    }
  }
  return { data, width: size, height: size }
}

test('returns both dominant tags for a two-tone garment', () => {
  expect(dominantColorTags(makeTwoToneImage()).sort()).toEqual(['black', 'blue'])
})

test('caps the number of tags', () => {
  expect(dominantColorTags(makeTwoToneImage(), { max: 1 })).toHaveLength(1)
})

test('drops minor colors below the share threshold', () => {
  const img = makeTwoToneImage()
  // 只留一行黑色，其余改成蓝色
  for (let y = 6; y < 10; y += 1) {
    for (let x = 0; x < 10; x += 1) {
      const i = (y * 10 + x) * 4
      img.data[i] = 60
      img.data[i + 1] = 110
      img.data[i + 2] = 200
    }
  }
  expect(dominantColorTags(img, { minShare: 0.2 })).toEqual(['blue'])
})

test('ignores transparent pixels', () => {
  const img = makeTwoToneImage()
  for (let i = 3; i < img.data.length; i += 4) img.data[i] = 0
  expect(dominantColorTags(img)).toEqual([])
})
