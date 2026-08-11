import { categoryLabel, seasonLabel, colorLabel } from './labels'

test('category labels', () => {
  expect(categoryLabel('top')).toBe('上装')
  expect(categoryLabel('bottom')).toBe('下装')
  expect(categoryLabel('shoes')).toBe('鞋')
  expect(categoryLabel('outer')).toBe('外套')
})

test('season and color labels', () => {
  expect(seasonLabel('spring')).toBe('春')
  expect(colorLabel('beige')).toBe('米')
})
