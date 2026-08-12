import type { ColorTag } from '../types'
import type { RgbaImage } from './cutout'

export interface Hsv {
  /** 0~360 */
  h: number
  /** 0~1 */
  s: number
  /** 0~255 */
  v: number
}

export function rgbToHsv(r: number, g: number, b: number): Hsv {
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const d = max - min
  let h = 0
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6
    else if (max === g) h = (b - r) / d + 2
    else h = (r - g) / d + 4
    h *= 60
    if (h < 0) h += 360
  }
  return { h, s: max === 0 ? 0 : d / max, v: max }
}

/**
 * 把一个像素归到衣橱现有的颜色标签上。
 * 调色板里没有紫、棕、橙，这些落到「其他」。
 */
export function classifyColor(r: number, g: number, b: number): ColorTag {
  const { h, s, v } = rgbToHsv(r, g, b)
  if (v < 60) return 'black'
  if (s < 0.12) return v >= 200 ? 'white' : 'other'
  if (h >= 20 && h < 55 && s < 0.45 && v > 165) return 'beige'
  if (h >= 300 || h < 20) return 'pink'
  if (h >= 55 && h < 90) return s < 0.5 ? 'beige' : 'green'
  if (h >= 90 && h < 175) return 'green'
  if (h >= 175 && h < 265) return 'blue'
  return 'other'
}

export interface DominantColorOptions {
  /** 一个标签至少要占多少比例才算主色 */
  minShare?: number
  /** 最多返回几个标签 */
  max?: number
}

/**
 * 统计不透明像素的颜色标签分布，返回占比达标的主色。
 * 半透明像素（羽化边缘）会被跳过，避免把背景色算进来。
 */
export function dominantColorTags(
  img: RgbaImage,
  opts: DominantColorOptions = {},
): ColorTag[] {
  const minShare = opts.minShare ?? 0.18
  const max = opts.max ?? 2
  const counts = new Map<ColorTag, number>()
  let total = 0

  for (let i = 0; i < img.data.length; i += 4) {
    if (img.data[i + 3] < 200) continue
    const tag = classifyColor(img.data[i], img.data[i + 1], img.data[i + 2])
    counts.set(tag, (counts.get(tag) ?? 0) + 1)
    total += 1
  }
  if (total === 0) return []

  const ranked = [...counts.entries()].sort((a, b) => b[1] - a[1])
  const picked = ranked
    .filter(([, n], index) => index === 0 || n / total >= minShare)
    .slice(0, max)
    .map(([tag]) => tag)
  return picked
}

/**
 * 从单品图读主色标签。抠图后的透明 PNG 效果最好；
 * 没有抠图时只取画面中部，减少背景干扰。
 */
export async function detectColorTags(blob: Blob, hasAlpha: boolean): Promise<ColorTag[]> {
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(blob)
  } catch {
    return []
  }

  const sample = 64
  const canvas = document.createElement('canvas')
  canvas.width = sample
  canvas.height = sample
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    bitmap.close()
    return []
  }

  const cropRatio = hasAlpha ? 1 : 0.6
  const cw = bitmap.width * cropRatio
  const ch = bitmap.height * cropRatio
  ctx.drawImage(
    bitmap,
    (bitmap.width - cw) / 2,
    (bitmap.height - ch) / 2,
    cw,
    ch,
    0,
    0,
    sample,
    sample,
  )
  bitmap.close()

  const frame = ctx.getImageData(0, 0, sample, sample)
  return dominantColorTags({ data: frame.data, width: sample, height: sample })
}
