import { useEffect, useState } from 'react'
import TabBar, { type AppTab } from './components/TabBar'
import { getSettings } from './db/closetDb'
import { useCloset } from './hooks/useCloset'
import ClosetPage from './pages/ClosetPage'
import MePage from './pages/MePage'
import TodayPage from './pages/TodayPage'
import type { AppSettings } from './types'

function App() {
  const [tab, setTab] = useState<AppTab>('closet')
  const closet = useCloset()
  const [settings, setSettings] = useState<AppSettings | null>(null)

  useEffect(() => {
    let cancelled = false
    void getSettings().then((s) => {
      if (!cancelled) setSettings(s)
    })
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <div className="app-shell">
      <main className="app-main">
        {tab === 'closet' ? (
          <ClosetPage
            items={closet.items}
            loading={closet.loading}
            error={closet.error}
            addFromFile={closet.addFromFile}
            updateMeta={closet.updateMeta}
            remove={closet.remove}
          />
        ) : null}
        {tab === 'today' && settings ? (
          <TodayPage items={closet.items} settings={settings} />
        ) : null}
        {tab === 'me' && settings ? (
          <MePage
            settings={settings}
            onSettingsChange={setSettings}
            refresh={closet.refresh}
          />
        ) : null}
      </main>
      <TabBar active={tab} onChange={setTab} />
    </div>
  )
}

export default App
