# OOTD Closet v1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a local OOTD closet web app (PWA + Tauri) that stores clothing photos, filters by season/color, randomly picks an outfit, and exports a vertical share PNG.

**Architecture:** Single Vite React SPA; IndexedDB for items/settings; pure functions for compress/random/share; three tabs (衣橱 / 今日 / 我的). Same `dist` served as PWA and loaded by Tauri 2 WebView.

**Tech Stack:** Vite 6 + React 19 + TypeScript, `idb`, `vite-plugin-pwa`, `html-to-image`, Vitest + `fake-indexeddb`, Tauri 2.

## Global Constraints

- No accounts, cloud sync, AI, social, weather, or payments.
- Categories fixed: `top` | `bottom` | `shoes` | `outer`.
- Seasons: `spring` | `summer` | `autumn` | `winter` (multi).
- Colors: `black` | `white` | `beige` | `pink` | `blue` | `green` | `other` (multi).
- Compress images so longest edge ≈ 1200px before save.
- Share card ≈ 1080×1440 PNG; default caption「今日 OOTD」.
- Visual: soft mist-gray + haze-blue accent; no purple-gradient / cream-serif AI clichés.
- UI copy in Chinese-simplified.
- Spec: `docs/superpowers/specs/2026-08-11-ootd-closet-design.md`.
- Me tab v1: about + clear data only (no full backup).

## File Structure

| Path | Responsibility |
|------|----------------|
| `package.json` / `vite.config.ts` / `tsconfig*.json` / `index.html` | Tooling, PWA, Vitest |
| `src/main.tsx` / `src/App.tsx` | Boot + tab shell |
| `src/types.ts` | Shared domain types |
| `src/db/closetDb.ts` | IndexedDB open/CRUD |
| `src/lib/imageCompress.ts` | File → compressed Blob |
| `src/lib/randomOutfit.ts` | Filter + pick outfit |
| `src/lib/shareCard.ts` | DOM node → PNG download |
| `src/lib/labels.ts` | Enum → Chinese labels |
| `src/hooks/useCloset.ts` | Load/mutate items |
| `src/components/TabBar.tsx` | Bottom nav |
| `src/components/ItemCard.tsx` | Grid thumbnail |
| `src/components/ItemEditor.tsx` | Add/edit tags modal |
| `src/components/OutfitPreview.tsx` | Today outfit slots |
| `src/components/ShareCardView.tsx` | Offscreen/export card layout |
| `src/pages/ClosetPage.tsx` | 衣橱 |
| `src/pages/TodayPage.tsx` | 今日 |
| `src/pages/MePage.tsx` | 我的 |
| `src/styles/theme.css` | Tokens + layout |
| `public/icons/*` | PWA icons |
| `src-tauri/*` | Tauri 2 shell |
| `src/**/*.test.ts` | Unit tests next to libs |

---

### Task 1: Scaffold Vite React TS + Vitest + theme shell

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`, `index.html`, `src/main.tsx`, `src/App.tsx`, `src/styles/theme.css`, `src/vite-env.d.ts`
- Modify: `README.md` (dev commands)
- Test: `src/App.test.tsx` (smoke)

**Interfaces:**
- Consumes: none
- Produces: runnable `npm run dev` / `npm test`; App renders placeholder tabs

- [ ] **Step 1: Scaffold with npm create**

Run from `D:\project\ootd-closet` (keep existing `docs/` and `README.md`):

```powershell
npm create vite@latest . -- --template react-ts
npm install
npm install -D vitest @testing-library/react @testing-library/jest-dom jsdom
```

If create-vite refuses non-empty dir, manually add the same files Vite would generate, then `npm install`.

- [ ] **Step 2: Configure Vitest in `vite.config.ts`**

```ts
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test/setup.ts',
  },
})
```

Create `src/test/setup.ts`:

```ts
import '@testing-library/jest-dom/vitest'
```

Add to `package.json` scripts: `"test": "vitest run"`, `"test:watch": "vitest"`.

- [ ] **Step 3: Theme + App shell**

`src/styles/theme.css`:

```css
:root {
  --bg: #eef1f4;
  --surface: #f7f8fa;
  --text: #2a3140;
  --muted: #6b7385;
  --accent: #7a9bb8;
  --accent-soft: #d5e3ef;
  --radius: 16px;
  --font-display: "Nunito", "PingFang SC", "Microsoft YaHei", sans-serif;
  --font-body: "Nunito", "PingFang SC", "Microsoft YaHei", sans-serif;
}
* { box-sizing: border-box; }
body {
  margin: 0;
  font-family: var(--font-body);
  background: var(--bg);
  color: var(--text);
}
#root { min-height: 100dvh; }
.app-shell {
  max-width: 480px;
  margin: 0 auto;
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  background: var(--surface);
}
.app-main { flex: 1; padding: 16px 16px 80px; }
```

`src/App.tsx` — three placeholder panels + bottom labels 衣橱/今日/我的 (full TabBar in Task 4).

- [ ] **Step 4: Smoke test**

```tsx
// src/App.test.tsx
import { render, screen } from '@testing-library/react'
import App from './App'

