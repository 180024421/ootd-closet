function App() {
  return (
    <div className="app-shell">
      <main className="app-main">
        <section aria-label="衣橱" className="app-panel">
          <p>衣物管理即将上线</p>
        </section>
        <section aria-label="今日" className="app-panel" hidden>
          <p>随机穿搭即将上线</p>
        </section>
        <section aria-label="我的" className="app-panel" hidden>
          <p>设置与关于即将上线</p>
        </section>
      </main>
      <nav className="app-tabs" aria-label="主导航">
        <span>衣橱</span>
        <span>今日</span>
        <span>我的</span>
      </nav>
    </div>
  )
}

export default App
