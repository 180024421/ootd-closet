import { openDB, type IDBPDatabase } from 'idb'
import type { AppSettings, Avatar, ClosetItem, Outfit } from '../types'

const DB_NAME = 'ootd-closet'
const DB_VERSION = 2
const SETTINGS_KEY = 'app'

interface StoredSettings extends AppSettings {
  key: string
}

let dbPromise: Promise<IDBPDatabase> | undefined

export async function openClosetDb(): Promise<IDBPDatabase> {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('items')) {
          db.createObjectStore('items', { keyPath: 'id' })
        }
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings', { keyPath: 'key' })
        }
        if (!db.objectStoreNames.contains('avatars')) {
          db.createObjectStore('avatars', { keyPath: 'id' })
        }
        if (!db.objectStoreNames.contains('outfits')) {
          db.createObjectStore('outfits', { keyPath: 'id' })
        }
      },
    })
  }
  return dbPromise
}

export async function listItems(): Promise<ClosetItem[]> {
  const db = await openClosetDb()
  return db.getAll('items')
}

export async function getItem(id: string): Promise<ClosetItem | undefined> {
  const db = await openClosetDb()
  return db.get('items', id)
}

export async function putItem(item: ClosetItem): Promise<void> {
  const db = await openClosetDb()
  await db.put('items', item)
}

export async function deleteItem(id: string): Promise<void> {
  const db = await openClosetDb()
  await db.delete('items', id)
}

export async function clearAllItems(): Promise<void> {
  const db = await openClosetDb()
  await db.clear('items')
}

export async function listAvatars(): Promise<Avatar[]> {
  const db = await openClosetDb()
  return db.getAll('avatars')
}

export async function putAvatar(avatar: Avatar): Promise<void> {
  const db = await openClosetDb()
  await db.put('avatars', avatar)
}

export async function deleteAvatar(id: string): Promise<void> {
  const db = await openClosetDb()
  await db.delete('avatars', id)
}

export async function clearAllAvatars(): Promise<void> {
  const db = await openClosetDb()
  await db.clear('avatars')
}

export async function listOutfits(): Promise<Outfit[]> {
  const db = await openClosetDb()
  return db.getAll('outfits')
}

export async function putOutfit(outfit: Outfit): Promise<void> {
  const db = await openClosetDb()
  await db.put('outfits', outfit)
}

export async function deleteOutfit(id: string): Promise<void> {
  const db = await openClosetDb()
  await db.delete('outfits', id)
}

export async function clearAllOutfits(): Promise<void> {
  const db = await openClosetDb()
  await db.clear('outfits')
}

export async function getSettings(): Promise<AppSettings> {
  const db = await openClosetDb()
  const stored = await db.get('settings', SETTINGS_KEY) as StoredSettings | undefined
  if (!stored) {
    return { showWatermark: true }
  }
  const { key: _, ...settings } = stored
  return settings
}

export async function putSettings(s: AppSettings): Promise<void> {
  const db = await openClosetDb()
  await db.put('settings', { key: SETTINGS_KEY, ...s })
}
