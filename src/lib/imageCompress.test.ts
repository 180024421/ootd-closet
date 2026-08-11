import { computeTargetSize } from './imageCompress'

test('does not upscale small images', () => {
  expect(computeTargetSize(800, 600, 1200)).toEqual({ width: 800, height: 600 })
})

test('scales long edge to max', () => {
  expect(computeTargetSize(2400, 1200, 1200)).toEqual({ width: 1200, height: 600 })
})
