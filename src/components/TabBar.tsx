export type AppTab = 'closet' | 'today' | 'tryon' | 'record' | 'me'

const TABS: { id: AppTab; label: string }[] = [
  { id: 'closet', label: '衣橱' },
  { id: 'today', label: '今日' },
  { id: 'tryon', label: '试穿' },
  { id: 'record', label: '记录' },
  { id: 'me', label: '我的' },
]

type Props = {
  active: AppTab
  onChange: (tab: AppTab) => void
}

export default function TabBar({ active, onChange }: Props) {
  return (
    <nav className="app-tabs" aria-label="主导航">
      {TABS.map((tab) => (
        <button
          key={tab.id}
          type="button"
          className={active === tab.id ? 'tab-btn is-active' : 'tab-btn'}
          aria-current={active === tab.id ? 'page' : undefined}
          onClick={() => onChange(tab.id)}
        >
          {tab.label}
        </button>
      ))}
    </nav>
  )
}
