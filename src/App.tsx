import { useState } from 'react'
import TabBar, { type AppTab } from './components/TabBar'
import { useCloset } from './hooks/useCloset'
import ClosetPage from './pages/ClosetPage'
import TodayPage from './pages/TodayPage'

function App() {
  const [tab, setTab] = useState<AppTab>('closet')
  const closet = useCloset()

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
        {tab === 'today' ? <TodayPage items={closet.items} /> : null}
        {tab === 'me' ? (
          <section aria-label="我的" className="app-panel">
            <p>设置与关于即将上线</p>
          </section>
        ) : null}
      </main>
      <TabBar active={tab} onChange={setTab} />
    </div>
  )
}

export default App
