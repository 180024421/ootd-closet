import { CATEGORIES, type Category, type ClosetItem, type Outfit } from '../types'

/** 日历用的日期键，YYYY-MM-DD（按本机时区） */
export function dateKey(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

/** 同样的几件衣服算同一套，避免收藏出一堆重复 */
export function outfitSignature(itemIds: Partial<Record<Category, string>>): string {
  return CATEGORIES.map((c) => `${c}:${itemIds[c] ?? ''}`).join('|')
}

export function findSameOutfit(
  outfits: Outfit[],
  itemIds: Partial<Record<Category, string>>,
): Outfit | undefined {
  const signature = outfitSignature(itemIds)
  return outfits.find((o) => outfitSignature(o.itemIds) === signature)
}

export function toggleWorn(outfit: Outfit, key: string): Outfit {
  const worn = outfit.wornDates.includes(key)
  return {
    ...outfit,
    wornDates: worn
      ? outfit.wornDates.filter((d) => d !== key)
      : [...outfit.wornDates, key].sort(),
  }
}

export function resolveOutfitItems(
  outfit: Outfit,
  items: ClosetItem[],
): Partial<Record<Category, ClosetItem>> {
  const byId = new Map(items.map((i) => [i.id, i]))
  const slots: Partial<Record<Category, ClosetItem>> = {}
  for (const category of CATEGORIES) {
    const id = outfit.itemIds[category]
    const item = id ? byId.get(id) : undefined
    if (item) slots[category] = item
  }
  return slots
}

/** 已被删除的单品会让收藏的搭配缺件，界面上要提示 */
export function countMissingItems(outfit: Outfit, items: ClosetItem[]): number {
  const ids = new Set(items.map((i) => i.id))
  return Object.values(outfit.itemIds).filter((id) => id && !ids.has(id)).length
}

/** 日期键 → 当天穿过的搭配 */
export function wornIndex(outfits: Outfit[]): Map<string, Outfit[]> {
  const index = new Map<string, Outfit[]>()
  for (const outfit of outfits) {
    for (const key of outfit.wornDates) {
      const list = index.get(key)
      if (list) list.push(outfit)
      else index.set(key, [outfit])
    }
  }
  return index
}

/** 周日起排的月历，空格位为 null */
export function monthMatrix(year: number, month0: number): (string | null)[][] {
  const first = new Date(year, month0, 1)
  const days = new Date(year, month0 + 1, 0).getDate()
  const cells: (string | null)[] = Array.from({ length: first.getDay() }, () => null)
  for (let day = 1; day <= days; day += 1) {
    cells.push(dateKey(new Date(year, month0, day)))
  }
  while (cells.length % 7 !== 0) cells.push(null)

  const weeks: (string | null)[][] = []
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7))
  return weeks
}

export function shiftMonth(
  year: number,
  month0: number,
  delta: number,
): { year: number; month0: number } {
  const d = new Date(year, month0 + delta, 1)
  return { year: d.getFullYear(), month0: d.getMonth() }
}