test('shows tab labels', () => {
  render(<App />)
  expect(screen.getByText('衣橱')).toBeInTheDocument()
  expect(screen.getByText('今日')).toBeInTheDocument()
  expect(screen.getByText('我的')).toBeInTheDocument()
})
```

Run: `npm test`  
Expected: PASS

- [ ] **Step 5: Commit**

```powershell
git add -A
git commit -m "chore: scaffold Vite React TS with Vitest and theme"
```

---

### Task 2: Domain types + labels

**Files:**
- Create: `src/types.ts`, `src/lib/labels.ts`, `src/lib/labels.test.ts`

**Interfaces:**
- Consumes: none
- Produces:
  - `Category = 'top' | 'bottom' | 'shoes' | 'outer'`
  - `Season = 'spring' | 'summer' | 'autumn' | 'winter'`
  - `ColorTag = 'black' | 'white' | 'beige' | 'pink' | 'blue' | 'green' | 'other'`
  - `ClosetItem { id, createdAt, imageBlob, category, seasons, colors, note? }`
  - `AppSettings { defaultSeason?: Season; showWatermark: boolean }`
  - `categoryLabel(c)`, `seasonLabel(s)`, `colorLabel(c)` → Chinese strings

- [ ] **Step 1: Write failing label tests**

```ts
// src/lib/labels.test.ts
import { categoryLabel, seasonLabel, colorLabel } from './labels'

test('category labels', () => {
  expect(categoryLabel('top')).toBe('上装')
  expect(categoryLabel('bottom')).toBe('下装')
  expect(categoryLabel('shoes')).toBe('鞋')
  expect(categoryLabel('outer')).toBe('外套')
})

test('season and color labels', () => {
  expect(seasonLabel('spring')).toBe('春')
  expect(colorLabel('beige')).toBe('米')
})
```

Run: `npm test -- src/lib/labels.test.ts`  
Expected: FAIL (module missing)

- [ ] **Step 2: Implement `src/types.ts` and `src/lib/labels.ts`**

```ts
// src/types.ts
export type Category = 'top' | 'bottom' | 'shoes' | 'outer'
export type Season = 'spring' | 'summer' | 'autumn' | 'winter'
export type ColorTag =
  | 'black' | 'white' | 'beige' | 'pink' | 'blue' | 'green' | 'other'

export interface ClosetItem {
  id: string
  createdAt: number
  imageBlob: Blob
  category: Category
  seasons: Season[]
  colors: ColorTag[]
  note?: string
}

export interface AppSettings {
  defaultSeason?: Season
  showWatermark: boolean
}

export const CATEGORIES: Category[] = ['top', 'bottom', 'shoes', 'outer']
export const SEASONS: Season[] = ['spring', 'summer', 'autumn', 'winter']
export const COLORS: ColorTag[] = [
  'black', 'white', 'beige', 'pink', 'blue', 'green', 'other',
]
```

```ts
// src/lib/labels.ts
import type { Category, ColorTag, Season } from '../types'

export function categoryLabel(c: Category): string {
  const map = { top: '上装', bottom: '下装', shoes: '鞋', outer: '外套' }
  return map[c]
}

export function seasonLabel(s: Season): string {
  const map = { spring: '春', summer: '夏', autumn: '秋', winter: '冬' }
  return map[s]
}

