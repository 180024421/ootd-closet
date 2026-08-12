import { useCallback, useEffect, useState } from 'react'
import { deleteOutfit, listOutfits, putOutfit } from '../db/closetDb'
import { dateKey, findSameOutfit, toggleWorn } from '../lib/outfits'
import type { Category, Outfit } from '../types'

export function useOutfits() {
  const [outfits, setOutfits] = useState<Outfit[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      const list = await listOutfits()
      list.sort((a, b) => b.createdAt - a.createdAt)
      setOutfits(list)
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载失败')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  /** 收藏一套；已存在同样组合就复用，不重复建 */
  const save = useCallback(
    async (
      itemIds: Partial<Record<Category, string>>,
      caption?: string,
    ): Promise<Outfit | null> => {
      setError(null)
      try {
        const existing = findSameOutfit(outfits, itemIds)
        const outfit: Outfit = existing
          ? { ...existing, caption: caption?.trim() || existing.caption }
          : {
              id: crypto.randomUUID(),
              createdAt: Date.now(),
              itemIds,
              caption: caption?.trim() || undefined,
              wornDates: [],
            }
        await putOutfit(outfit)
        await refresh()
        return outfit
      } catch (err) {
        setError(err instanceof Error ? err.message : '保存失败')
        return null
      }
    },
    [outfits, refresh],
  )

  /** 标记某天穿过；再点一次取消 */
  const markWorn = useCallback(
    async (outfit: Outfit, key = dateKey()): Promise<boolean> => {
      setError(null)
      try {
        await putOutfit(toggleWorn(outfit, key))
        await refresh()
        return true
      } catch (err) {
        setError(err instanceof Error ? err.message : '保存失败')
        return false
      }
    },
    [refresh],
  )

  const remove = useCallback(
    async (id: string): Promise<boolean> => {
      setError(null)
      try {
        await deleteOutfit(id)
        await refresh()
        return true
      } catch (err) {
        setError(err instanceof Error ? err.message : '删除失败')
        return false
      }
    },
    [refresh],
  )

  return { outfits, loading, error, refresh, save, markWorn, remove }
}
