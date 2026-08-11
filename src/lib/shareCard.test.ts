import { shareFilename, waitForImages } from './shareCard'

test('shareFilename formats fixed date', () => {
  expect(shareFilename(new Date(2026, 7, 11))).toBe('ootd-20260811.png')
})

test('waitForImages resolves when images are already complete', async () => {
  const root = document.createElement('div')
  const img = document.createElement('img')
  Object.defineProperty(img, 'complete', { value: true })
  img.decode = () => Promise.resolve()
  root.appendChild(img)
  await expect(waitForImages(root)).resolves.toBeUndefined()
})

test('waitForImages waits for load event when not complete', async () => {
  const root = document.createElement('div')
  const img = document.createElement('img')
  Object.defineProperty(img, 'complete', { value: false, configurable: true })
  img.decode = () => Promise.resolve()
  root.appendChild(img)

  const pending = waitForImages(root)
  queueMicrotask(() => {
    Object.defineProperty(img, 'complete', { value: true })
    img.dispatchEvent(new Event('load'))
  })
  await expect(pending).resolves.toBeUndefined()
})