export function colorLabel(c: ColorTag): string {
  const map = {
    black: '黑', white: '白', beige: '米', pink: '粉',
    blue: '蓝', green: '绿', other: '其他',
  }
  return map[c]
}
```

- [ ] **Step 3: Run tests**

Run: `npm test -- src/lib/labels.test.ts`  
Expected: PASS

- [ ] **Step 4: Commit**

```powershell
git add src/types.ts src/lib/labels.ts src/lib/labels.test.ts
git commit -m "feat: add closet domain types and Chinese labels"
```

---

### Task 3: IndexedDB closet store

**Files:**
- Create: `src/db/closetDb.ts`, `src/db/closetDb.test.ts`
- Modify: `package.json` (add `idb`, `fake-indexeddb`)

**Interfaces:**
- Consumes: `ClosetItem`, `AppSettings` from `src/types.ts`
- Produces:
  - `openClosetDb(): Promise<IDBPDatabase>`
  - `listItems(): Promise<ClosetItem[]>`
  - `getItem(id: string): Promise<ClosetItem | undefined>`
  - `putItem(item: ClosetItem): Promise<void>`
  - `deleteItem(id: string): Promise<void>`
  - `clearAllItems(): Promise<void>`
  - `getSettings(): Promise<AppSettings>`
  - `putSettings(s: AppSettings): Promise<void>`
  - DB name `ootd-closet`, version `1`, stores `items` (keyPath `id`), `settings` (keyPath `key`)

- [ ] **Step 1: Install deps**

```powershell
npm install idb
npm install -D fake-indexeddb
```

- [ ] **Step 2: Write failing DB tests**

```ts
// src/db/closetDb.test.ts
import 'fake-indexeddb/auto'
import { beforeEach, expect, test } from 'vitest'
import {
  clearAllItems, listItems, putItem, deleteItem, getSettings, putSettings,
} from './closetDb'

beforeEach(async () => {
  await clearAllItems()
  await putSettings({ showWatermark: true })
})

test('put and list items', async () => {
  const blob = new Blob(['x'], { type: 'image/jpeg' })
  await putItem({
    id: 'a1',
    createdAt: 1,
    imageBlob: blob,
    category: 'top',
    seasons: ['summer'],
    colors: ['white'],
  })
  const items = await listItems()
  expect(items).toHaveLength(1)
  expect(items[0].id).toBe('a1')
})

test('delete item', async () => {
  const blob = new Blob(['x'], { type: 'image/jpeg' })
  await putItem({
    id: 'a1', createdAt: 1, imageBlob: blob,
    category: 'top', seasons: ['summer'], colors: ['white'],
  })
  await deleteItem('a1')
  expect(await listItems()).toHaveLength(0)
})

test('settings roundtrip', async () => {
  await putSettings({ showWatermark: false, defaultSeason: 'autumn' })
  expect(await getSettings()).toEqual({
    showWatermark: false,
    defaultSeason: 'autumn',
  })
})
```

Run: `npm test -- src/db/closetDb.test.ts`  
Expected: FAIL

- [ ] **Step 3: Implement `src/db/closetDb.ts`**

Use `idb` `openDB` with upgrade creating `items` and `settings`. Store settings as `{ key: 'app', ...AppSettings }`. `clearAllItems` clears `items` only. `getSettings` returns `{ showWatermark: true }` if missing.

- [ ] **Step 4: Run tests**

Run: `npm test -- src/db/closetDb.test.ts`  
Expected: PASS

- [ ] **Step 5: Commit**

```powershell
git add package.json package-lock.json src/db
git commit -m "feat: IndexedDB closet item and settings store"
```

---

### Task 4: Image compress helper

**Files:**
- Create: `src/lib/imageCompress.ts`, `src/lib/imageCompress.test.ts`

**Interfaces:**
- Consumes: browser `createImageBitmap` / canvas
- Produces: `compressImage(file: File, maxEdge?: number): Promise<Blob>` — default `maxEdge = 1200`, output `image/jpeg` quality `0.85`. Rejects with `Error('图片处理失败')` on decode failure.

- [ ] **Step 1: Write tests with stubbed bitmap**

Prefer testing the scale math via an exported helper:

```ts
// in imageCompress.ts
export function computeTargetSize(
  width: number, height: number, maxEdge: number,
): { width: number; height: number } {
  const edge = Math.max(width, height)
  if (edge <= maxEdge) return { width, height }
  const scale = maxEdge / edge
  return {
    width: Math.round(width * scale),
    height: Math.round(height * scale),
  }
}
```

```ts
// src/lib/imageCompress.test.ts
import { computeTargetSize } from './imageCompress'

test('does not upscale small images', () => {
  expect(computeTargetSize(800, 600, 1200)).toEqual({ width: 800, height: 600 })
})

