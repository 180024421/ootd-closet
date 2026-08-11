import { useEffect, useState } from 'react'
import OutfitPreview from '../components/OutfitPreview'
import { getSettings } from '../db/closetDb'
import { colorLabel, seasonLabel } from '../lib/labels'
import {
  canPickOutfit,
  pickOutfit,
  type OutfitFilters,
  type OutfitPick,
} from '../lib/randomOutfit'
import { COLORS, SEASONS, type ClosetItem, type ColorTag, type Season } from '../types'

type Props = {
  items: ClosetItem[]
}

function toggleIn<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value]
}

export default function TodayPage({ items }: Props) {
  const [filters, setFilters] = useState<OutfitFilters>({ seasons: [], colors: [] })
  const [settingsReady, setSettingsReady] = useState(false)
  const [pick, setPick] = useState<OutfitPick | null>(null)

  useEffect(() => {
    let cancelled = false
    void getSettings().then((s) => {
      if (cancelled) return
      if (s.defaultSeason) {
        setFilters((prev) => ({
          ...prev,
          seasons: [s.defaultSeason as Season],
        }))
      }
      setSettingsReady(true)
    })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    setPick(null)
  }, [filters, items])

  const canPick = canPickOutfit(items, filters)

  function roll() {
    if (!canPick) return
    setPick(pickOutfit(items, filters))
  }

  return (
    <section aria-label="今日" className="today-page">
      <header className="page-header">
        <h1>今日</h1>
      </header>

      <fieldset className="editor-fieldset">
        <legend>季节</legend>
        <div className="chip-row">
          {SEASONS.map((s) => (
            <button
              key={s}
              type="button"
              className={filters.seasons.includes(s) ? 'chip is-active' : 'chip'}
              onClick={() =>
                setFilters((prev) => ({
                  ...prev,
                  seasons: toggleIn(prev.seasons, s),
                }))
              }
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
              className={filters.colors.includes(c) ? 'chip is-active' : 'chip'}
              onClick={() =>
                setFilters((prev) => ({
                  ...prev,
                  colors: toggleIn(prev.colors, c as ColorTag),
                }))
              }
            >
              {colorLabel(c)}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="today-actions">
        <button
          type="button"
          className="btn-primary"
          disabled={!settingsReady || !canPick}
          onClick={roll}
        >
          {pick && !pick.empty ? '换一套' : '随机一套'}
        </button>
      </div>

      {!canPick ? (
        <p className="empty-hint today-hint">当前筛选下没有可搭配的单品</p>
      ) : null}

      {pick && !pick.empty ? <OutfitPreview pick={pick} /> : null}
    </section>
  )
}
