import { render, screen } from '@testing-library/react'
import App from './App'

test('shows tab labels', () => {
  render(<App />)
  expect(screen.getByText('衣橱')).toBeInTheDocument()
  expect(screen.getByText('今日')).toBeInTheDocument()
  expect(screen.getByText('我的')).toBeInTheDocument()
})
