import { expect, test } from 'vitest'
import type { AppSettings, Avatar, ClosetItem, Outfit } from '../types'
import {
  backupFilename,
  buildBackup,
  countBackup,
  dataUrlToBlob,
  decodeBackup,
  parseBackup,
  sanitizeSettingsForExport,
} from './backup'

const encode = async (blob: Blob) => `blob:${blob.size}`
const decode = (data: string) => new Blob([data])

const item: ClosetItem = {
  id: 'i1',
  createdAt: 10,
  imageBlob: new Blob(['front']),
  category: 'top',
  seasons: ['summer'],
  colors: ['white'],
  cutoutBlob: new Blob(['cut']),
  back: { imageBlob: new Blob(['back']) },
}

const avatar: Avatar = {
  id: 'a1',
  createdAt: 20,
  imageBlob: new Blob(['selfie']),
  anchors: {
    shoulderL: { x: 0.3, y: 0.2 },
    shoulderR: { x: 0.7, y: 0.2 },
    hip: { x: 0.5, y: 0.55 },
    ankleY: 0.95,
  },
}

const outfit: Outfit = {
  id: 'o1',
  createdAt: 30,
  itemIds: { top: 'i1' },
  wornDates: ['2026-08-12'],
}

const settings: AppSettings = {
  showWatermark: true,
  cloudTryOn: { provider: 'gemini', apiKey: 'secret-key' },
}

test('export strips the cloud api key', () => {
  expect(sanitizeSettingsForExport(settings).cloudTryOn?.apiKey).toBe('')
  expect(settings.cloudTryOn?.apiKey).toBe('secret-key')
})

test('export keeps settings without cloud config untouched', () => {
  expect(sanitizeSettingsForExport({ showWatermark: false })).toEqual({
    showWatermark: false,
  })
})

test('backup encodes every image and counts entities', async () => {
  const backup = await buildBackup(
    { items: [item], avatars: [avatar], outfits: [outfit], settings },
    encode,
    123,
  )
  expect(backup.exportedAt).toBe(123)
  expect(backup.items[0].imageBlob).toBe('blob:5')
  expect(backup.items[0].cutoutBlob).toBe('blob:3')
  expect(backup.items[0].back?.imageBlob).toBe('blob:4')
  expect(backup.avatars[0].imageBlob).toBe('blob:6')
  expect(countBackup(backup)).toEqual({ items: 1, avatars: 1, outfits: 1 })
})

test('backup survives a json round trip', async () => {
  const backup = await buildBackup(
    { items: [item], avatars: [avatar], outfits: [outfit], settings },
    encode,
  )
  const restored = decodeBackup(parseBackup(JSON.stringify(backup)), decode)
  expect(restored.items[0].id).toBe('i1')
  expect(restored.items[0].imageBlob).toBeInstanceOf(Blob)
  expect(restored.items[0].back?.imageBlob).toBeInstanceOf(Blob)
  expect(restored.avatars[0].anchors.ankleY).toBe(0.95)
  expect(restored.outfits[0].wornDates).toEqual(['2026-08-12'])
})

test('rejects files from other apps or newer versions', () => {
  expect(() => parseBackup('not json')).toThrow('不是有效的备份文件')
  expect(() => parseBackup('{"app":"other"}')).toThrow('OOTD Closet')
  expect(() => parseBackup('{"app":"ootd-closet","version":99}')).toThrow('更新的版本')
})

test('tolerates a backup missing optional sections', () => {
  const backup = parseBackup('{"app":"ootd-closet","version":2,"items":[]}')
  expect(countBackup(backup)).toEqual({ items: 0, avatars: 0, outfits: 0 })
})

test('decodes base64 data urls', () => {
  const blob = dataUrlToBlob('data:image/png;base64,aGk=')
  expect(blob.type).toBe('image/png')
  expect(blob.size).toBe(2)
})

test('rejects broken data urls', () => {
  expect(() => dataUrlToBlob('nope')).toThrow('图片数据损坏')
})

test('filename carries the date', () => {
  expect(backupFilename(new Date(2026, 7, 12))).toBe('ootd-backup-20260812.json')
})
