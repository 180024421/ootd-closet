import { toPng } from 'html-to-image'

export function shareFilename(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `ootd-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}.png`
}

export async function downloadSharePng(
  node: HTMLElement,
  filename?: string,
): Promise<void> {
  const dataUrl = await toPng(node, {
    width: 1080,
    height: 1440,
    pixelRatio: 1,
    style: {
      transform: 'none',
      width: '1080px',
      height: '1440px',
    },
  })
  const a = document.createElement('a')
  a.href = dataUrl
  a.download = filename ?? shareFilename()
  a.click()
}
