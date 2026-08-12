export type Category = 'top' | 'bottom' | 'shoes' | 'outer'
export type Season = 'spring' | 'summer' | 'autumn' | 'winter'
export type ColorTag =
  | 'black' | 'white' | 'beige' | 'pink' | 'blue' | 'green' | 'other'

/** 衣服的正面 / 背面视角 */
export type GarmentSide = 'front' | 'back'

/** 归一化坐标，0~1 相对图片宽高 */
export interface NormPoint {
  x: number
  y: number
}

export interface NormBox {
  x: number
  y: number
  width: number
  height: number
}

/**
 * 单品图上的贴合参考线：`box` 是抠图后的可见范围，
 * `widthLine*` 是用来对齐人体的那条横线（上装取肩线，下装取腰线）。
 * 全部归一化于该张单品图。
 */
export interface GarmentAnchors {
  box: NormBox
  widthLineY: number
  widthLeftX: number
  widthRightX: number
}

export interface GarmentView {
  /** 原图（压缩后） */
  imageBlob: Blob
  /** 去背景后的透明 PNG，抠图失败时为空 */
  cutoutBlob?: Blob
  anchors?: GarmentAnchors
}

/** 用户对自动摆放的微调，偏移以肩宽为单位 */
export interface FitTransform {
  scale: number
  offsetX: number
  offsetY: number
}

export interface ClosetItem {
  id: string
  createdAt: number
  imageBlob: Blob
  category: Category
  seasons: Season[]
  colors: ColorTag[]
  note?: string
  /** 去背景后的透明 PNG（正面） */
  cutoutBlob?: Blob
  anchors?: GarmentAnchors
  /** 背面图，供背面试穿视角使用 */
  back?: GarmentView
  /** 试穿摆放的手调参数，一件衣服调一次即可复用 */
  fit?: FitTransform
}

/** 自拍上标定的身体锚点，归一化于自拍图 */
export interface BodyAnchors {
  shoulderL: NormPoint
  shoulderR: NormPoint
  hip: NormPoint
  ankleY: number
}

export interface Avatar {
  id: string
  createdAt: number
  label?: string
  imageBlob: Blob
  anchors: BodyAnchors
}

/** 收藏的一套搭配；`wornDates` 为 YYYY-MM-DD */
export interface Outfit {
  id: string
  createdAt: number
  itemIds: Partial<Record<Category, string>>
  caption?: string
  wornDates: string[]
}

export type CloudTryOnProvider = 'gemini'

export interface CloudTryOnConfig {
  provider: CloudTryOnProvider
  apiKey: string
  model?: string
}

export interface AppSettings {
  defaultSeason?: Season
  showWatermark: boolean
  defaultAvatarId?: string
  /** 未配置或 apiKey 为空时，云端试穿入口不出现 */
  cloudTryOn?: CloudTryOnConfig
}

export const CATEGORIES: Category[] = ['top', 'bottom', 'shoes', 'outer']
export const SEASONS: Season[] = ['spring', 'summer', 'autumn', 'winter']
export const COLORS: ColorTag[] = [
  'black', 'white', 'beige', 'pink', 'blue', 'green', 'other',
]
