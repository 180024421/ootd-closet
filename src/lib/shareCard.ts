import { toPng } from 'html-to-image'

export function shareFilename(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `ootd-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}.png`
}

/** Wait until every <img> under `node` is loaded and decoded (or failed). */
export async function waitForImages(node: ParentNode): Promise<void> {
  const images = Array.from(node.querySelectorAll('img'))
  await Promise.all(
    images.map(async (img) => {
      if (!img.complete) {
        await new Promise<void>((resolve) => {
          const done = () => {
            img.removeEventListener('load', done)
            img.removeEventListener('error', done)
            resolve()
          }
          img.addEventListener('load', done)
          img.addEventListener('error', done)
        })
      }
      if (typeof img.decode === 'function') {
        try {
          await img.decode()
        } catch {
          // decode can reject for broken images; still proceed to capture
        }
      }
    }),
  )
}

export async function downloadSharePng(
  node: HTMLElement,
  filename?: string,
): Promise<void> {
  await waitForImages(node)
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
