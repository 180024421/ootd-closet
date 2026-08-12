import { useEffect, useMemo, useRef, useState } from 'react'
import AvatarCalibrator from '../components/AvatarCalibrator'
import ItemEditor from '../components/ItemEditor'
import type { ItemMeta } from '../hooks/useCloset'
import { useObjectUrl } from '../hooks/useObjectUrl'
import { downloadBlob, tryOnFilename } from '../lib/download'
import { prepareGarment, type PreparedGarment } from '../lib/garment'
import { categoryLabel } from '../lib/labels'
import { cloudTryOn, isCloudTryOnEnabled } from '../lib/tryon/cloud'
import { composeTryOn, toTryOnLayer } from '../lib/tryon/compose'
import { DEFAULT_FIT } from '../lib/tryon/geometry'
import {
  CATEGORIES,
  type AppSettings,
  type Avatar,
  type BodyAnchors,
  type Category,
  type ClosetItem,
  type FitTransform,
  type GarmentSide,
} from '../types'

type Selection = Partial<Record<Category, string>>

/** 提到 App 里保存，切到别的 Tab 再回来不会丢当前这套 */
export interface TryOnSelectionState {
  avatarId: string | null
  selection: Selection
  side: GarmentSide
}

export const EMPTY_TRYON_STATE: TryOnSelectionState = {
  avatarId: null,
  selection: {},
  side: 'front',
}

type Props = {
  items: ClosetItem[]
  avatars: Avatar[]
  settings: AppSettings
  state: TryOnSelectionState
  onStateChange: (next: TryOnSelectionState) => void
  addAvatar: (file: File, anchors: BodyAnchors) => Promise<string | null>
  updateAvatarAnchors: (avatar: Avatar, anchors: BodyAnchors) => Promise<boolean>
  removeAvatar: (id: string) => Promise<boolean>
  addItem: (
    images: { imageBlob: Blob; cutoutBlob?: Blob; backFile?: File },
    meta: ItemMeta,
  ) => Promise<string | null>
  saveFit: (id: string, fit: FitTransform) => Promise<boolean>
  saveOutfit: (itemIds: Selection) => Promise<unknown>
}

function AvatarThumb({
  avatar,
  active,
  onClick,
}: {
  avatar: Avatar
  active: boolean
  onClick: () => void
}) {
  const url = useObjectUrl(avatar.imageBlob)
  return (
    <button
      type="button"
      className={active ? 'pick-thumb is-active' : 'pick-thumb'}
      onClick={onClick}
      aria-label={avatar.label ?? '自拍'}
    >
      {url ? <img src={url} alt="" /> : <span className="pick-thumb-empty" />}
    </button>
  )
}

function ItemThumb({
  item,
  active,
  onClick,
}: {
  item: ClosetItem
  active: boolean
  onClick: () => void
}) {
  const url = useObjectUrl(item.cutoutBlob ?? item.imageBlob)
  return (
    <button
      type="button"
      className={active ? 'pick-thumb is-active' : 'pick-thumb'}
      onClick={onClick}
      aria-label={item.note ?? categoryLabel(item.category)}
    >
      {url ? <img src={url} alt="" /> : <span className="pick-thumb-empty" />}
    </button>
  )
}

