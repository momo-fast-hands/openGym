// @vitest-environment happy-dom
// The 360° figure leads; Clip switches to the exercise's own clip, the cues and breath follow its loop.
// A clip that won't load falls back to the mannequin.
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import curl from './__fixtures__/curl.ts'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
const cam = vi.hoisted(() => ({ at: null as null | { x: number; z: number } }))
vi.mock('./body.ts', () => ({ bodyNow: () => null, loadBody: async () => null })) // the built-in figure, no fetch
vi.mock('three', async orig => {
  const real = await orig<typeof import('three')>()
  class WebGLRenderer { domElement = document.createElement('canvas'); shadowMap = { enabled: false, type: 0 }; setPixelRatio() {} setSize() {} render(_s: unknown, c: { position: { x: number; z: number } }) { cam.at = { x: c.position.x, z: c.position.z } } forceContextLoss() {} dispose() {} }
  return { ...real, WebGLRenderer }
})
vi.mock('../Animations.jsx', () => ({ useAnimSources: () => ({ still: false, sources: ['/exercise-media/clip/0314.mp4'] }) }))
const { default: FormCoachViewer } = await import('./FormCoachViewer.tsx')

let host: HTMLDivElement, root: Root
beforeEach(() => {
  window.matchMedia = ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia
  host = document.createElement('div'); document.body.append(host); root = createRoot(host)
})
afterEach(() => { act(() => root.unmount()); document.body.innerHTML = '' })
const open = () => act(() => root.render(<FormCoachViewer spec={curl} ex={{ id: '0314', gif: '0314.mp4' }} title="Curl" onClose={() => {}} />))
const button = (name: string) => [...document.querySelectorAll('button')].find(b => (b.getAttribute('aria-label') || b.textContent) === name)
const clip = () => document.querySelector<HTMLVideoElement>('video.fc-clip')
const openClip = () => { open(); act(() => button('Clip')!.click()) }

test('opens on the 360° figure with the cue under it, and Clip switches to the clip and back', () => {
  open()
  expect(clip()).toBeNull()
  expect(document.querySelector('.fc-view canvas')).not.toBeNull()
  expect(document.querySelector('.fc-view .fc-cue')).toBeNull() // under the figure, not over it
  expect(document.querySelector('.fc-stage > .fc-live .fc-cue')).not.toBeNull()
  expect(document.querySelector('.fc-map')).not.toBeNull()
  act(() => button('Clip')!.click())
  expect(clip()?.getAttribute('src')).toBe('/exercise-media/clip/0314.mp4')
  expect(button('Front')).toBeUndefined()
  act(() => button('360°')!.click())
  expect(clip()).toBeNull()
  expect(button('Front')).toBeTruthy()
})

test('speed sets the clip rate, and the scrubber moves the clip to that moment of the rep', () => {
  openClip()
  const v = clip()!
  Object.defineProperty(v, 'duration', { value: 4, configurable: true })
  act(() => button('0.5×')!.click())
  expect(v.playbackRate).toBe(0.5)
  const slider = document.querySelector<HTMLInputElement>('input[type="range"]')!
  const len = Number(slider.max)
  act(() => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(slider, String(len / 4)); slider.dispatchEvent(new Event('input', { bubbles: true })) })
  expect(v.currentTime).toBeCloseTo(1) // a quarter of the rep is a quarter of the clip
  expect(button('Play')).toBeTruthy()
})

test('a clip that fails to load falls back to the mannequin', () => {
  openClip()
  act(() => { clip()!.dispatchEvent(new Event('error')) })
  expect(clip()).toBeNull()
  expect(button('Front')).toBeTruthy()
})

test('a clip that had already failed when it mounted (its error unheard) still falls back', () => {
  const was = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'error')
  Object.defineProperty(HTMLMediaElement.prototype, 'error', { get: () => ({ code: 4 }), configurable: true })
  try {
    openClip()
    expect(clip()).toBeNull()
    expect(button('Front')).toBeTruthy()
  } finally {
    if (was) Object.defineProperty(HTMLMediaElement.prototype, 'error', was); else delete (HTMLMediaElement.prototype as { error?: unknown }).error
  }
})

test('the view chip you pressed survives a Clip, 360° round trip, and the camera uses it', async () => {
  open()
  act(() => button('360°')!.click())
  act(() => button('Front')!.click())
  act(() => button('Clip')!.click())
  act(() => button('360°')!.click())
  expect(button('Front')!.getAttribute('aria-pressed')).toBe('true')
  await act(() => new Promise(r => setTimeout(r, 50)))
  expect(Math.abs(cam.at!.z)).toBeGreaterThan(Math.abs(cam.at!.x)) // Front looks along z; curl's own default, Side, looks along x
})