test('scales long edge to max', () => {
  expect(computeTargetSize(2400, 1200, 1200)).toEqual({ width: 1200, height: 600 })
})
```

- [ ] **Step 2: Implement compress using canvas `toBlob`**

`compressImage` loads file → bitmap → draw to canvas at `computeTargetSize` → `toBlob('image/jpeg', 0.85)`. If `toBlob` returns null, throw `Error('图片处理失败')`.

- [ ] **Step 3: Run tests**

Run: `npm test -- src/lib/imageCompress.test.ts`  
Expected: PASS

- [ ] **Step 4: Commit**

```powershell
git add src/lib/imageCompress.ts src/lib/imageCompress.test.ts
git commit -m "feat: compress clothing images to max edge 1200"
```

---

### Task 5: Random outfit picker

**Files:**
- Create: `src/lib/randomOutfit.ts`, `src/lib/randomOutfit.test.ts`

**Interfaces:**
- Consumes: `ClosetItem`, `Category`, `Season`, `ColorTag`
- Produces:
  - `OutfitFilters { seasons: Season[]; colors: ColorTag[] }` — empty array means “any”
  - `OutfitPick { slots: Partial<Record<Category, ClosetItem>>; missing: Category[]; empty: boolean }`
  - `filterItems(items, filters): ClosetItem[]` — item matches if (no season filter OR intersection) AND (no color filter OR intersection)
  - `pickOutfit(items, filters, random = Math.random): OutfitPick` — for each category in `['top','bottom','shoes','outer']`, if pool non-empty pick one; `outer` absence only adds to `missing`, never forces empty; `empty` true iff no top/bottom/shoes picked (all three missing)

- [ ] **Step 1: Write failing tests**

```ts
import { filterItems, pickOutfit } from './randomOutfit'
import type { ClosetItem } from '../types'

const item = (
  id: string, category: ClosetItem['category'],
  seasons: ClosetItem['seasons'], colors: ClosetItem['colors'],
): ClosetItem => ({
  id, createdAt: 1, imageBlob: new Blob(), category, seasons, colors,
})

test('filter by season intersection', () => {
  const items = [
    item('1', 'top', ['summer'], ['white']),
    item('2', 'top', ['winter'], ['black']),
  ]
  expect(filterItems(items, { seasons: ['summer'], colors: [] }).map(i => i.id))
    .toEqual(['1'])
})

test('picks one per available category', () => {
  const items = [
    item('t', 'top', ['summer'], ['white']),
    item('b', 'bottom', ['summer'], ['blue']),
    item('s', 'shoes', ['summer'], ['black']),
  ]
  const pick = pickOutfit(items, { seasons: [], colors: [] }, () => 0)
  expect(pick.slots.top?.id).toBe('t')
  expect(pick.slots.bottom?.id).toBe('b')
  expect(pick.slots.shoes?.id).toBe('s')
  expect(pick.empty).toBe(false)
})

