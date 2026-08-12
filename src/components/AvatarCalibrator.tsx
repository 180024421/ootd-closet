import { useState, type MouseEvent } from 'react'
import { isBodyAnchorsComplete } from '../lib/tryon/geometry'
import type { BodyAnchors, NormPoint } from '../types'

type StepKey = 'shoulderL' | 'shoulderR' | 'hip' | 'ankle'

const STEPS: { key: StepKey; label: string; hint: string }[] = [
  { key: 'shoulderL', label: '左肩', hint: '点你照片里左边那个肩膀的肩头' },
  { key: 'shoulderR', label: '右肩', hint: '点右边肩膀的肩头' },
  { key: 'hip', label: '腰胯', hint: '点腰胯位置，裤子/裙子的腰线' },
  { key: 'ankle', label: '脚踝', hint: '点脚踝，鞋子会踩在这条线上' },
]

type Marks = Partial<Record<StepKey, NormPoint>>

function toAnchors(marks: Marks): BodyAnchors | null {
  const { shoulderL, shoulderR, hip, ankle } = marks
  if (!shoulderL || !shoulderR || !hip || !ankle) return null
  const anchors: BodyAnchors = { shoulderL, shoulderR, hip, ankleY: ankle.y }
  return isBodyAnchorsComplete(anchors) ? anchors : null
}

function fromAnchors(anchors?: BodyAnchors): Marks {
  if (!anchors) return {}
  return {
    shoulderL: anchors.shoulderL,
    shoulderR: anchors.shoulderR,
    hip: anchors.hip,
    ankle: { x: anchors.hip.x, y: anchors.ankleY },
  }
}

type Props = {
  imageUrl: string
  initial?: BodyAnchors
  saving?: boolean
  onConfirm: (anchors: BodyAnchors) => void
  onCancel: () => void
}

/**
 * 在自拍上点四个点定位身体。标定一次就存下来，之后换衣服不用再点。
 */
export default function AvatarCalibrator({
  imageUrl,
  initial,
  saving = false,
  onConfirm,
  onCancel,
}: Props) {
  const [marks, setMarks] = useState<Marks>(() => fromAnchors(initial))
  const [step, setStep] = useState(0)

  const current = STEPS[Math.min(step, STEPS.length - 1)]
  const anchors = toAnchors(marks)

  function handleImageClick(e: MouseEvent<HTMLImageElement>) {
    const rect = e.currentTarget.getBoundingClientRect()
    if (rect.width === 0 || rect.height === 0) return
    const point: NormPoint = {
      x: Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)),
      y: Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height)),
    }
    setMarks((prev) => ({ ...prev, [current.key]: point }))
    setStep((prev) => Math.min(prev + 1, STEPS.length - 1))
  }

  return (
    <div className="modal-backdrop" role="presentation" onClick={onCancel}>
      <div
        className="modal-sheet calibrator"
        role="dialog"
        aria-modal="true"
        aria-label="标定身体位置"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="modal-header">
          <h2>标定身体位置</h2>
          <button type="button" className="btn-text" onClick={onCancel}>
            取消
          </button>
        </header>

        <p className="calibrator-hint">
          正在标 <strong>{current.label}</strong>：{current.hint}
        </p>

        <div className="calibrator-stage">
          <img
            className="calibrator-img"
            src={imageUrl}
            alt="待标定的自拍"
            onClick={handleImageClick}
          />
          {STEPS.map((s, index) => {
            const point = marks[s.key]
            if (!point) return null
            return (
              <span
                key={s.key}
                className="calibrator-dot"
                style={{ left: `${point.x * 100}%`, top: `${point.y * 100}%` }}
              >
                {index + 1}
              </span>
            )
          })}
        </div>

        <div className="chip-row calibrator-steps">
          {STEPS.map((s, index) => (
            <button
              key={s.key}
              type="button"
              className={index === step ? 'chip is-active' : 'chip'}
              onClick={() => setStep(index)}
            >
              {marks[s.key] ? `${s.label} ✓` : s.label}
            </button>
          ))}
        </div>

        <div className="modal-actions">
          <button
            type="button"
            className="btn-text"
            onClick={() => {
              setMarks({})
              setStep(0)
            }}
          >
            全部重标
          </button>
          <button
            type="button"
            className="btn-primary"
            disabled={!anchors || saving}
            onClick={() => anchors && onConfirm(anchors)}
          >
            {saving ? '保存中…' : '完成'}
          </button>
        </div>
      </div>
    </div>
  )
}
