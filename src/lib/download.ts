/** 用临时链接触发本机下载，浏览器与 Tauri 窗口行为一致 */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  // 立刻回收会让部分浏览器（尤其 iOS Safari）拿不到内容，等下载启动后再释放
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

export function tryOnFilename(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `ootd-tryon-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(
    d.getHours(),
  )}${p(d.getMinutes())}.jpg`
}