test('empty when no core pieces', () => {
  const items = [item('o', 'outer', ['summer'], ['beige'])]
  const pick = pickOutfit(items, { seasons: [], colors: [] }, () => 0)
  expect(pick.empty).toBe(true)
  expect(pick.missing).toContain('top')
})
```

- [ ] **Step 2: Implement `randomOutfit.ts`**

Use `random()` to index `Math.floor(random() * pool.length)`.

- [ ] **Step 3: Run tests — Expected: PASS**

- [ ] **Step 4: Commit**

```powershell
git add src/lib/randomOutfit.ts src/lib/randomOutfit.test.ts
git commit -m "feat: filter and randomly pick outfit slots"
```

---

### Task 6: Closet tab UI (list / add / edit / delete)

**Files:**
- Create: `src/hooks/useCloset.ts`, `src/components/TabBar.tsx`, `src/components/ItemCard.tsx`, `src/components/ItemEditor.tsx`, `src/pages/ClosetPage.tsx`
- Modify: `src/App.tsx`, `src/styles/theme.css`

**Interfaces:**
- Consumes: `closetDb.*`, `compressImage`, labels
- Produces: working 衣橱 tab; `useCloset()` → `{ items, loading, error, refresh, addFromFile, updateMeta, remove }`

- [ ] **Step 1: Implement `useCloset`**

`addFromFile(file, meta)` → `compressImage` → `putItem` with `crypto.randomUUID()`; on compress error set `error` to「图片处理失败，请重试」and do not write. On QuotaExceededError set「存储空间不足，请删除一些单品」.

- [ ] **Step 2: ItemEditor modal**

Fields: category (required), seasons multi, colors multi, note optional. Save calls `updateMeta` or create path from ClosetPage after file pick.

- [ ] **Step 3: ClosetPage grid + add button**

File input `accept="image/*"`. Empty state：「还没有衣服，点右上角添加」.

- [ ] **Step 4: Wire App tabs with TabBar**

State `tab: 'closet' | 'today' | 'me'`. Today/Me still placeholders until later tasks.

- [ ] **Step 5: Manual check**

Run: `npm run dev` — add 2 photos, edit tags, delete one.  
Expected: list updates; refresh page data persists.

- [ ] **Step 6: Commit**

```powershell
git add src
git commit -m "feat: closet tab with add edit delete and tags"
```

---

### Task 7: Today tab (filter + random + missing hints)

**Files:**
- Create: `src/pages/TodayPage.tsx`, `src/components/OutfitPreview.tsx`
- Modify: `src/App.tsx`

**Interfaces:**
- Consumes: `useCloset`, `pickOutfit`, `OutfitFilters`, labels
- Produces: 今日 tab with season/color chips,「随机一套」「换一套」, preview slots, messages like「还没有下装哦」from `missing` via `categoryLabel`

- [ ] **Step 1: OutfitPreview**

Show image per filled slot in order top → bottom → shoes → outer. Show muted text for each `missing` category using `还没有${categoryLabel(c)}哦`.

- [ ] **Step 2: TodayPage logic**

- Filters default from `getSettings().defaultSeason` if set, else none.
- Disable primary button when `pickOutfit(...).empty` would be true for current filters (compute with a dry run or disable after click shows empty). Spec: disable when cannot form at least one core piece — implement `canPick(items, filters)` exported from `randomOutfit.ts` as `!pickOutfit(items, filters, () => 0).empty` using any item presence check: easier — `filterItems` then check some item has category in `top|bottom|shoes`.

Add to `randomOutfit.ts`:

```ts
export function canPickOutfit(items: ClosetItem[], filters: OutfitFilters): boolean {
  const filtered = filterItems(items, filters)
  return filtered.some(i => i.category === 'top' || i.category === 'bottom' || i.category === 'shoes')
}
```

Add test for `canPickOutfit` false when only outer exists.

- [ ] **Step 3: Wire into App**

- [ ] **Step 4: Manual check** — filter + random + 换一套 changes selection when ≥2 options.

- [ ] **Step 5: Commit**

```powershell
git add src
git commit -m "feat: today tab filters and random outfit"
```

---

### Task 8: Share card export

**Files:**
- Create: `src/components/ShareCardView.tsx`, `src/lib/shareCard.ts`, `src/lib/shareCard.test.ts`
- Modify: `src/pages/TodayPage.tsx`, `package.json` (`html-to-image`)

**Interfaces:**
- Consumes: outfit slots, caption string, `showWatermark` from settings
- Produces:
  - `ShareCardView` fixed layout `width: 1080px; height: 1440px` (scaled down in UI with CSS transform for preview; export at full size)
  - `downloadSharePng(node: HTMLElement, filename?: string): Promise<void>` using `toPng` then `<a download>`
  - Default caption「今日 OOTD」; editable input on Today page
  - Watermark text「OOTD Closet」bottom corner when `showWatermark`

- [ ] **Step 1: Install**

```powershell
npm install html-to-image
```

- [ ] **Step 2: Unit-test filename helper**

```ts
export function shareFilename(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `ootd-${d.getFullYear()}${p(d.getMonth()+1)}${p(d.getDate())}.png`
}
```

Test fixed date → `ootd-20260811.png`.

- [ ] **Step 3: Implement ShareCardView + downloadSharePng**

On failure show「生成分享卡失败，请重试」.

- [ ] **Step 4: TodayPage「生成分享卡」button** — requires non-empty outfit.

- [ ] **Step 5: Manual check** — PNG downloads ~3:4, shows pieces + caption.

- [ ] **Step 6: Commit**

```powershell
git add src package.json package-lock.json
git commit -m "feat: export vertical OOTD share card PNG"
```

---

### Task 9: Me page + clear data + watermark toggle

**Files:**
- Create: `src/pages/MePage.tsx`
- Modify: `src/App.tsx`, `src/db/closetDb.ts` if needed (`clearAllItems` already exists)

**Interfaces:**
- Consumes: `clearAllItems`, `getSettings`, `putSettings`, `useCloset.refresh`
- Produces: about blurb; toggle 显示水印; button 清空衣橱 with `confirm('确定清空所有衣服？不可恢复')`

- [ ] **Step 1: Implement MePage**

- [ ] **Step 2: Manual check** — clear empties closet; watermark toggle affects next share.

- [ ] **Step 3: Commit**

```powershell
git add src
git commit -m "feat: me page with clear data and watermark setting"
```

---

### Task 10: PWA offline

**Files:**
- Modify: `vite.config.ts`, `index.html`, `package.json`
- Create: `public/icons/icon-192.png`, `public/icons/icon-512.png` (simple solid haze-blue mark OK)

**Interfaces:**
- Consumes: build output
- Produces: installable PWA; precache app shell; IndexedDB data remains available offline

- [ ] **Step 1: Install plugin**

```powershell
npm install -D vite-plugin-pwa
```

- [ ] **Step 2: Configure**

```ts
import { VitePWA } from 'vite-plugin-pwa'

