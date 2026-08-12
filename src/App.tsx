import { useEffect, useState } from 'react'
import TabBar, { type AppTab } from './components/TabBar'
import { getSettings } from './db/closetDb'
import { useAvatars } from './hooks/useAvatars'
import { useCloset } from './hooks/useCloset'
import { useOutfits } from './hooks/useOutfits'
import ClosetPage from './pages/ClosetPage'
import MePage from './pages/MePage'
import RecordPage from './pages/RecordPage'
import TodayPage from './pages/TodayPage'
import TryOnPage, { EMPTY_TRYON_STATE } from './pages/TryOnPage'
import type { AppSettings } from './types'

function App() {
  const [tab, setTab] = useState<AppTab>('closet')
  const closet = useCloset()
  const avatars = useAvatars()
  const outfits = useOutfits()
  const [settings, setSettings] = useState<AppSettings | null>(null)
  const [tryOn, setTryOn] = useState(EMPTY_TRYON_STATE)

  useEffect(() => {
    let cancelled = false
    void getSettings().then((s) => {
      if (!cancelled) setSettings(s)
    })
    return () => {
      cancelled = true
    }
  }, [])

  async function refreshAll() {
    await Promise.all([closet.refresh(), avatars.refresh(), outfits.refresh()])
  }

  return (
    <div className="app-shell">
      <main className="app-main">
        {tab === 'closet' ? (
          <ClosetPage
            items={closet.items}
            loading={closet.loading}
            error={closet.error}
            add={closet.add}
            updateMeta={closet.updateMeta}
            remove={closet.remove}
          />
        ) : null}
        {tab === 'today' && settings ? (
          <TodayPage
            items={closet.items}
            settings={settings}
            saveOutfit={outfits.save}
            markWorn={outfits.markWorn}
          />
        ) : null}
        {tab === 'tryon' && settings ? (
          <TryOnPage
            items={closet.items}
            avatars={avatars.avatars}
            settings={settings}
            state={tryOn}
            onStateChange={setTryOn}
            addAvatar={avatars.addFromFile}
            updateAvatarAnchors={avatars.updateAnchors}
            removeAvatar={avatars.remove}
            addItem={closet.add}
            saveFit={closet.saveFit}
            saveOutfit={outfits.save}
          />
        ) : null}
        {tab === 'record' ? (
          <RecordPage
            items={closet.items}
            outfits={outfits.outfits}
            loading={outfits.loading}
            markWorn={outfits.markWorn}
            removeOutfit={outfits.remove}
          />
        ) : null}
        {tab === 'me' && settings ? (
          <MePage
            settings={settings}
            onSettingsChange={setSettings}
            refresh={refreshAll}
          />
        ) : null}
      </main>
      <TabBar active={tab} onChange={setTab} />
    </div>
  )
}

export default App
