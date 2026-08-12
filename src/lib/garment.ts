import { detectColorTags } from './autoColor'
import { cutoutGarment, detectGarmentAnchors } from './cutout'
import { compressImage } from './imageCompress'
import type { Category, ColorTag, GarmentAnchors } from '../types'

export interface PreparedGarment {
  /** 压缩后的原图 */
  imageBlob: Blob
  /** 去背景后的透明 PNG，背景太复杂时为空 */
  cutoutBlob?: Blob
  /** 自动识别的颜色标签，用户可改 */
  suggestedColors: ColorTag[]
  /** 抠图没做成时的原因 */
  warning?: string
}

/**
 * 单品入库前的统一处理：压缩 → 去背景 → 读主色。
 * 全部在本机完成；抠图失败不阻断，只是少了透明图和试穿贴合度。
 */
export async function prepareGarment(file: File): Promise<PreparedGarment> {
  const imageBlob = await compressImage(file)
  const { cutout, warning } = await cutoutGarment(imageBlob, 'top')
  const suggestedColors = await detectColorTags(cutout ?? imageBlob, Boolean(cutout))
  return { imageBlob, cutoutBlob: cutout, suggestedColors, warning }
}

/**
 * 从透明 PNG 的 alpha 通道量参考线。
 * 品类是保存时才定的，所以锚点在这一步按品类重算，不用重跑抠图。
 */
export async function anchorsFromCutout(
  cutoutBlob: Blob,
  category: Category,
): Promise<GarmentAnchors | undefined> {
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(cutoutBlob)
  } catch {
    return undefined
  }
  const canvas = document.createElement('canvas')
  canvas.width = bitmap.width
  canvas.height = bitmap.height
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    bitmap.close()
    return undefined
  }
  ctx.drawImage(bitmap, 0, 0)
  bitmap.close()

  const frame = ctx.getImageData(0, 0, canvas.width, canvas.height)
  const alpha = new Uint8ClampedArray(canvas.width * canvas.height)
  for (let i = 0; i < alpha.length; i += 1) {
    alpha[i] = frame.data[i * 4 + 3]
  }
  return (
    detectGarmentAnchors(alpha, canvas.width, canvas.height, category) ?? undefined
  )
}
