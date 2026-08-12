import { blobToDataUrl, dataUrlToBlob } from '../backup'
import type { CloudTryOnConfig, GarmentSide } from '../../types'

export const DEFAULT_GEMINI_MODEL = 'gemini-2.5-flash-image'

const GEMINI_BASE = 'https://generativelanguage.googleapis.com/v1beta/models'

export interface InlineImage {
  mime: string
  base64: string
}

/** 没配 Key 就当没这功能，界面上不出现云端入口 */
export function isCloudTryOnEnabled(config?: CloudTryOnConfig): boolean {
  return Boolean(config && config.apiKey.trim())
}

export function buildTryOnPrompt(garmentLabels: string[], side: GarmentSide): string {
  const list = garmentLabels.length > 0 ? garmentLabels.join('、') : '衣服'
  const view = side === 'back' ? '背面' : '正面'
  return [
    `请把后面提供的${list}穿到第一张照片里的人身上，生成${view}效果图。`,
    '保持人物的脸、发型、体型、姿态和背景不变，只更换衣着。',
    '衣服的版型、颜色、图案要与参考图一致，光影要贴合原照片。',
    '直接输出图片。',
  ].join('')
}

export function buildGeminiEndpoint(config: CloudTryOnConfig): string {
  const model = config.model?.trim() || DEFAULT_GEMINI_MODEL
  return `${GEMINI_BASE}/${model}:generateContent`
}

export function buildGeminiBody(
  prompt: string,
  selfie: InlineImage,
  garments: InlineImage[],
): unknown {
  return {
    contents: [
      {
        role: 'user',
        parts: [
          { text: prompt },
          { inline_data: { mime_type: selfie.mime, data: selfie.base64 } },
          ...garments.map((g) => ({
            inline_data: { mime_type: g.mime, data: g.base64 },
          })),
        ],
      },
    ],
  }
}

interface GeminiPart {
  inlineData?: { mimeType?: string; data?: string }
  inline_data?: { mime_type?: string; data?: string }
}

interface GeminiResponse {
  candidates?: { content?: { parts?: GeminiPart[] }; finishReason?: string }[]
  promptFeedback?: { blockReason?: string }
  error?: { message?: string }
}

export function extractGeminiImage(payload: unknown): InlineImage {
  const res = payload as GeminiResponse
  if (res?.error?.message) throw new Error(res.error.message)
  if (res?.promptFeedback?.blockReason) {
    throw new Error('云端拒绝了这次生成，换一张照片再试')
  }
  const parts = res?.candidates?.[0]?.content?.parts ?? []
  for (const part of parts) {
    const inline = part.inlineData ?? part.inline_data
    const data = (inline as { data?: string } | undefined)?.data
    if (!data) continue
    const mime =
      (inline as { mimeType?: string }).mimeType ??
      (inline as { mime_type?: string }).mime_type ??
      'image/png'
    return { mime, base64: data }
  }
  throw new Error('云端没有返回图片')
}

export async function toInlineImage(blob: Blob): Promise<InlineImage> {
  const dataUrl = await blobToDataUrl(blob)
  const comma = dataUrl.indexOf(',')
  return {
    mime: blob.type || 'image/jpeg',
    base64: comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl,
  }
}

export interface CloudTryOnInput {
  config: CloudTryOnConfig
  selfie: Blob
  garments: { label: string; blob: Blob }[]
  side: GarmentSide
}

/**
 * 可选的云端高保真试穿：把自拍与衣服图发给用户自己的 API Key 对应的服务。
 * 会离开本机，调用点必须先向用户说明。
 */
export async function cloudTryOn(
  input: CloudTryOnInput,
  fetchImpl: typeof fetch = fetch,
): Promise<Blob> {
  if (!isCloudTryOnEnabled(input.config)) {
    throw new Error('还没有填写云端 API Key')
  }
  const selfie = await toInlineImage(input.selfie)
  const garments = await Promise.all(
    input.garments.map((g) => toInlineImage(g.blob)),
  )
  const prompt = buildTryOnPrompt(
    input.garments.map((g) => g.label),
    input.side,
  )

  const response = await fetchImpl(buildGeminiEndpoint(input.config), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': input.config.apiKey.trim(),
    },
    body: JSON.stringify(buildGeminiBody(prompt, selfie, garments)),
  })

  const payload = await response.json().catch(() => undefined)
  if (!response.ok) {
    const message = (payload as GeminiResponse | undefined)?.error?.message
    throw new Error(message || `云端请求失败（${response.status}）`)
  }

  const image = extractGeminiImage(payload)
  return dataUrlToBlob(`data:${image.mime};base64,${image.base64}`)
}
