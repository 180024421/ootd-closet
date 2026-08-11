import type { Category, ColorTag, Season } from '../types'

export function categoryLabel(c: Category): string {
  const map = { top: '上装', bottom: '下装', shoes: '鞋', outer: '外套' }
  return map[c]
}

export function seasonLabel(s: Season): string {
  const map = { spring: '春', summer: '夏', autumn: '秋', winter: '冬' }
  return map[s]
}

export function colorLabel(c: ColorTag): string {
  const map = {
    black: '黑', white: '白', beige: '米', pink: '粉',
    blue: '蓝', green: '绿', other: '其他',
  }
  return map[c]
}
