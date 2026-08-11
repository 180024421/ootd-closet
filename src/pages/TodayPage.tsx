import { useEffect, useRef, useState } from 'react'
import OutfitPreview from '../components/OutfitPreview'
import ShareCardView from '../components/ShareCardView'
import { getSettings } from '../db/closetDb'
import { colorLabel, seasonLabel } from '../lib/labels'
import {
  canPickOutfit,
  pickOutfit,
  type OutfitFilters,
  type OutfitPick,
} from '../lib/randomOutfit'
import { downloadSharePng } from '../lib/shareCard'
import { COLORS, SEASONS, type ClosetItem, type ColorTag, type Season } from '../types'

const DEFAULT_CAPTION = '今日 OOTD'
const SHARE_FAIL_MSG = '生成分享卡失败，请重试'

type Props = {
  items: ClosetItem[]
}

function toggleIn<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value]
}

export default function TodayPage({ items }: Props) {
  const [filters, setFilters] = useState<OutfitFilters>({ seasons: [], colors: [] })
  const [settingsReady, setSettingsReady] = useState(false)
  const [showWatermark, setShowWatermark] = useState(true)
  const [pick, setPick] = useState<OutfitPick | null>(null)
  const [caption, setCaption] = useState(DEFAULT_CAPTION)
  const [shareError, setShareError] = useState<string | null>(null)
  const [sharing, setSharing] = useState(false)
  const shareCardRef = useRef<HTMLDivElement>(null)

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
      setShowWatermark(s.showWatermark)
      setSettingsReady(true)
    })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    setPick(null)
    setShareError(null)
  }, [filters, items])

  const canPick = canPickOutfit(items, filters)
  const hasOutfit = Boolean(pick && !pick.empty)

  function roll() {
    if (!canPick) return
    setPick(pickOutfit(items, filters))
    setShareError(null)
  }

  async function handleShare() {
    if (!hasOutfit || !shareCardRef.current) return
    setSharing(true)
    setShareError(null)
    try {
      await downloadSharePng(shareCardRef.current)
    } catch {
      setShareError(SHARE_FAIL_MSG)
    } finally {
      setSharing(false)
    }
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

      {hasOutfit ? (
        <div className="share-section">
          <label className="share-caption-field">
            <span>分享文案</span>
            <input
              type="text"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              maxLength={40}
            />
          </label>

          <div className="share-card-preview-wrap" aria-hidden="true">
            <ShareCardView
              ref={shareCardRef}
              slots={pick!.slots}
              caption={caption || DEFAULT_CAPTION}
              showWatermark={showWatermark}
            />
          </div>

          <button
            type="button"
            className="btn-primary share-btn"
            disabled={sharing}
            onClick={() => void handleShare()}
          >
            {sharing ? '生成中…' : '生成分享卡'}
          </button>

          {shareError ? <p className="share-error">{shareError}</p> : null}
        </div>
      ) : null}
    </section>
  )
}
