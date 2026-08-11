import { useState } from 'react'
import TabBar, { type AppTab } from './components/TabBar'
import ClosetPage from './pages/ClosetPage'

function App() {
  const [tab, setTab] = useState<AppTab>('closet')

  return (
    <div className="app-shell">
      <main className="app-main">
        {tab === 'closet' ? <ClosetPage /> : null}
        {tab === 'today' ? (
          <section aria-label="今日" className="app-panel">
            <p>随机穿搭即将上线</p>
          </section>
        ) : null}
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
