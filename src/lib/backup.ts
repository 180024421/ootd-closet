import {
  clearAllAvatars,
  clearAllItems,
  clearAllOutfits,
  listAvatars,
  listItems,
  listOutfits,
  getSettings,
  putAvatar,
  putItem,
  putOutfit,
  putSettings,
} from '../db/closetDb'
import { downloadBlob } from './download'
import type {
  AppSettings,
  Avatar,
  ClosetItem,
  GarmentView,
  Outfit,
} from '../types'

export const BACKUP_APP = 'ootd-closet'
export const BACKUP_VERSION = 2

type Encoded = string

interface EncodedGarmentView {
  imageBlob: Encoded
  cutoutBlob?: Encoded
  anchors?: GarmentView['anchors']
}

type EncodedItem = Omit<ClosetItem, 'imageBlob' | 'cutoutBlob' | 'back'> & {
  imageBlob: Encoded
  cutoutBlob?: Encoded
  back?: EncodedGarmentView
}

type EncodedAvatar = Omit<Avatar, 'imageBlob'> & { imageBlob: Encoded }

export interface BackupFile {
  app: typeof BACKUP_APP
  version: number
  exportedAt: number
  items: EncodedItem[]
  avatars: EncodedAvatar[]
  outfits: Outfit[]
  settings: AppSettings
}

export type ImportMode = 'merge' | 'replace'

export interface BackupCounts {
  items: number
  avatars: number
  outfits: number
}

/** 备份文件不带云端密钥，方便直接发给自己另一台设备 */
export function sanitizeSettingsForExport(settings: AppSettings): AppSettings {
  if (!settings.cloudTryOn) return { ...settings }
  const { apiKey: _apiKey, ...rest } = settings.cloudTryOn
  return { ...settings, cloudTryOn: { ...rest, apiKey: '' } }
}

export function backupFilename(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `ootd-backup-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}.json`
}

export function countBackup(backup: BackupFile): BackupCounts {
  return {
    items: backup.items.length,
    avatars: backup.avatars.length,
    outfits: backup.outfits.length,
  }
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('图片读取失败'))
    reader.readAsDataURL(blob)
  })
}

export function dataUrlToBlob(dataUrl: string): Blob {
  const match = /^data:([^;,]*)(;base64)?,(.*)$/s.exec(dataUrl)
  if (!match) throw new Error('图片数据损坏')
  const [, mime, base64, payload] = match
  if (!base64) {
    return new Blob([decodeURIComponent(payload)], { type: mime || 'image/jpeg' })
  }
  const binary = atob(payload)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i)
  return new Blob([bytes], { type: mime || 'image/jpeg' })
}

export type Encoder = (blob: Blob) => Promise<string>
export type Decoder = (data: string) => Blob

export async function buildBackup(
  data: {
    items: ClosetItem[]
    avatars: Avatar[]
    outfits: Outfit[]
    settings: AppSettings
  },
  encode: Encoder = blobToDataUrl,
  now = Date.now(),
): Promise<BackupFile> {
  const items: EncodedItem[] = []
  for (const item of data.items) {
    const { imageBlob, cutoutBlob, back, ...rest } = item
    items.push({
      ...rest,
      imageBlob: await encode(imageBlob),
      cutoutBlob: cutoutBlob ? await encode(cutoutBlob) : undefined,
      back: back
        ? {
            anchors: back.anchors,
            imageBlob: await encode(back.imageBlob),
            cutoutBlob: back.cutoutBlob ? await encode(back.cutoutBlob) : undefined,
          }
        : undefined,
    })
  }

  const avatars: EncodedAvatar[] = []
  for (const avatar of data.avatars) {
    const { imageBlob, ...rest } = avatar
    avatars.push({ ...rest, imageBlob: await encode(imageBlob) })
  }

  return {
    app: BACKUP_APP,
    version: BACKUP_VERSION,
    exportedAt: now,
    items,
    avatars,
    outfits: data.outfits,
    settings: sanitizeSettingsForExport(data.settings),
  }
}

export function parseBackup(text: string): BackupFile {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    throw new Error('不是有效的备份文件')
  }
  const backup = raw as Partial<BackupFile>
  if (!backup || backup.app !== BACKUP_APP) {
    throw new Error('不是 OOTD Closet 的备份文件')
  }
  if (typeof backup.version !== 'number' || backup.version > BACKUP_VERSION) {
    throw new Error('备份文件来自更新的版本，请先升级应用')
  }
  return {
    app: BACKUP_APP,
    version: backup.version,
    exportedAt: backup.exportedAt ?? 0,
    items: backup.items ?? [],
    avatars: backup.avatars ?? [],
    outfits: backup.outfits ?? [],
    settings: backup.settings ?? { showWatermark: true },
  }
}

export function decodeBackup(
  backup: BackupFile,
  decode: Decoder = dataUrlToBlob,
): { items: ClosetItem[]; avatars: Avatar[]; outfits: Outfit[] } {
  return {
    items: backup.items.map((item) => {
      const { imageBlob, cutoutBlob, back, ...rest } = item
      return {
        ...rest,
        imageBlob: decode(imageBlob),
        cutoutBlob: cutoutBlob ? decode(cutoutBlob) : undefined,
        back: back
          ? {
              anchors: back.anchors,
              imageBlob: decode(back.imageBlob),
              cutoutBlob: back.cutoutBlob ? decode(back.cutoutBlob) : undefined,
            }
          : undefined,
      }
    }),
    avatars: backup.avatars.map((avatar) => ({
      ...avatar,
      imageBlob: decode(avatar.imageBlob),
    })),
    outfits: backup.outfits,
  }
}

export async function exportBackupFile(): Promise<BackupCounts> {
  const [items, avatars, outfits, settings] = await Promise.all([
    listItems(),
    listAvatars(),
    listOutfits(),
    getSettings(),
  ])
  const backup = await buildBackup({ items, avatars, outfits, settings })
  const blob = new Blob([JSON.stringify(backup)], { type: 'application/json' })
  downloadBlob(blob, backupFilename())
  return countBackup(backup)
}

/**
 * 导入备份。`replace` 会先清空本机衣橱/自拍/搭配；
 * `merge` 按 id 覆盖同名记录，其余保留。云端密钥不随备份还原。
 */
export async function importBackupFile(
  text: string,
  mode: ImportMode,
): Promise<BackupCounts> {
  const backup = parseBackup(text)
  const { items, avatars, outfits } = decodeBackup(backup)

  if (mode === 'replace') {
    await Promise.all([clearAllItems(), clearAllAvatars(), clearAllOutfits()])
  }
  for (const item of items) await putItem(item)
  for (const avatar of avatars) await putAvatar(avatar)
  for (const outfit of outfits) await putOutfit(outfit)

  const current = await getSettings()
  await putSettings({
    ...backup.settings,
    cloudTryOn: current.cloudTryOn,
  })

  return countBackup(backup)
}
