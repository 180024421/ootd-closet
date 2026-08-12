import type { Category, GarmentAnchors } from '../types'

export interface RgbaImage {
  data: Uint8ClampedArray
  width: number
  height: number
}

export interface CutoutOptions {
  /** 背景色容差，RGB 欧氏距离 */
  tolerance?: number
  /** 边缘羽化半径（像素） */
  feather?: number
}

const DEFAULT_TOLERANCE = 42
const DEFAULT_FEATHER = 1
const ALPHA_ON = 8

/** 单品图上取参考线的位置，占抠图 bbox 高度的比例 */
const WIDTH_LINE_RATIO: Record<Category, number> = {
  top: 0.12,
  outer: 0.12,
  bottom: 0.04,
  shoes: 0.5,
}

/**
 * 取四边一圈像素里出现最多的颜色作为背景色。
 * 用量化到 16 级的桶统计，避免渐变底色被平均成中间值。
 */
export function sampleBorderColor(img: RgbaImage): [number, number, number] {
  const { data, width, height } = img
  const buckets = new Map<number, { n: number; r: number; g: number; b: number }>()

  const visit = (x: number, y: number) => {
    const i = (y * width + x) * 4
    const r = data[i]
    const g = data[i + 1]
    const b = data[i + 2]
    const key = (r >> 4) * 256 + (g >> 4) * 16 + (b >> 4)
    const hit = buckets.get(key)
    if (hit) {
      hit.n += 1
      hit.r += r
      hit.g += g
      hit.b += b
    } else {
      buckets.set(key, { n: 1, r, g, b })
    }
  }

  for (let x = 0; x < width; x += 1) {
    visit(x, 0)
    visit(x, height - 1)
  }
  for (let y = 0; y < height; y += 1) {
    visit(0, y)
    visit(width - 1, y)
  }

  let best = { n: 0, r: 0, g: 0, b: 0 }
  for (const bucket of buckets.values()) {
    if (bucket.n > best.n) best = bucket
  }
  if (best.n === 0) return [255, 255, 255]
  return [
    Math.round(best.r / best.n),
    Math.round(best.g / best.n),
    Math.round(best.b / best.n),
  ]
}

export function colorDistance(
  r1: number, g1: number, b1: number,
  r2: number, g2: number, b2: number,
): number {
  const dr = r1 - r2
  const dg = g1 - g2
  const db = b1 - b2
  return Math.sqrt(dr * dr + dg * dg + db * db)
}

/**
 * 从四条边向内漫水，把连通的背景像素透明掉。
 * 只清连通区域，衣服内部与背景同色的部分不会被误挖。
 */
export function buildAlphaMask(img: RgbaImage, opts: CutoutOptions = {}): Uint8ClampedArray {
  const { data, width, height } = img
  const tolerance = opts.tolerance ?? DEFAULT_TOLERANCE
  const [br, bg, bb] = sampleBorderColor(img)
  const total = width * height
  const alpha = new Uint8ClampedArray(total).fill(255)
  const queue = new Int32Array(total)
  let head = 0
  let tail = 0

  const push = (idx: number) => {
    if (alpha[idx] === 0) return
    const i = idx * 4
    if (colorDistance(data[i], data[i + 1], data[i + 2], br, bg, bb) > tolerance) return
    alpha[idx] = 0
    queue[tail] = idx
    tail += 1
  }

  for (let x = 0; x < width; x += 1) {
    push(x)
    push((height - 1) * width + x)
  }
  for (let y = 0; y < height; y += 1) {
    push(y * width)
    push(y * width + width - 1)
  }

  while (head < tail) {
    const idx = queue[head]
    head += 1
    const x = idx % width
    const y = (idx - x) / width
    if (x > 0) push(idx - 1)
    if (x < width - 1) push(idx + 1)
    if (y > 0) push(idx - width)
    if (y < height - 1) push(idx + width)
  }

  return alpha
}

/** 盒式模糊软化锯齿边 */
export function featherAlpha(
  alpha: Uint8ClampedArray,
  width: number,
  height: number,
  radius = DEFAULT_FEATHER,
): Uint8ClampedArray {
  if (radius <= 0) return alpha
  const out = new Uint8ClampedArray(alpha.length)
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      let sum = 0
      let n = 0
      for (let dy = -radius; dy <= radius; dy += 1) {
        const yy = y + dy
        if (yy < 0 || yy >= height) continue
        for (let dx = -radius; dx <= radius; dx += 1) {
          const xx = x + dx
          if (xx < 0 || xx >= width) continue
          sum += alpha[yy * width + xx]
          n += 1
        }
      }
      out[y * width + x] = Math.round(sum / n)
    }
  }
  return out
}

/** 不透明像素占比，用来判断这张图能不能靠边缘漫水抠干净 */
export function maskCoverage(alpha: Uint8ClampedArray): number {
  let on = 0
  for (let i = 0; i < alpha.length; i += 1) {
    if (alpha[i] > ALPHA_ON) on += 1
  }
  return on / alpha.length
}

