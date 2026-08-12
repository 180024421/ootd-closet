import { useRef, useState } from 'react'
import type { ItemMeta } from '../hooks/useCloset'
import { categoryLabel, colorLabel, seasonLabel } from '../lib/labels'
import {
  CATEGORIES,
  COLORS,
  SEASONS,
  type Category,
  type ClosetItem,
  type ColorTag,
  type Season,
} from '../types'

type Props = {
  title: string
  initial?: Pick<ClosetItem, 'category' | 'seasons' | 'colors' | 'note'>
  previewUrl?: string | null
  /** 去背景后的预览，有则默认显示它 */
  cutoutUrl?: string | null
  /** 抠图没成功时的说明 */
  notice?: string | null
  backPreviewUrl?: string | null
  /** 传 null 表示移除背面图 */
  onPickBack?: (file: File | null) => void
  error?: string | null
  onSave: (meta: ItemMeta) => void | Promise<void>
  onCancel: () => void
  onDelete?: () => void | Promise<void>
}

function toggleIn<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value]
}

export default function ItemEditor({
  title,
  initial,
  previewUrl,
  cutoutUrl,
  notice,
  backPreviewUrl,
  onPickBack,
  error,
  onSave,
  onCancel,
  onDelete,
}: Props) {
  const [category, setCategory] = useState<Category>(initial?.category ?? 'top')
  const [seasons, setSeasons] = useState<Season[]>(initial?.seasons ?? [])
  const [colors, setColors] = useState<ColorTag[]>(initial?.colors ?? [])
  const [note, setNote] = useState(initial?.note ?? '')
  const [saving, setSaving] = useState(false)
  // 抠图链接晚一个渲染周期才到，所以默认开着，没有抠图时下面会自动退回原图
  const [showCutout, setShowCutout] = useState(true)
  const backRef = useRef<HTMLInputElement>(null)

  const shownUrl = showCutout && cutoutUrl ? cutoutUrl : previewUrl

  async function handleSave() {
    setSaving(true)
    try {
      await onSave({
        category,
        seasons,
        colors,
        note: note.trim() || undefined,
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="modal-backdrop" role="presentation" onClick={onCancel}>
      <div
        className="modal-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        <header className="modal-header">
          <h2>{title}</h2>
          <button type="button" className="btn-text" onClick={onCancel}>
            取消
          </button>
        </header>

        {error ? (
          <p className="banner-error modal-error" role="alert">
            {error}
          </p>
        ) : null}

        {shownUrl ? (
          <div className="editor-preview-wrap">
            <img
              className={
                showCutout && cutoutUrl
                  ? 'editor-preview editor-preview--cutout'
                  : 'editor-preview'
              }
              src={shownUrl}
              alt=""
            />
            {cutoutUrl ? (
              <button
                type="button"
                className="btn-text editor-preview-toggle"
                onClick={() => setShowCutout((prev) => !prev)}
              >
                {showCutout ? '看原图' : '看去背景'}
              </button>
            ) : null}
          </div>
        ) : null}

        {notice ? <p className="editor-notice">{notice}</p> : null}

        {onPickBack ? (
          <div className="editor-back">
            <span className="editor-back-label">背面图（可选，试穿时看背面）</span>
            <div className="editor-back-row">
              {backPreviewUrl ? (
                <img className="editor-back-thumb" src={backPreviewUrl} alt="背面图" />
              ) : (
                <span className="editor-back-empty">未添加</span>
              )}
              <button
                type="button"
                className="btn-text"
                onClick={() => backRef.current?.click()}
              >
                {backPreviewUrl ? '换一张' : '添加'}
              </button>
              {backPreviewUrl ? (
                <button
                  type="button"
                  className="btn-text"
                  onClick={() => onPickBack(null)}
                >
                  移除
                </button>
              ) : null}
            </div>
            <input
              ref={backRef}
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => {
                const file = e.target.files?.[0]
                e.target.value = ''
                if (file) onPickBack(file)
              }}
            />
          </div>
        ) : null}

        <fieldset className="editor-fieldset">
          <legend>品类</legend>
          <div className="chip-row">
            {CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                className={category === c ? 'chip is-active' : 'chip'}
                onClick={() => setCategory(c)}
              >
                {categoryLabel(c)}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="editor-fieldset">
          <legend>季节</legend>
          <div className="chip-row">
            {SEASONS.map((s) => (
              <button
                key={s}
                type="button"
                className={seasons.includes(s) ? 'chip is-active' : 'chip'}
                onClick={() => setSeasons((prev) => toggleIn(prev, s))}
              >
                {seasonLabel(s)}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="editor-fieldset">
          <legend>颜色</legend>
          <div className="chip-row">
            {COLORS.map((c) => (
              <button
                key={c}
                type="button"
                className={colors.includes(c) ? 'chip is-active' : 'chip'}
                onClick={() => setColors((prev) => toggleIn(prev, c))}
              >
                {colorLabel(c)}
              </button>
            ))}
          </div>
        </fieldset>

        <label className="editor-note">
          <span>备注（可选）</span>
          <input
            type="text"
            value={note}
            maxLength={80}
            placeholder="如：宽松版"
            onChange={(e) => setNote(e.target.value)}
          />
        </label>

        <div className="modal-actions">
          {onDelete ? (
            <button
              type="button"
              className="btn-danger"
              onClick={() => void onDelete()}
            >
              删除
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            className="btn-primary"
            disabled={saving}
            onClick={() => void handleSave()}
          >
            保存
          </button>
        </div>
      </div>
    </div>
  )
}
