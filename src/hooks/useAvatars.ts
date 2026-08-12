import { useCallback, useEffect, useState } from 'react'
import { deleteAvatar, listAvatars, putAvatar } from '../db/closetDb'
import { compressImage } from '../lib/imageCompress'
import type { Avatar, BodyAnchors } from '../types'

export function useAvatars() {
  const [avatars, setAvatars] = useState<Avatar[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      const list = await listAvatars()
      list.sort((a, b) => b.createdAt - a.createdAt)
      setAvatars(list)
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
    async (file: File, anchors: BodyAnchors, label?: string): Promise<string | null> => {
      setError(null)
      try {
        const imageBlob = await compressImage(file, 1400)
        const avatar: Avatar = {
          id: crypto.randomUUID(),
          createdAt: Date.now(),
          imageBlob,
          anchors,
          label: label?.trim() || undefined,
        }
        await putAvatar(avatar)
        await refresh()
        return avatar.id
      } catch (err) {
        setError(err instanceof Error ? err.message : '保存失败')
        return null
      }
    },
    [refresh],
  )

  const updateAnchors = useCallback(
    async (avatar: Avatar, anchors: BodyAnchors): Promise<boolean> => {
      setError(null)
      try {
        await putAvatar({ ...avatar, anchors })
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
        await deleteAvatar(id)
        await refresh()
        return true
      } catch (err) {
        setError(err instanceof Error ? err.message : '删除失败')
        return false
      }
    },
    [refresh],
  )

  return { avatars, loading, error, refresh, addFromFile, updateAnchors, remove }
}
