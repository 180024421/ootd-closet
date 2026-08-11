import { useEffect, useRef, useState } from 'react'
import ItemCard from '../components/ItemCard'
import ItemEditor from '../components/ItemEditor'
import type { ItemMeta } from '../hooks/useCloset'
import type { ClosetItem } from '../types'

type Draft =
  | { mode: 'create'; file: File; previewUrl: string }
  | { mode: 'edit'; item: ClosetItem; previewUrl: string }

type Props = {
  items: ClosetItem[]
  loading: boolean
  error: string | null
  addFromFile: (file: File, meta: ItemMeta) => Promise<boolean>
  updateMeta: (id: string, meta: ItemMeta) => Promise<boolean>
  remove: (id: string) => Promise<boolean>
}

export default function ClosetPage({
  items,
  loading,
  error,
  addFromFile,
  updateMeta,
  remove,
}: Props) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [draft, setDraft] = useState<Draft | null>(null)

  useEffect(() => {
    return () => {
      if (draft?.previewUrl) URL.revokeObjectURL(draft.previewUrl)
    }
  }, [draft])

  function openCreate(file: File) {
    if (draft?.previewUrl) URL.revokeObjectURL(draft.previewUrl)
    setDraft({
      mode: 'create',
      file,
      previewUrl: URL.createObjectURL(file),
    })
  }

  function openEdit(item: ClosetItem) {
    if (draft?.previewUrl) URL.revokeObjectURL(draft.previewUrl)
    setDraft({
      mode: 'edit',
      item,
      previewUrl: URL.createObjectURL(item.imageBlob),
    })
  }

  function closeDraft() {
    if (draft?.previewUrl) URL.revokeObjectURL(draft.previewUrl)
    setDraft(null)
  }

  async function handleSave(meta: ItemMeta) {
    if (!draft) return
    const ok =
      draft.mode === 'create'
        ? await addFromFile(draft.file, meta)
        : await updateMeta(draft.item.id, meta)
    if (ok) closeDraft()
  }

  async function handleDelete() {
    if (!draft || draft.mode !== 'edit') return
    const ok = await remove(draft.item.id)
    if (ok) closeDraft()
  }

  return (
    <section aria-label="衣橱" className="closet-page">
      <header className="page-header">
        <h1>衣橱</h1>
        <button
          type="button"
          className="btn-primary btn-add"
          onClick={() => fileRef.current?.click()}
        >
          添加
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (file) openCreate(file)
          }}
        />
      </header>

      {error && !draft ? (
        <p className="banner-error" role="alert">
          {error}
        </p>
      ) : null}

      {loading && items.length === 0 ? (
        <p className="empty-hint">加载中…</p>
      ) : items.length === 0 ? (
        <p className="empty-hint">还没有衣服，点右上角添加</p>
      ) : (
        <div className="item-grid">
          {items.map((item) => (
            <ItemCard key={item.id} item={item} onClick={() => openEdit(item)} />
          ))}
        </div>
      )}

      {draft ? (
        <ItemEditor
          key={draft.mode === 'edit' ? draft.item.id : 'create'}
          title={draft.mode === 'create' ? '添加单品' : '编辑单品'}
          initial={
            draft.mode === 'edit'
              ? {
                  category: draft.item.category,
                  seasons: draft.item.seasons,
                  colors: draft.item.colors,
                  note: draft.item.note,
                }
              : undefined
          }
          previewUrl={draft.previewUrl}
          error={error}
          onSave={handleSave}
          onCancel={closeDraft}
          onDelete={draft.mode === 'edit' ? handleDelete : undefined}
        />
      ) : null}
    </section>
  )
}
