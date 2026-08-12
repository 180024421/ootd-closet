import { useMemo, useState } from 'react'
import { useObjectUrl } from '../hooks/useObjectUrl'
import { categoryLabel } from '../lib/labels'
import {
  countMissingItems,
  dateKey,
  monthMatrix,
  resolveOutfitItems,
  shiftMonth,
  wornIndex,
} from '../lib/outfits'
import { CATEGORIES, type ClosetItem, type Outfit } from '../types'

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六']

type Props = {
  items: ClosetItem[]
  outfits: Outfit[]
  loading: boolean
  markWorn: (outfit: Outfit, key?: string) => Promise<boolean>
  removeOutfit: (id: string) => Promise<boolean>
}

function Thumb({ item }: { item: ClosetItem }) {
  const url = useObjectUrl(item.cutoutBlob ?? item.imageBlob)
  return (
    <span className="record-thumb">
      {url ? <img src={url} alt={categoryLabel(item.category)} /> : null}
    </span>
  )
}

function OutfitRow({
  outfit,
  items,
  selectedDate,
  onToggleWorn,
  onRemove,
}: {
  outfit: Outfit
  items: ClosetItem[]
  selectedDate: string
  onToggleWorn: () => void
  onRemove: () => void
}) {
  const slots = resolveOutfitItems(outfit, items)
  const missing = countMissingItems(outfit, items)
  const wornToday = outfit.wornDates.includes(selectedDate)

  return (
    <li className="record-outfit">
      <div className="record-thumbs">
        {CATEGORIES.map((c) => {
          const item = slots[c]
          return item ? <Thumb key={c} item={item} /> : null
        })}
      </div>
      <div className="record-outfit-body">
        {outfit.caption ? <p className="record-caption">{outfit.caption}</p> : null}
        <p className="record-meta">
          穿过 {outfit.wornDates.length} 次
          {missing > 0 ? `　有 ${missing} 件已删除` : ''}
        </p>
        <div className="record-outfit-actions">
          <button type="button" className="btn-text" onClick={onToggleWorn}>
            {wornToday ? '取消这天' : '这天穿这套'}
          </button>
          <button type="button" className="btn-text" onClick={onRemove}>
            删除
          </button>
        </div>
      </div>
    </li>
  )
}

export default function RecordPage({
  items,
  outfits,
  loading,
  markWorn,
  removeOutfit,
}: Props) {
  const today = dateKey()
  const [selectedDate, setSelectedDate] = useState(today)
  const [cursor, setCursor] = useState(() => {
    const now = new Date()
    return { year: now.getFullYear(), month0: now.getMonth() }
  })

  const weeks = useMemo(() => monthMatrix(cursor.year, cursor.month0), [cursor])
  const worn = useMemo(() => wornIndex(outfits), [outfits])
  const dayOutfits = worn.get(selectedDate) ?? []

  function handleRemove(outfit: Outfit) {
    if (!confirm('删除这套收藏？穿过的日期记录也会一起没了')) return
    void removeOutfit(outfit.id)
  }

  return (
    <section aria-label="记录" className="record-page">
      <header className="page-header">
        <h1>记录</h1>
      </header>

      <div className="calendar">
        <div className="calendar-head">
          <button
            type="button"
            className="btn-text"
            onClick={() => setCursor((prev) => shiftMonth(prev.year, prev.month0, -1))}
          >
            上月
          </button>
          <span className="calendar-title">
            {cursor.year} 年 {cursor.month0 + 1} 月
          </span>
          <button
            type="button"
            className="btn-text"
            onClick={() => setCursor((prev) => shiftMonth(prev.year, prev.month0, 1))}
          >
            下月
          </button>
        </div>

        <div className="calendar-grid">
          {WEEKDAYS.map((w) => (
            <span key={w} className="calendar-weekday">
              {w}
            </span>
          ))}
          {weeks.flat().map((key, index) => {
            if (!key) return <span key={`pad-${index}`} className="calendar-cell is-pad" />
            const count = worn.get(key)?.length ?? 0
            const classes = ['calendar-cell']
            if (key === selectedDate) classes.push('is-selected')
            if (key === today) classes.push('is-today')
            return (
              <button
                key={key}
                type="button"
                className={classes.join(' ')}
                onClick={() => setSelectedDate(key)}
              >
                {Number(key.slice(-2))}
                {count > 0 ? <span className="calendar-dot" /> : null}
              </button>
            )
          })}
        </div>
      </div>

      <h2 className="record-subtitle">{selectedDate} 穿了</h2>
      {dayOutfits.length === 0 ? (
        <p className="empty-hint">这天还没有记录，在下面的收藏里标一下</p>
      ) : (
        <ul className="record-list">
          {dayOutfits.map((outfit) => (
            <OutfitRow
              key={outfit.id}
              outfit={outfit}
              items={items}
              selectedDate={selectedDate}
              onToggleWorn={() => void markWorn(outfit, selectedDate)}
              onRemove={() => handleRemove(outfit)}
            />
          ))}
        </ul>
      )}

      <h2 className="record-subtitle">收藏的搭配</h2>
      {loading && outfits.length === 0 ? (
        <p className="empty-hint">加载中…</p>
      ) : outfits.length === 0 ? (
        <p className="empty-hint">还没有收藏，在「今日」或「试穿」里点收藏这套</p>
      ) : (
        <ul className="record-list">
          {outfits.map((outfit) => (
            <OutfitRow
              key={outfit.id}
              outfit={outfit}
              items={items}
              selectedDate={selectedDate}
              onToggleWorn={() => void markWorn(outfit, selectedDate)}
              onRemove={() => handleRemove(outfit)}
            />
          ))}
        </ul>
      )}
    </section>
  )
}
