import { useEffect, useState } from 'react'
import { categoryLabel, colorLabel, seasonLabel } from '../lib/labels'
import type { ClosetItem } from '../types'

type Props = {
  item: ClosetItem
  onClick: () => void
}

export default function ItemCard({ item, onClick }: Props) {
  const [src, setSrc] = useState<string | null>(null)

  useEffect(() => {
    const url = URL.createObjectURL(item.imageBlob)
    setSrc(url)
    return () => URL.revokeObjectURL(url)
  }, [item.imageBlob])

  const tags = [
    categoryLabel(item.category),
    ...item.seasons.map(seasonLabel),
    ...item.colors.map(colorLabel),
  ].join(' · ')

  return (
    <button type="button" className="item-card" onClick={onClick}>
      {src ? (
        <img className="item-card-img" src={src} alt={categoryLabel(item.category)} />
      ) : (
        <div className="item-card-img item-card-img--placeholder" />
      )}
      <span className="item-card-meta">{tags}</span>
    </button>
  )
}
