import { computeTargetSize } from '../imageCompress'
import type {
  Avatar,
  Category,
  ClosetItem,
  FitTransform,
  GarmentAnchors,
  GarmentSide,
} from '../../types'
import { fullFrameAnchors, placeGarment, TRYON_LAYER_ORDER } from './geometry'

export interface TryOnLayer {
  category: Category
  /** 优先用抠图后的透明 PNG */
  blob: Blob
  anchors?: GarmentAnchors
  fit?: FitTransform
}

export interface ComposeOptions {
  /** 输出最长边 */
  maxEdge?: number
}

/**
 * 按视角挑出该单品要用的图：背面视角缺背面图时退回正面。
 */
export function selectGarmentView(
  item: ClosetItem,
  side: GarmentSide,
): { blob: Blob; anchors?: GarmentAnchors; hasSide: boolean } {
  if (side === 'back' && item.back) {
    return {
      blob: item.back.cutoutBlob ?? item.back.imageBlob,
      anchors: item.back.anchors,
      hasSide: true,
    }
  }
  return {
    blob: item.cutoutBlob ?? item.imageBlob,
    anchors: item.anchors,
    hasSide: side === 'front',
  }
}

export function toTryOnLayer(item: ClosetItem, side: GarmentSide): TryOnLayer {
  const view = selectGarmentView(item, side)
  return {
    category: item.category,
    blob: view.blob,
    anchors: view.anchors,
    fit: item.fit,
  }
}

/**
 * 把各层单品按身体锚点画到自拍上，输出一张合成图。
 * 全程在本机 canvas 完成，不联网。
 */
export async function composeTryOn(
  avatar: Avatar,
  layers: TryOnLayer[],
  opts: ComposeOptions = {},
): Promise<Blob> {
  const maxEdge = opts.maxEdge ?? 1200
  const base = await createImageBitmap(avatar.imageBlob)
  const { width, height } = computeTargetSize(base.width, base.height, maxEdge)

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    base.close()
    throw new Error('当前环境不支持试穿合成')
  }
  ctx.drawImage(base, 0, 0, width, height)
  base.close()

  const byCategory = new Map<Category, TryOnLayer>()
  for (const layer of layers) byCategory.set(layer.category, layer)

  for (const category of TRYON_LAYER_ORDER) {
    const layer = byCategory.get(category)
    if (!layer) continue
    let bitmap: ImageBitmap
    try {
      bitmap = await createImageBitmap(layer.blob)
    } catch {
      continue
    }
    const placement = placeGarment({
      body: avatar.anchors,
      anchors: layer.anchors ?? fullFrameAnchors(),
      category,
      canvasWidth: width,
      canvasHeight: height,
      garmentWidth: bitmap.width,
      garmentHeight: bitmap.height,
      fit: layer.fit,
    })

    ctx.save()
    if (placement.rotation !== 0) {
      ctx.translate(placement.pivotX, placement.pivotY)
      ctx.rotate(placement.rotation)
      ctx.translate(-placement.pivotX, -placement.pivotY)
    }
    ctx.drawImage(
      bitmap,
      placement.x,
      placement.y,
      placement.width,
      placement.height,
    )
    ctx.restore()
    bitmap.close()
  }

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob)
        else reject(new Error('试穿图导出失败'))
      },
      'image/jpeg',
      0.9,
    )
  })
}
