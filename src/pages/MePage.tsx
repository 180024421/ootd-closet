import { useRef, useState } from 'react'
import { clearAllItems, getSettings, putSettings } from '../db/closetDb'
import { exportBackupFile, importBackupFile, type ImportMode } from '../lib/backup'
import { DEFAULT_GEMINI_MODEL, isCloudTryOnEnabled } from '../lib/tryon/cloud'
import type { AppSettings } from '../types'

type Props = {
  settings: AppSettings
  onSettingsChange: (next: AppSettings) => void
  refresh: () => Promise<void>
}

export default function MePage({ settings, onSettingsChange, refresh }: Props) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [backupMsg, setBackupMsg] = useState<string | null>(null)
  const [backupError, setBackupError] = useState<string | null>(null)
  const [apiKey, setApiKey] = useState(settings.cloudTryOn?.apiKey ?? '')
  const [model, setModel] = useState(settings.cloudTryOn?.model ?? '')
  const [cloudMsg, setCloudMsg] = useState<string | null>(null)

  async function persist(next: AppSettings) {
    await putSettings(next)
    onSettingsChange(next)
  }

  async function handleWatermarkToggle(checked: boolean) {
    await persist({ ...settings, showWatermark: checked })
  }

  async function handleSaveCloud() {
    const trimmed = apiKey.trim()
    await persist({
      ...settings,
      cloudTryOn: trimmed
        ? { provider: 'gemini', apiKey: trimmed, model: model.trim() || undefined }
        : undefined,
    })
    setCloudMsg(trimmed ? '已保存，试穿页会出现云端按钮' : '已清空，云端试穿入口已隐藏')
  }

  async function handleExport() {
    setBusy(true)
    setBackupError(null)
    setBackupMsg(null)
    try {
      const counts = await exportBackupFile()
      setBackupMsg(
        `已导出 ${counts.items} 件单品、${counts.avatars} 张自拍、${counts.outfits} 套搭配`,
      )
    } catch (err) {
      setBackupError(err instanceof Error ? err.message : '导出失败')
    } finally {
      setBusy(false)
    }
  }

  async function handleImport(file: File) {
    const mode: ImportMode = confirm(
      '点「确定」覆盖本机数据（先清空再导入），点「取消」按 id 合并。',
    )
      ? 'replace'
      : 'merge'

    setBusy(true)
    setBackupError(null)
    setBackupMsg(null)
    try {
      const counts = await importBackupFile(await file.text(), mode)
      await refresh()
      // 备份里带着水印开关和默认自拍，不同步上去要等下次启动才生效
      onSettingsChange(await getSettings())
      setBackupMsg(
        `已导入 ${counts.items} 件单品、${counts.avatars} 张自拍、${counts.outfits} 套搭配`,
      )
    } catch (err) {
      setBackupError(err instanceof Error ? err.message : '导入失败')
    } finally {
      setBusy(false)
    }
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
          本地衣橱 + 随机今日穿搭 + 贴图试穿 + 竖版分享卡。照片与标签默认只存在本机；
          只有你自己填了云端 Key 并主动点云端试穿时，照片才会离开这台设备。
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

      <div className="me-block">
        <h2 className="me-block-title">备份</h2>
        <p className="me-block-note">
          导出成一个 JSON 文件（含图片），换手机或清缓存前存一份。备份不含云端 Key。
        </p>
        <div className="me-block-actions">
          <button
            type="button"
            className="btn-primary"
            disabled={busy}
            onClick={() => void handleExport()}
          >
            {busy ? '处理中…' : '导出备份'}
          </button>
          <button
            type="button"
            className="btn-text"
            disabled={busy}
            onClick={() => fileRef.current?.click()}
          >
            导入备份
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              if (file) void handleImport(file)
            }}
          />
        </div>
        {backupMsg ? <p className="me-block-msg">{backupMsg}</p> : null}
        {backupError ? (
          <p className="banner-error" role="alert">
            {backupError}
          </p>
        ) : null}
      </div>

      <div className="me-block">
        <h2 className="me-block-title">云端高保真试穿（可选）</h2>
        <p className="me-block-note">
          本机试穿是贴图预览，看版型和配色够用。想要接近真实上身的效果，可以填自己的
          Gemini 图像模型 API Key；填了之后试穿页会多一个云端按钮，
          点它才会把自拍和衣服图上传。不填就完全离线。
        </p>
        <label className="me-field">
          <span>API Key</span>
          <input
            type="password"
            value={apiKey}
            placeholder="留空 = 不启用"
            autoComplete="off"
            onChange={(e) => setApiKey(e.target.value)}
          />
        </label>
        <label className="me-field">
          <span>模型（可选）</span>
          <input
            type="text"
            value={model}
            placeholder={DEFAULT_GEMINI_MODEL}
            onChange={(e) => setModel(e.target.value)}
          />
        </label>
        <div className="me-block-actions">
          <button
            type="button"
            className="btn-primary"
            onClick={() => void handleSaveCloud()}
          >
            保存
          </button>
          <span className="me-block-msg">
            {isCloudTryOnEnabled(settings.cloudTryOn) ? '当前：已启用' : '当前：未启用'}
          </span>
        </div>
        {cloudMsg ? <p className="me-block-msg">{cloudMsg}</p> : null}
      </div>

      <button
        type="button"
        className="btn-danger me-clear-btn"
        onClick={() => void handleClear()}
      >
        清空衣橱
      </button>
    </section>
  )
}