export default function TryOnPage({
  items,
  avatars,
  settings,
  state,
  onStateChange,
  addAvatar,
  updateAvatarAnchors,
  removeAvatar,
  addItem,
  saveFit,
  saveOutfit,
}: Props) {
  const { avatarId, selection, side } = state
  const setAvatarId = (id: string | null) => onStateChange({ ...state, avatarId: id })
  const setSide = (next: GarmentSide) => onStateChange({ ...state, side: next })
  const setSelection = (update: (prev: Selection) => Selection) =>
    onStateChange({ ...state, selection: update(state.selection) })

  const [fits, setFits] = useState<Record<string, FitTransform>>({})
  const [tuning, setTuning] = useState<Category | null>(null)

  const [result, setResult] = useState<Blob | null>(null)
  const [composing, setComposing] = useState(false)
  const [composeError, setComposeError] = useState<string | null>(null)

  const [pendingSelfie, setPendingSelfie] = useState<File | null>(null)
  const [recalibrating, setRecalibrating] = useState(false)
  const [savingAvatar, setSavingAvatar] = useState(false)

  const [garmentDraft, setGarmentDraft] = useState<PreparedGarment | null>(null)
  const [garmentBack, setGarmentBack] = useState<File | null>(null)
  const [preparing, setPreparing] = useState(false)

  const [cloudResult, setCloudResult] = useState<Blob | null>(null)
  const [cloudBusy, setCloudBusy] = useState(false)
  const [cloudError, setCloudError] = useState<string | null>(null)

  const [notice, setNotice] = useState<string | null>(null)

  const selfieRef = useRef<HTMLInputElement>(null)
  const garmentRef = useRef<HTMLInputElement>(null)

  const preferredAvatarId = avatarId ?? settings.defaultAvatarId
  const avatar =
    avatars.find((a) => a.id === preferredAvatarId) ?? avatars[0] ?? null
  const avatarUrl = useObjectUrl(avatar?.imageBlob)
  const pendingSelfieUrl = useObjectUrl(pendingSelfie)
  const resultUrl = useObjectUrl(result)
  const cloudUrl = useObjectUrl(cloudResult)
  const garmentFrontUrl = useObjectUrl(garmentDraft?.imageBlob)
  const garmentCutoutUrl = useObjectUrl(garmentDraft?.cutoutBlob)
  const garmentBackUrl = useObjectUrl(garmentBack)

  const selectedItems = useMemo(
    () =>
      CATEGORIES.map((c) => selection[c])
        .map((id) => items.find((i) => i.id === id))
        .filter((i): i is ClosetItem => Boolean(i)),
    [selection, items],
  )

  const cloudEnabled = isCloudTryOnEnabled(settings.cloudTryOn)
  const shownUrl = cloudResult ? cloudUrl : resultUrl
  const shownBlob = cloudResult ?? result

  // 选择或微调变化后重算本机合成图
  useEffect(() => {
    if (!avatar || selectedItems.length === 0) {
      setResult(null)
      setComposeError(null)
      return
    }
    let cancelled = false
    setComposing(true)
    const layers = selectedItems.map((item) => ({
      ...toTryOnLayer(item, side),
      fit: fits[item.id] ?? item.fit,
    }))
    composeTryOn(avatar, layers)
      .then((blob) => {
        if (!cancelled) {
          setResult(blob)
          setComposeError(null)
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setResult(null)
          setComposeError(err instanceof Error ? err.message : '合成失败')
        }
      })
      .finally(() => {
        if (!cancelled) setComposing(false)
      })
    return () => {
      cancelled = true
    }
  }, [avatar, selectedItems, side, fits])

  // 换人或换衣服后，云端结果不再对应，先清掉
  useEffect(() => {
    setCloudResult(null)
    setCloudError(null)
  }, [avatarId, selection, side])

  const missingBackSides = selectedItems.filter(
    (item) => side === 'back' && !item.back,
  )

  function toggleItem(category: Category, id: string) {
    setSelection((prev) => ({
      ...prev,
      [category]: prev[category] === id ? undefined : id,
    }))
    setNotice(null)
  }

  async function handleSelfieConfirm(anchors: BodyAnchors) {
    setSavingAvatar(true)
    try {
      if (recalibrating && avatar) {
        await updateAvatarAnchors(avatar, anchors)
        setRecalibrating(false)
      } else if (pendingSelfie) {
        const id = await addAvatar(pendingSelfie, anchors)
        if (id) setAvatarId(id)
        setPendingSelfie(null)
      }
    } finally {
      setSavingAvatar(false)
    }
  }

  async function openGarmentDraft(file: File) {
    setPreparing(true)
    try {
      setGarmentDraft(await prepareGarment(file))
      setGarmentBack(null)
    } catch {
      setNotice('图片处理失败，请重试')
    } finally {
      setPreparing(false)
    }
  }

  async function handleGarmentSave(meta: ItemMeta) {
    if (!garmentDraft) return
    const id = await addItem(
      {
        imageBlob: garmentDraft.imageBlob,
        cutoutBlob: garmentDraft.cutoutBlob,
        backFile: garmentBack ?? undefined,
      },
      meta,
    )
    if (id) {
      setSelection((prev) => ({ ...prev, [meta.category]: id }))
      setGarmentDraft(null)
      setGarmentBack(null)
      setNotice('已加入衣橱并试穿')
    }
  }

  async function runCloudTryOn() {
    if (!avatar || !settings.cloudTryOn || selectedItems.length === 0) return
    setCloudBusy(true)
    setCloudError(null)
    try {
      const blob = await cloudTryOn({
        config: settings.cloudTryOn,
        selfie: avatar.imageBlob,
        garments: selectedItems.map((item) => ({
          label: `${categoryLabel(item.category)}${item.note ? `（${item.note}）` : ''}`,
          blob: item.cutoutBlob ?? item.imageBlob,
        })),
        side,
      })
      setCloudResult(blob)
    } catch (err) {
      setCloudError(err instanceof Error ? err.message : '云端生成失败')
    } finally {
      setCloudBusy(false)
    }
  }

  const tuningItem = tuning ? selectedItems.find((i) => i.category === tuning) : undefined
  const tuningFit = tuningItem
    ? fits[tuningItem.id] ?? tuningItem.fit ?? DEFAULT_FIT
    : DEFAULT_FIT

  function updateFit(patch: Partial<FitTransform>) {
    if (!tuningItem) return
    setFits((prev) => ({
      ...prev,
      [tuningItem.id]: { ...tuningFit, ...patch },
    }))
  }

  return (
    <section aria-label="试穿" className="tryon-page">
      <header className="page-header">
        <h1>试穿</h1>
        <button
          type="button"
          className="btn-primary btn-add"
          onClick={() => selfieRef.current?.click()}
        >
          {avatars.length === 0 ? '上传自拍' : '换自拍'}
        </button>
        <input
          ref={selfieRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (file) setPendingSelfie(file)
          }}
        />
      </header>

      {avatars.length === 0 ? (
        <p className="empty-hint">
          先上传一张正面全身自拍，点四个位置标一下身体，之后换衣服就不用再标了。
        </p>
      ) : (
        <div className="pick-row" aria-label="自拍">
          {avatars.map((a) => (
            <AvatarThumb
              key={a.id}
              avatar={a}
              active={a.id === avatar?.id}
              onClick={() => setAvatarId(a.id)}
            />
          ))}
        </div>
      )}

      {avatar ? (
        <div className="tryon-avatar-actions">
          <button
            type="button"
            className="btn-text"
            onClick={() => setRecalibrating(true)}
          >
            重新标定身体
          </button>
          <button
            type="button"
            className="btn-text"
            onClick={() => {
              if (!confirm('删除这张自拍？')) return
              void removeAvatar(avatar.id).then(() => setAvatarId(null))
            }}
          >
            删除这张自拍
          </button>
        </div>
      ) : null}

      {avatar ? (
        <>
          <div className="chip-row tryon-side">
            {(['front', 'back'] as GarmentSide[]).map((s) => (
              <button
                key={s}
                type="button"
                className={side === s ? 'chip is-active' : 'chip'}
                onClick={() => setSide(s)}
              >
                {s === 'front' ? '正面' : '背面'}
              </button>
            ))}
          </div>

          <div className="tryon-stage">
            {shownUrl ? (
              <img className="tryon-result" src={shownUrl} alt="试穿效果" />
            ) : avatarUrl ? (
              <img className="tryon-result tryon-result--plain" src={avatarUrl} alt="自拍" />
            ) : null}
            {composing ? <span className="tryon-badge">合成中…</span> : null}
            {cloudResult ? <span className="tryon-badge">云端生成</span> : null}
          </div>

          {selectedItems.length === 0 ? (
            <p className="empty-hint">下面挑几件衣服，会直接贴到这张自拍上</p>
          ) : null}

          {missingBackSides.length > 0 ? (
            <p className="editor-notice">
              {missingBackSides.map((i) => categoryLabel(i.category)).join('、')}
              没有背面图，先用正面图代替
            </p>
          ) : null}

          {composeError ? (
            <p className="banner-error" role="alert">
              {composeError}
            </p>
          ) : null}

          <div className="tryon-actions">
            <button
              type="button"
              className="btn-primary"
              disabled={!shownBlob}
              onClick={() => shownBlob && downloadBlob(shownBlob, tryOnFilename())}
            >
              保存图片
            </button>
            <button
              type="button"
              className="btn-text"
              disabled={selectedItems.length === 0}
              onClick={() => {
                void saveOutfit(selection).then(() => setNotice('已收藏这套'))
              }}
            >
              收藏这套
            </button>
            {cloudResult ? (
              <button
                type="button"
                className="btn-text"
                onClick={() => setCloudResult(null)}
              >
                看本机预览
              </button>
            ) : null}
          </div>

          {cloudEnabled ? (
            <div className="tryon-cloud">
              <button
                type="button"
                className="btn-primary"
                disabled={cloudBusy || selectedItems.length === 0}
                onClick={() => void runCloudTryOn()}
              >
                {cloudBusy ? '云端生成中…' : '云端高保真试穿'}
              </button>
              <p className="tryon-cloud-note">
                会把这张自拍和所选衣服上传到你自己配置的服务生成，照片会离开本机。
              </p>
              {cloudError ? (
                <p className="banner-error" role="alert">
                  {cloudError}
                </p>
              ) : null}
            </div>
          ) : null}

          {notice ? <p className="editor-notice">{notice}</p> : null}
        </>
      ) : null}

      <div className="tryon-picker">
        <div className="tryon-picker-head">
          <h2>挑衣服</h2>
          <button
            type="button"
            className="btn-text"
            disabled={preparing}
            onClick={() => garmentRef.current?.click()}
          >
            {preparing ? '处理中…' : '上传衣服图'}
          </button>
          <input
            ref={garmentRef}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              if (file) void openGarmentDraft(file)
            }}
          />
        </div>

        {items.length === 0 ? (
          <p className="empty-hint">衣橱还是空的，点「上传衣服图」加一件</p>
        ) : (
          CATEGORIES.map((category) => {
            const pool = items.filter((i) => i.category === category)
            if (pool.length === 0) return null
            return (
              <div key={category} className="tryon-picker-group">
                <span className="tryon-picker-label">{categoryLabel(category)}</span>
                <div className="pick-row">
                  {pool.map((item) => (
                    <ItemThumb
                      key={item.id}
                      item={item}
                      active={selection[category] === item.id}
                      onClick={() => toggleItem(category, item.id)}
                    />
                  ))}
                </div>
              </div>
            )
          })
        )}
      </div>

      {selectedItems.length > 0 ? (
        <div className="tryon-tune">
          <h2>贴合微调</h2>
          <div className="chip-row">
            {selectedItems.map((item) => (
              <button
                key={item.id}
                type="button"
                className={tuning === item.category ? 'chip is-active' : 'chip'}
                onClick={() =>
                  setTuning((prev) => (prev === item.category ? null : item.category))
                }
              >
                {categoryLabel(item.category)}
              </button>
            ))}
          </div>

          {tuningItem ? (
            <>
              <label className="tune-row">
                <span>大小</span>
                <input
                  type="range"
                  min={0.6}
                  max={1.6}
                  step={0.02}
                  value={tuningFit.scale}
                  onChange={(e) => updateFit({ scale: Number(e.target.value) })}
                />
              </label>
              <label className="tune-row">
                <span>左右</span>
                <input
                  type="range"
                  min={-0.25}
                  max={0.25}
                  step={0.01}
                  value={tuningFit.offsetX}
                  onChange={(e) => updateFit({ offsetX: Number(e.target.value) })}
                />
              </label>
              <label className="tune-row">
                <span>上下</span>
                <input
                  type="range"
                  min={-0.3}
                  max={0.3}
                  step={0.01}
                  value={tuningFit.offsetY}
                  onChange={(e) => updateFit({ offsetY: Number(e.target.value) })}
                />
              </label>
              <div className="tryon-actions">
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => {
                    void saveFit(tuningItem.id, tuningFit).then(() =>
                      setNotice('这件衣服的贴合参数已记住'),
                    )
                  }}
                >
                  记住这件的贴合
                </button>
                <button
                  type="button"
                  className="btn-text"
                  onClick={() => updateFit(DEFAULT_FIT)}
                >
                  恢复自动
                </button>
              </div>
            </>
          ) : (
            <p className="empty-hint">点上面的品类，可以调大小和位置</p>
          )}
        </div>
      ) : null}

      {(pendingSelfie && pendingSelfieUrl) || (recalibrating && avatar && avatarUrl) ? (
        <AvatarCalibrator
          imageUrl={(recalibrating ? avatarUrl : pendingSelfieUrl) as string}
          initial={recalibrating ? avatar?.anchors : undefined}
          saving={savingAvatar}
          onConfirm={(anchors) => void handleSelfieConfirm(anchors)}
          onCancel={() => {
            setPendingSelfie(null)
            setRecalibrating(false)
          }}
        />
      ) : null}

      {garmentDraft ? (
        <ItemEditor
          title="加入衣橱并试穿"
          initial={{
            category: 'top',
            seasons: [],
            colors: garmentDraft.suggestedColors,
          }}
          previewUrl={garmentFrontUrl}
          cutoutUrl={garmentCutoutUrl}
          notice={garmentDraft.warning ?? '已自动去背景，可加一张背面图看背面效果'}
          backPreviewUrl={garmentBackUrl}
          onPickBack={(file) => setGarmentBack(file)}
          onSave={handleGarmentSave}
          onCancel={() => {
            setGarmentDraft(null)
            setGarmentBack(null)
          }}
        />
      ) : null}
    </section>
  )
}
