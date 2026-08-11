export type Category = 'top' | 'bottom' | 'shoes' | 'outer'
export type Season = 'spring' | 'summer' | 'autumn' | 'winter'
export type ColorTag =
  | 'black' | 'white' | 'beige' | 'pink' | 'blue' | 'green' | 'other'

export interface ClosetItem {
  id: string
  createdAt: number
  imageBlob: Blob
  category: Category
  seasons: Season[]
  colors: ColorTag[]
  note?: string
}

export interface AppSettings {
  defaultSeason?: Season
  showWatermark: boolean
}

export const CATEGORIES: Category[] = ['top', 'bottom', 'shoes', 'outer']
export const SEASONS: Season[] = ['spring', 'summer', 'autumn', 'winter']
export const COLORS: ColorTag[] = [
  'black', 'white', 'beige', 'pink', 'blue', 'green', 'other',
]
