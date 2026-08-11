import { shareFilename } from './shareCard'

test('shareFilename formats fixed date', () => {
  expect(shareFilename(new Date(2026, 7, 11))).toBe('ootd-20260811.png')
})
