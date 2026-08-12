import { useCallback, useEffect, useState } from 'react'
import { deleteItem, getItem, listItems, putItem } from '../db/closetDb'
import { anchorsFromCutout } from '../lib/garment'
import { compressImage } from '../lib/imageCompress'
import { cutoutGarment } from '../lib/cutout'
import type {
  Category,
  ClosetItem,
  ColorTag,
  FitTransform,
  Season,
} from '../types'

export type ItemMeta = {
  category: Category
  seasons: Season[]
  colors: ColorTag[]
  note?: string
}

/** 已经处理好的图片，来自 `prepareGarment` */
export type ItemImages = {
  imageBlob: Blob
  cutoutBlob?: Blob
  backFile?: File
}

function isQuotaExceeded(err: unknown): boolean {
  return (
    (err instanceof DOMException && err.name === 'QuotaExceededError') ||
    (err instanceof Error && err.name === 'QuotaExceededError')
  )
}

async function buildBackView(file: File) {
  const imageBlob = await compressImage(file)
  const { cutout } = await cutoutGarment(imageBlob, 'top')
  return { imageBlob, cutoutBlob: cutout }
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

  /** 返回新单品 id，失败返回 null */
  const add = useCallback(
    async (images: ItemImages, meta: ItemMeta): Promise<string | null> => {
      setError(null)
      try {
        const anchors = images.cutoutBlob
          ? await anchorsFromCutout(images.cutoutBlob, meta.category)
          : undefined
        const back = images.backFile ? await buildBackView(images.backFile) : undefined
        const backAnchors = back?.cutoutBlob
          ? await anchorsFromCutout(back.cutoutBlob, meta.category)
          : undefined

        const item: ClosetItem = {
          id: crypto.randomUUID(),
          createdAt: Date.now(),
          imageBlob: images.imageBlob,
          cutoutBlob: images.cutoutBlob,
          anchors,
          back: back ? { ...back, anchors: backAnchors } : undefined,
          category: meta.category,
          seasons: meta.seasons,
          colors: meta.colors,
          note: meta.note?.trim() || undefined,
        }
        await putItem(item)
        await refresh()
        return item.id
      } catch (err) {
        if (isQuotaExceeded(err)) {
          setError('存储空间不足，请删除一些单品')
          return null
        }
        setError(err instanceof Error ? err.message : '保存失败')
        return null
      }
    },
    [refresh],
  )

  const updateMeta = useCallback(
    async (id: string, meta: ItemMeta, backFile?: File | null): Promise<boolean> => {
      setError(null)
      try {
        const existing = await getItem(id)
        if (!existing) {
          setError('单品不存在')
          return false
        }

        // 参考线的位置按品类取，所以换品类要把正反两面都重算
        const categoryChanged = existing.category !== meta.category

        let back = existing.back
        if (backFile === null) {
          back = undefined
        } else if (backFile) {
          const built = await buildBackView(backFile)
          back = {
            ...built,
            anchors: built.cutoutBlob
              ? await anchorsFromCutout(built.cutoutBlob, meta.category)
              : undefined,
          }
        } else if (categoryChanged && back?.cutoutBlob) {
          back = {
            ...back,
            anchors: await anchorsFromCutout(back.cutoutBlob, meta.category),
          }
        }

        const anchors =
          categoryChanged && existing.cutoutBlob
            ? await anchorsFromCutout(existing.cutoutBlob, meta.category)
            : existing.anchors

        const next: ClosetItem = {
          ...existing,
          anchors,
          back,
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

  /** 试穿页调完大小位置后写回，下次直接复用 */
  const saveFit = useCallback(
    async (id: string, fit: FitTransform): Promise<boolean> => {
      try {
        const existing = await getItem(id)
        if (!existing) return false
        await putItem({ ...existing, fit })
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

  return { items, loading, error, refresh, add, updateMeta, saveFit, remove }
}
