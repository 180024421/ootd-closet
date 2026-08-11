import { useCallback, useEffect, useState } from 'react'
import { deleteItem, getItem, listItems, putItem } from '../db/closetDb'
import { compressImage } from '../lib/imageCompress'
import type { Category, ClosetItem, ColorTag, Season } from '../types'

export type ItemMeta = {
  category: Category
  seasons: Season[]
  colors: ColorTag[]
  note?: string
}

function isQuotaExceeded(err: unknown): boolean {
  return (
    (err instanceof DOMException && err.name === 'QuotaExceededError') ||
    (err instanceof Error && err.name === 'QuotaExceededError')
  )
}

export function useCloset() {
  const [items, setItems] = useState<ClosetItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      const list = await listItems()
      list.sort((a, b) => b.createdAt - a.createdAt)
      setItems(list)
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

  const addFromFile = useCallback(
    async (file: File, meta: ItemMeta): Promise<boolean> => {
      setError(null)
      let blob: Blob
      try {
        blob = await compressImage(file)
      } catch {
        setError('图片处理失败，请重试')
        return false
      }

      const item: ClosetItem = {
        id: crypto.randomUUID(),
        createdAt: Date.now(),
        imageBlob: blob,
        category: meta.category,
        seasons: meta.seasons,
        colors: meta.colors,
        note: meta.note?.trim() || undefined,
      }

      try {
        await putItem(item)
        await refresh()
        return true
      } catch (err) {
        if (isQuotaExceeded(err)) {
          setError('存储空间不足，请删除一些单品')
          return false
        }
        setError(err instanceof Error ? err.message : '保存失败')
        return false
      }
    },
    [refresh],
  )

  const updateMeta = useCallback(
    async (id: string, meta: ItemMeta): Promise<boolean> => {
      setError(null)
      try {
        const existing = await getItem(id)
        if (!existing) {
          setError('单品不存在')
          return false
        }
        const next: ClosetItem = {
          ...existing,
          category: meta.category,
          seasons: meta.seasons,
          colors: meta.colors,
          note: meta.note?.trim() || undefined,
        }
        await putItem(next)
        await refresh()
        return true
      } catch (err) {
        if (isQuotaExceeded(err)) {
          setError('存储空间不足，请删除一些单品')
          return false
        }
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
        await deleteItem(id)
        await refresh()
        return true
      } catch (err) {
        setError(err instanceof Error ? err.message : '删除失败')
        return false
      }
    },
    [refresh],
  )

  return { items, loading, error, refresh, addFromFile, updateMeta, remove }
}
