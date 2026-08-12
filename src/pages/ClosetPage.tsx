import { useRef, useState } from 'react'
import ItemCard from '../components/ItemCard'
import ItemEditor from '../components/ItemEditor'
import type { ItemMeta } from '../hooks/useCloset'
import { useObjectUrl } from '../hooks/useObjectUrl'
import { prepareGarment, type PreparedGarment } from '../lib/garment'
import { colorLabel } from '../lib/labels'
import type { ClosetItem } from '../types'

type Draft =
  /** backFile 为 null 表示移除背面图 */
  | { mode: 'create'; prepared: PreparedGarment; backFile?: File | null }
  | { mode: 'edit'; item: ClosetItem; backFile?: File | null }

type Props = {
  items: ClosetItem[]
  loading: boolean
  error: string | null
  add: (
    images: { imageBlob: Blob; cutoutBlob?: Blob; backFile?: File },
    meta: ItemMeta,
  ) => Promise<string | null>
  updateMeta: (id: string, meta: ItemMeta, backFile?: File | null) => Promise<boolean>
  remove: (id: string) => Promise<boolean>
}

/** 单品编辑弹层：把 Blob 换成临时链接后交给 ItemEditor */
function DraftEditor({
  draft,
  error,
  onPickBack,
  onSave,
  onCancel,
  onDelete,
}: {
  draft: Draft
  error: string | null
  onPickBack: (file: File | null) => void
  onSave: (meta: ItemMeta) => Promise<void>
  onCancel: () => void
  onDelete?: () => Promise<void>
}) {
  const isCreate = draft.mode === 'create'
  const front = isCreate ? draft.prepared.imageBlob : draft.item.imageBlob
  const cutout = isCreate ? draft.prepared.cutoutBlob : draft.item.cutoutBlob
  const existingBack = isCreate ? undefined : draft.item.back?.imageBlob
  const backBlob =
    draft.backFile === undefined ? existingBack : draft.backFile ?? undefined

  const frontUrl = useObjectUrl(front)
  const cutoutUrl = useObjectUrl(cutout)
  const backUrl = useObjectUrl(backBlob)

  const suggested = isCreate ? draft.prepared.suggestedColors : []
  const notice = isCreate
    ? draft.prepared.warning ??
      (suggested.length > 0
        ? `已自动去背景，颜色识别为${suggested.map(colorLabel).join('、')}，可以改`
        : '已自动去背景')
    : null

  return (
    <ItemEditor
      title={isCreate ? '添加单品' : '编辑单品'}
      initial={
        isCreate
          ? { category: 'top', seasons: [], colors: suggested }
          : {
              category: draft.item.category,
              seasons: draft.item.seasons,
              colors: draft.item.colors,
              note: draft.item.note,
            }
      }
      previewUrl={frontUrl}
      cutoutUrl={cutoutUrl}
      notice={notice}
      backPreviewUrl={backUrl}
      onPickBack={onPickBack}
      error={error}
      onSave={onSave}
      onCancel={onCancel}
      onDelete={onDelete}
    />
  )
}

export default function ClosetPage({
  items,
  loading,
  error,
  add,
  updateMeta,
  remove,
}: Props) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [preparing, setPreparing] = useState(false)
  const [prepareError, setPrepareError] = useState<string | null>(null)

  async function openCreate(file: File) {
    setPreparing(true)
    setPrepareError(null)
    try {
      const prepared = await prepareGarment(file)
      setDraft({ mode: 'create', prepared })
    } catch {
      setPrepareError('图片处理失败，请重试')
    } finally {
      setPreparing(false)
    }
  }

  async function handleSave(meta: ItemMeta) {
    if (!draft) return
    const ok =
      draft.mode === 'create'
        ? await add(
            {
              imageBlob: draft.prepared.imageBlob,
              cutoutBlob: draft.prepared.cutoutBlob,
              backFile: draft.backFile ?? undefined,
            },
            meta,
          )
        : await updateMeta(draft.item.id, meta, draft.backFile)
    if (ok) setDraft(null)
  }

  async function handleDelete() {
    if (!draft || draft.mode !== 'edit') return
    const ok = await remove(draft.item.id)
    if (ok) setDraft(null)
  }

  return (
    <section aria-label="衣橱" className="closet-page">
      <header className="page-header">
        <h1>衣橱</h1>
        <button
          type="button"
          className="btn-primary btn-add"
          disabled={preparing}
          onClick={() => fileRef.current?.click()}
        >
          {preparing ? '处理中…' : '添加'}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (file) void openCreate(file)
          }}
        />
      </header>

      {prepareError ? (
        <p className="banner-error" role="alert">
          {prepareError}
        </p>
      ) : null}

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
            <ItemCard
              key={item.id}
              item={item}
              onClick={() => setDraft({ mode: 'edit', item })}
            />
          ))}
        </div>
      )}

      {draft ? (
        <DraftEditor
          key={draft.mode === 'edit' ? draft.item.id : 'create'}
          draft={draft}
          error={error}
          onPickBack={(file) =>
            setDraft((prev) => (prev ? { ...prev, backFile: file ?? null } : prev))
          }
          onSave={handleSave}
          onCancel={() => setDraft(null)}
          onDelete={draft.mode === 'edit' ? handleDelete : undefined}
        />
      ) : null}
    </section>
  )
}