// plugins:
VitePWA({
  registerType: 'autoUpdate',
  includeAssets: ['icons/*.png'],
  manifest: {
    name: 'OOTD Closet',
    short_name: 'OOTD',
    description: '本地衣橱与今日穿搭',
    theme_color: '#7a9bb8',
    background_color: '#eef1f4',
    display: 'standalone',
    start_url: '/',
    icons: [
      { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
  },
  workbox: {
    globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
  },
})
```

- [ ] **Step 3: Build and smoke**

```powershell
npm run build
npm run preview
```

Expected: Application → Manifest valid; SW registered.

- [ ] **Step 4: Commit**

```powershell
git add -A
git commit -m "feat: add PWA manifest and service worker"
```

---

### Task 11: Tauri 2 Windows shell

**Files:**
- Create: `src-tauri/**` via `npm create tauri-app` / `cargo` + `@tauri-apps/cli`
- Modify: `package.json` scripts `"tauri": "tauri"`, `"desktop:dev": "tauri dev"`, `"desktop:build": "tauri build"`
- Modify: `README.md` with Windows prerequisites (Rust, WebView2)

**Interfaces:**
- Consumes: `vite` dev server / `dist`
- Produces: native window loading same UI; no extra native APIs required for v1

- [ ] **Step 1: Init Tauri**

```powershell
npm install -D @tauri-apps/cli
npx tauri init --ci --app-name "OOTD Closet" --window-title "OOTD Closet" --dev-url http://localhost:5173 --before-dev-command "npm run dev" --before-build-command "npm run build" --dist-dir ../dist
```

Adjust generated config if paths differ. Ensure `tauri.conf.json` productName `OOTD Closet`.

- [ ] **Step 2: Run desktop**

```powershell
npm run desktop:dev
```

Expected: window opens; closet CRUD works (WebView IndexedDB).

- [ ] **Step 3: README note**

Document: need Rust + VS Build Tools + WebView2; `npm run desktop:dev` / `desktop:build`.

- [ ] **Step 4: Commit**

```powershell
git add -A
git commit -m "feat: wrap app in Tauri 2 desktop shell"
```

---

### Task 12: README acceptance + push

**Files:**
- Modify: `README.md`

- [ ] **Step 1: Document**

Commands: `npm install`, `npm run dev`, `npm test`, `npm run build`, `npm run desktop:dev`. Link to design spec and plan. List v1 features vs non-goals.

- [ ] **Step 2: Full test suite**

```powershell
npm test
npm run build
```

Expected: all PASS; build succeeds.

- [ ] **Step 3: Push**

```powershell
git add README.md
git commit -m "docs: document runbook and v1 acceptance"
git push origin main
```

---

## Spec coverage check

| Spec requirement | Task |
|------------------|------|
| Add/browse/edit/delete items | 6 |
| Season/color tags | 2, 6 |
| Random outfit by category | 5, 7 |
| Skip empty slots +「还没有…哦」 | 5, 7 |
| Share PNG ~1080×1440 | 8 |
| Caption + watermark | 8, 9 |
| Me: about + clear | 9 |
| No full backup v1 | 9 (omitted) |
| Image compress ~1200 | 4 |
| IndexedDB | 3 |
| PWA | 10 |
| Tauri Windows | 11 |
| Mist-gray + haze-blue UI | 1, 6–8 |
| Placeholder sibling repos | already done |

## Placeholder / consistency self-review

- No TBD steps; function names aligned: `pickOutfit`, `canPickOutfit`, `compressImage`, `downloadSharePng`, `clearAllItems`.
- `empty` definition: no top/bottom/shoes selected — matches Task 5 tests and Task 7 disable logic.