/**
 * 背景几乎没抠掉（复杂背景）或几乎全抠掉（误伤主体）时判为不可用。
 */
export function isCutoutUsable(coverage: number): boolean {
  return coverage > 0.04 && coverage < 0.94
}

/** 某一行不透明像素的左右边界，返回 null 表示该行全透明 */
export function rowSpan(
  alpha: Uint8ClampedArray,
  width: number,
  y: number,
): { left: number; right: number } | null {
  let left = -1
  let right = -1
  const base = y * width
  for (let x = 0; x < width; x += 1) {
    if (alpha[base + x] > ALPHA_ON) {
      if (left < 0) left = x
      right = x
    }
  }
  return left < 0 ? null : { left, right }
}

/** 不透明区域的外接框，归一化于图片宽高 */
export function maskBBox(
  alpha: Uint8ClampedArray,
  width: number,
  height: number,
): { x: number; y: number; width: number; height: number } | null {
  let minX = width
  let minY = height
  let maxX = -1
  let maxY = -1
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (alpha[y * width + x] > ALPHA_ON) {
        if (x < minX) minX = x
        if (x > maxX) maxX = x
        if (y < minY) minY = y
        if (y > maxY) maxY = y
      }
    }
  }
  if (maxX < 0) return null
  return {
    x: minX / width,
    y: minY / height,
    width: (maxX - minX + 1) / width,
    height: (maxY - minY + 1) / height,
  }
}

/**
 * 推断贴合参考线：按品类在 bbox 内取一条横线，量出它的左右边界。
 * 上装/外套取靠上的肩线附近，下装取腰线，鞋取中部。
 */
export function detectGarmentAnchors(
  alpha: Uint8ClampedArray,
  width: number,
  height: number,
  category: Category,
): GarmentAnchors | null {
  const box = maskBBox(alpha, width, height)
  if (!box) return null

  const ratio = WIDTH_LINE_RATIO[category]
  const boxTopPx = Math.round(box.y * height)
  const boxHeightPx = Math.max(1, Math.round(box.height * height))
  const wanted = boxTopPx + Math.round(boxHeightPx * ratio)

  // 参考行可能落在镂空处（如领口），就近向下再向上找有像素的行
  let span = rowSpan(alpha, width, clampInt(wanted, 0, height - 1))
  let usedY = wanted
  for (let step = 1; !span && step < boxHeightPx; step += 1) {
    const down = clampInt(wanted + step, 0, height - 1)
    span = rowSpan(alpha, width, down)
    usedY = down
    if (span) break
    const up = clampInt(wanted - step, 0, height - 1)
    span = rowSpan(alpha, width, up)
    usedY = up
  }
  if (!span) return null

  return {
    box,
    widthLineY: (usedY - boxTopPx) / boxHeightPx,
    widthLeftX: span.left / width,
    widthRightX: (span.right + 1) / width,
  }
}

function clampInt(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(v)))
}

export interface CutoutResult {
  /** 去背景后的透明 PNG；背景太复杂时为 undefined */
  cutout?: Blob
  anchors?: GarmentAnchors
  /** 抠图不可用的原因，用于界面提示 */
  warning?: string
}

/**
 * 浏览器侧抠图：解码 → 边缘漫水 → 羽化 → 输出透明 PNG。
 * 纯 canvas 实现，不下载模型、不联网；对纯色/浅色底的商品图效果最好。
 */
export async function cutoutGarment(
  blob: Blob,
  category: Category,
  opts: CutoutOptions = {},
): Promise<CutoutResult> {
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(blob)
  } catch {
    return { warning: '图片解码失败' }
  }

  const width = bitmap.width
  const height = bitmap.height
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    bitmap.close()
    return { warning: '当前环境不支持抠图' }
  }
  ctx.drawImage(bitmap, 0, 0)
  bitmap.close()

  const frame = ctx.getImageData(0, 0, width, height)
  const img: RgbaImage = { data: frame.data, width, height }
  const raw = buildAlphaMask(img, opts)
  const coverage = maskCoverage(raw)
  if (!isCutoutUsable(coverage)) {
    return { warning: '背景较复杂，已保留原图' }
  }

  const alpha = featherAlpha(raw, width, height, opts.feather ?? DEFAULT_FEATHER)
  for (let i = 0; i < alpha.length; i += 1) {
    frame.data[i * 4 + 3] = alpha[i]
  }
  ctx.putImageData(frame, 0, 0)

  const anchors = detectGarmentAnchors(alpha, width, height, category) ?? undefined
  const cutout = await canvasToPng(canvas)
  return cutout ? { cutout, anchors } : { anchors, warning: '抠图导出失败' }
}

function canvasToPng(canvas: HTMLCanvasElement): Promise<Blob | undefined> {
  return new Promise((resolve) => {
    canvas.toBlob((b) => resolve(b ?? undefined), 'image/png')
  })
}
