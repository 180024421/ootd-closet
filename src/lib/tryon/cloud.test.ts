import { expect, test, vi } from 'vitest'
import type { CloudTryOnConfig } from '../../types'
import {
  buildGeminiBody,
  buildGeminiEndpoint,
  buildTryOnPrompt,
  cloudTryOn,
  DEFAULT_GEMINI_MODEL,
  extractGeminiImage,
  isCloudTryOnEnabled,
} from './cloud'

const config: CloudTryOnConfig = { provider: 'gemini', apiKey: 'k-123' }

test('cloud stays off until a key is filled in', () => {
  expect(isCloudTryOnEnabled(undefined)).toBe(false)
  expect(isCloudTryOnEnabled({ provider: 'gemini', apiKey: '   ' })).toBe(false)
  expect(isCloudTryOnEnabled(config)).toBe(true)
})

test('prompt names the garments and the view', () => {
  const prompt = buildTryOnPrompt(['白色上装', '牛仔下装'], 'back')
  expect(prompt).toContain('白色上装、牛仔下装')
  expect(prompt).toContain('背面')
})

test('endpoint falls back to the default model', () => {
  expect(buildGeminiEndpoint(config)).toContain(DEFAULT_GEMINI_MODEL)
  expect(buildGeminiEndpoint({ ...config, model: 'my-model' })).toContain('my-model')
})

test('body puts the selfie first, then each garment', () => {
  const body = buildGeminiBody(
    'p',
    { mime: 'image/jpeg', base64: 'selfie' },
    [{ mime: 'image/png', base64: 'top' }],
  ) as {
    contents: { parts: { text?: string; inline_data?: { data: string } }[] }[]
  }
  const parts = body.contents[0].parts
  expect(parts[0].text).toBe('p')
  expect(parts[1].inline_data?.data).toBe('selfie')
  expect(parts[2].inline_data?.data).toBe('top')
})

test('reads the image out of either casing', () => {
  expect(
    extractGeminiImage({
      candidates: [{ content: { parts: [{ inlineData: { mimeType: 'image/png', data: 'abc' } }] } }],
    }),
  ).toEqual({ mime: 'image/png', base64: 'abc' })
  expect(
    extractGeminiImage({
      candidates: [{ content: { parts: [{ inline_data: { mime_type: 'image/webp', data: 'xyz' } }] } }],
    }).mime,
  ).toBe('image/webp')
})

test('surfaces cloud errors instead of a blank image', () => {
  expect(() => extractGeminiImage({ error: { message: '配额不足' } })).toThrow('配额不足')
  expect(() => extractGeminiImage({ promptFeedback: { blockReason: 'SAFETY' } })).toThrow(
    '云端拒绝',
  )
  expect(() => extractGeminiImage({ candidates: [{ content: { parts: [] } }] })).toThrow(
    '没有返回图片',
  )
})

test('refuses to call out without a key', async () => {
  const fetchImpl = vi.fn()
  await expect(
    cloudTryOn(
      {
        config: { provider: 'gemini', apiKey: '' },
        selfie: new Blob(['s']),
        garments: [],
        side: 'front',
      },
      fetchImpl as unknown as typeof fetch,
    ),
  ).rejects.toThrow('API Key')
  expect(fetchImpl).not.toHaveBeenCalled()
})

test('reports http failures with the cloud message', async () => {
  const fetchImpl = vi.fn().mockResolvedValue({
    ok: false,
    status: 429,
    json: async () => ({ error: { message: '请求过于频繁' } }),
  })
  await expect(
    cloudTryOn(
      {
        config,
        selfie: new Blob(['s'], { type: 'image/jpeg' }),
        garments: [],
        side: 'front',
      },
      fetchImpl as unknown as typeof fetch,
    ),
  ).rejects.toThrow('请求过于频繁')
})

test('sends the key as a header and returns the generated image', async () => {
  const fetchImpl = vi.fn().mockResolvedValue({
    ok: true,
    status: 200,
    json: async () => ({
      candidates: [
        { content: { parts: [{ inlineData: { mimeType: 'image/png', data: 'aGk=' } }] } },
      ],
    }),
  })
  const blob = await cloudTryOn(
    {
      config,
      selfie: new Blob(['s'], { type: 'image/jpeg' }),
      garments: [{ label: '上装', blob: new Blob(['t'], { type: 'image/png' }) }],
      side: 'front',
    },
    fetchImpl as unknown as typeof fetch,
  )
  expect(blob.type).toBe('image/png')
  const init = fetchImpl.mock.calls[0][1] as RequestInit
  expect((init.headers as Record<string, string>)['x-goog-api-key']).toBe('k-123')
})
