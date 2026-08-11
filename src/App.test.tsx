import { render, screen, waitFor, within } from '@testing-library/react'
import App from './App'

test('shows tab labels', async () => {
  render(<App />)
  const nav = screen.getByRole('navigation', { name: '主导航' })
  expect(within(nav).getByText('衣橱')).toBeInTheDocument()
  expect(within(nav).getByText('今日')).toBeInTheDocument()
  expect(within(nav).getByText('我的')).toBeInTheDocument()
  await waitFor(() => {
    expect(screen.getByText('还没有衣服，点右上角添加')).toBeInTheDocument()
  })
})
