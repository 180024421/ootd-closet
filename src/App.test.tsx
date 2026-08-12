import { render, screen, waitFor, within } from '@testing-library/react'
import App from './App'

test('shows tab labels', async () => {
  render(<App />)
  const nav = screen.getByRole('navigation', { name: '主导航' })
  for (const label of ['衣橱', '今日', '试穿', '记录', '我的']) {
    expect(within(nav).getByText(label)).toBeInTheDocument()
  }
  await waitFor(() => {
    expect(screen.getByText('还没有衣服，点右上角添加')).toBeInTheDocument()
  })
})
