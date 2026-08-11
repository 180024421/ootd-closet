import { clearAllItems, putSettings } from '../db/closetDb'
import type { AppSettings } from '../types'

type Props = {
  settings: AppSettings
  onSettingsChange: (next: AppSettings) => void
  refresh: () => Promise<void>
}

export default function MePage({ settings, onSettingsChange, refresh }: Props) {
  async function handleWatermarkToggle(checked: boolean) {
    const next: AppSettings = { ...settings, showWatermark: checked }
    await putSettings(next)
    onSettingsChange(next)
  }

  async function handleClear() {
    if (!confirm('确定清空所有衣服？不可恢复')) return
    await clearAllItems()
    await refresh()
  }

  return (
    <section aria-label="我的" className="me-page">
      <header className="page-header">
        <h1>我的</h1>
      </header>

      <div className="me-about">
        <h2 className="me-about-title">OOTD Closet</h2>
        <p>
          本地衣橱 + 随机今日穿搭 + 竖版分享卡。照片与标签保存在本机，不上云；第一版不含完整备份。
        </p>
      </div>

      <label className="me-row">
        <span>显示水印</span>
        <input
          type="checkbox"
          checked={settings.showWatermark}
          onChange={(e) => void handleWatermarkToggle(e.target.checked)}
        />
      </label>

      <button type="button" className="btn-danger me-clear-btn" onClick={() => void handleClear()}>
        清空衣橱
      </button>
    </section>
  )
}
