import { forwardRef, useEffect, useState } from 'react'
import { categoryLabel } from '../lib/labels'
import type { Category, ClosetItem } from '../types'

const SLOT_ORDER: Category[] = ['top', 'bottom', 'shoes', 'outer']

export type ShareCardViewProps = {
  slots: Partial<Record<Category, ClosetItem>>
  caption: string
  showWatermark: boolean
  date?: Date
}

function SlotThumb({ item }: { item: ClosetItem }) {
  const [src, setSrc] = useState<string | null>(null)

  useEffect(() => {
    const url = URL.createObjectURL(item.imageBlob)
    setSrc(url)
    return () => URL.revokeObjectURL(url)
  }, [item.imageBlob])

  if (!src) {
    return <div className="share-card-slot-img share-card-slot-img--placeholder" />
  }
  return (
    <img
      className="share-card-slot-img"
      src={src}
      alt={categoryLabel(item.category)}
    />
  )
}

function formatCardDate(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}.${p(d.getMonth() + 1)}.${p(d.getDate())}`
}

const ShareCardView = forwardRef<HTMLDivElement, ShareCardViewProps>(
  function ShareCardView(
    { slots, caption, showWatermark, date = new Date() },
    ref,
  ) {
    const filled = SLOT_ORDER.filter((c) => slots[c])

    return (
      <div ref={ref} className="share-card" aria-label="分享卡">
        <div className="share-card-collage">
          {filled.map((c) => {
            const item = slots[c]!
            return (
              <div key={c} className="share-card-slot">
                <span className="share-card-slot-label">{categoryLabel(c)}</span>
                <SlotThumb item={item} />
              </div>
            )
          })}
        </div>
        <div className="share-card-footer">
          <p className="share-card-date">{formatCardDate(date)}</p>
          <p className="share-card-caption">{caption}</p>
        </div>
        {showWatermark ? (
          <span className="share-card-watermark">OOTD Closet</span>
        ) : null}
      </div>
    )
  },
)

export default ShareCardView
