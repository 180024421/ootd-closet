import { useEffect, useState } from 'react'
import { categoryLabel } from '../lib/labels'
import type { OutfitPick } from '../lib/randomOutfit'
import type { Category, ClosetItem } from '../types'

const SLOT_ORDER: Category[] = ['top', 'bottom', 'shoes', 'outer']

type Props = {
  pick: OutfitPick
}

function SlotImage({ item }: { item: ClosetItem }) {
  const [src, setSrc] = useState<string | null>(null)

  useEffect(() => {
    const url = URL.createObjectURL(item.imageBlob)
    setSrc(url)
    return () => URL.revokeObjectURL(url)
  }, [item.imageBlob])

  if (!src) {
    return <div className="outfit-slot-img outfit-slot-img--placeholder" />
  }
  return (
    <img
      className="outfit-slot-img"
      src={src}
      alt={categoryLabel(item.category)}
    />
  )
}

export default function OutfitPreview({ pick }: Props) {
  return (
    <div className="outfit-preview" aria-label="穿搭预览">
      {SLOT_ORDER.map((c) => {
        const item = pick.slots[c]
        if (item) {
          return (
            <div key={c} className="outfit-slot">
              <span className="outfit-slot-label">{categoryLabel(c)}</span>
              <SlotImage item={item} />
            </div>
          )
        }
        if (pick.missing.includes(c)) {
          return (
            <p key={c} className="outfit-missing">
              {`还没有${categoryLabel(c)}哦`}
            </p>
          )
        }
        return null
      })}
    </div>
  )
}
