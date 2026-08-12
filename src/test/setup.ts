import 'fake-indexeddb/auto'
import '@testing-library/jest-dom/vitest'

// jsdom 没实现 Blob 链接，组件里的图片预览需要它
let objectUrlSeq = 0
if (typeof URL.createObjectURL !== 'function') {
  URL.createObjectURL = () => `blob:test/${(objectUrlSeq += 1)}`
}
if (typeof URL.revokeObjectURL !== 'function') {
  URL.revokeObjectURL = () => {}
}
