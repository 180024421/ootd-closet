import type { Category, ClosetItem, ColorTag, Season } from '../types'

export interface OutfitFilters {
  seasons: Season[]
  colors: ColorTag[]
}

export interface OutfitPick {
  slots: Partial<Record<Category, ClosetItem>>
  missing: Category[]
  empty: boolean
}

const OUTFIT_CATEGORIES: Category[] = ['top', 'bottom', 'shoes', 'outer']
const CORE_CATEGORIES: Category[] = ['top', 'bottom', 'shoes']

export function filterItems(items: ClosetItem[], filters: OutfitFilters): ClosetItem[] {
  return items.filter(item => {
    const seasonOk =
      filters.seasons.length === 0 ||
      item.seasons.some(s => filters.seasons.includes(s))
    const colorOk =
      filters.colors.length === 0 ||
      item.colors.some(c => filters.colors.includes(c))
    return seasonOk && colorOk
  })
}

export function canPickOutfit(items: ClosetItem[], filters: OutfitFilters): boolean {
  const filtered = filterItems(items, filters)
  return filtered.some(
    i => i.category === 'top' || i.category === 'bottom' || i.category === 'shoes',
  )
}

export function pickOutfit(
  items: ClosetItem[],
  filters: OutfitFilters,
  random: () => number = Math.random,
): OutfitPick {
  const filtered = filterItems(items, filters)
  const slots: Partial<Record<Category, ClosetItem>> = {}
  const missing: Category[] = []

  for (const category of OUTFIT_CATEGORIES) {
    const pool = filtered.filter(i => i.category === category)
    if (pool.length > 0) {
      slots[category] = pool[Math.floor(random() * pool.length)]
    } else {
      missing.push(category)
    }
  }

  const empty = CORE_CATEGORIES.every(c => !slots[c])
  return { slots, missing, empty }
}
