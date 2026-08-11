import { useEffect, useState } from 'react'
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
  onSave,
  onCancel,
  onDelete,
}: Props) {
  const [category, setCategory] = useState<Category>(initial?.category ?? 'top')
  const [seasons, setSeasons] = useState<Season[]>(initial?.seasons ?? [])
  const [colors, setColors] = useState<ColorTag[]>(initial?.colors ?? [])
  const [note, setNote] = useState(initial?.note ?? '')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setCategory(initial?.category ?? 'top')
    setSeasons(initial?.seasons ?? [])
    setColors(initial?.colors ?? [])
    setNote(initial?.note ?? '')
  }, [initial])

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

        {previewUrl ? (
          <img className="editor-preview" src={previewUrl} alt="" />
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
