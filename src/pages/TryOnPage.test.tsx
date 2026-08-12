import { render, screen } from '@testing-library/react'
import { useState } from 'react'
import { expect, test, vi } from 'vitest'
import type { AppSettings, Avatar, ClosetItem } from '../types'
import TryOnPage, { EMPTY_TRYON_STATE, type TryOnSelectionState } from './TryOnPage'

const settings: AppSettings = { showWatermark: true }

const avatar: Avatar = {
  id: 'a1',
  createdAt: 1,
  imageBlob: new Blob(['selfie'], { type: 'image/jpeg' }),
  anchors: {
    shoulderL: { x: 0.3, y: 0.2 },
    shoulderR: { x: 0.7, y: 0.2 },
    hip: { x: 0.5, y: 0.55 },
    ankleY: 0.95,
  },
}

type Overrides = {
  items?: ClosetItem[]
  avatars?: Avatar[]
  settings?: AppSettings
}

function Harness(over: Overrides) {
  const [state, setState] = useState<TryOnSelectionState>(EMPTY_TRYON_STATE)
  return (
    <TryOnPage
      items={over.items ?? []}
      avatars={over.avatars ?? []}
      settings={over.settings ?? settings}
      state={state}
      onStateChange={setState}
      addAvatar={vi.fn().mockResolvedValue('a1')}
      updateAvatarAnchors={vi.fn().mockResolvedValue(true)}
      removeAvatar={vi.fn().mockResolvedValue(true)}
      addItem={vi.fn().mockResolvedValue('i1')}
      saveFit={vi.fn().mockResolvedValue(true)}
      saveOutfit={vi.fn().mockResolvedValue(null)}
    />
  )
}

function renderPage(over: Overrides = {}) {
  return render(<Harness {...over} />)
}

test('asks for a selfie first', () => {
  renderPage()
  expect(screen.getByRole('button', { name: '上传自拍' })).toBeInTheDocument()
  expect(screen.getByText(/先上传一张正面全身自拍/)).toBeInTheDocument()
})

test('prompts to pick clothes once a selfie exists', () => {
  renderPage({ avatars: [avatar] })
  expect(screen.getByText(/下面挑几件衣服/)).toBeInTheDocument()
  expect(screen.getByRole('button', { name: '正面' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: '背面' })).toBeInTheDocument()
})

test('hides the cloud button until an api key is configured', () => {
  renderPage({ avatars: [avatar] })
  expect(screen.queryByText('云端高保真试穿')).not.toBeInTheDocument()

  renderPage({
    avatars: [avatar],
    settings: {
      showWatermark: true,
      cloudTryOn: { provider: 'gemini', apiKey: 'k' },
    },
  })
  expect(screen.getByText('云端高保真试穿')).toBeInTheDocument()
})
