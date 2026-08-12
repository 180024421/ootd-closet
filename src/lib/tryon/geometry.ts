import type {
  BodyAnchors,
  Category,
  FitTransform,
  GarmentAnchors,
} from '../../types'

export const DEFAULT_FIT: FitTransform = { scale: 1, offsetX: 0, offsetY: 0 }

/** 从下往上叠：先裤子，再上衣，再鞋，外套盖最上层 */
export const TRYON_LAYER_ORDER: Category[] = ['bottom', 'top', 'shoes', 'outer']

/**
 * 参考线宽度要放大到肩宽的多少倍。
 * 平铺上装的肩线附近含袖子，所以远大于 1；裤腰约等于髋宽。
 */
const SPAN_FACTOR: Record<Category, number> = {
  top: 1.9,
  outer: 2.1,
  bottom: 1.0,
  shoes: 0.55,
}

/** 上装往上压一点，避免领口悬在肩膀上方 */
const SHOULDER_LIFT = 0.06

export interface GarmentPlacement {
  /** 绘制区域左上角与尺寸，单位像素 */
  x: number
  y: number
  width: number
  height: number
  /** 旋转弧度，绕 pivot 旋转 */
  rotation: number
  pivotX: number
  pivotY: number
}

export interface PlaceGarmentInput {
  body: BodyAnchors
  anchors: GarmentAnchors
  category: Category
  /** 画布尺寸 = 自拍尺寸 */
  canvasWidth: number
  canvasHeight: number
  /** 单品图原始像素尺寸 */
  garmentWidth: number
  garmentHeight: number
  fit?: FitTransform
}

export function shoulderSpanPx(
  body: BodyAnchors,
  canvasWidth: number,
  canvasHeight: number,
): number {
  const dx = (body.shoulderR.x - body.shoulderL.x) * canvasWidth
  const dy = (body.shoulderR.y - body.shoulderL.y) * canvasHeight
  return Math.hypot(dx, dy)
}

export function shoulderTilt(
  body: BodyAnchors,
  canvasWidth: number,
  canvasHeight: number,
): number {
  const dx = (body.shoulderR.x - body.shoulderL.x) * canvasWidth
  const dy = (body.shoulderR.y - body.shoulderL.y) * canvasHeight
  return Math.atan2(dy, dx)
}

/**
 * 把单品图按身体锚点摆到自拍上：
 * 上装/外套的肩线对齐两肩中点，下装的腰线对齐髋点，鞋底对齐脚踝线。
 */
export function placeGarment(input: PlaceGarmentInput): GarmentPlacement {
  const {
    body, anchors, category,
    canvasWidth, canvasHeight,
    garmentWidth, garmentHeight,
    fit = DEFAULT_FIT,
  } = input

  const span = shoulderSpanPx(body, canvasWidth, canvasHeight)
  const isShoes = category === 'shoes'

  const measuredSpan = Math.max(
    1,
    (anchors.widthRightX - anchors.widthLeftX) * garmentWidth,
  )
  const baseScale = (span * SPAN_FACTOR[category]) / measuredSpan
  const scale = baseScale * (fit.scale || 1)

  // 单品图上的对齐点
  const anchorX = isShoes
    ? (anchors.box.x + anchors.box.width / 2) * garmentWidth
    : ((anchors.widthLeftX + anchors.widthRightX) / 2) * garmentWidth
  const anchorY = isShoes
    ? (anchors.box.y + anchors.box.height) * garmentHeight
    : (anchors.box.y + anchors.widthLineY * anchors.box.height) * garmentHeight

  // 身体上的目标点
  let targetX: number
  let targetY: number
  if (isShoes) {
    targetX = body.hip.x * canvasWidth
    targetY = body.ankleY * canvasHeight
  } else if (category === 'bottom') {
    targetX = body.hip.x * canvasWidth
    targetY = body.hip.y * canvasHeight
  } else {
    targetX = ((body.shoulderL.x + body.shoulderR.x) / 2) * canvasWidth
    targetY = ((body.shoulderL.y + body.shoulderR.y) / 2) * canvasHeight
      - span * SHOULDER_LIFT
  }

  targetX += fit.offsetX * span
  targetY += fit.offsetY * span

  return {
    x: targetX - anchorX * scale,
    y: targetY - anchorY * scale,
    width: garmentWidth * scale,
    height: garmentHeight * scale,
    rotation: isShoes ? 0 : shoulderTilt(body, canvasWidth, canvasHeight),
    pivotX: targetX,
    pivotY: targetY,
  }
}

/** 整张图都是主体时的兜底锚点，用于抠图失败的单品 */
export function fullFrameAnchors(): GarmentAnchors {
  return {
    box: { x: 0, y: 0, width: 1, height: 1 },
    widthLineY: 0.12,
    widthLeftX: 0,
    widthRightX: 1,
  }
}

export function isBodyAnchorsComplete(a: Partial<BodyAnchors> | null): a is BodyAnchors {
  return Boolean(
    a && a.shoulderL && a.shoulderR && a.hip && typeof a.ankleY === 'number',
  )
}
