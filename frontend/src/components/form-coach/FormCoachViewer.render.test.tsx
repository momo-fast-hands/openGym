// @vitest-environment happy-dom
// An exercise with a Blender render opens on it: one tile of the 8-angle video, turned by drag, keys or the view chips,
// and the video is the clock. A render that won't load falls back to the live figure.
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import curl from './__fixtures__/curl.ts'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
vi.mock('./body.ts', () => ({ bodyNow: () => null, loadBody: async () => null }))
vi.mock('./renders.ts', () => ({ renderOf: (id: string) => `form-coach/${id}.mp4` }))
vi.mock('three', async orig => {
  const real = await orig<typeof import('three')>()
  class WebGLRenderer { domElement = document.createElement('canvas'); shadowMap = { enabled: false, type: 0 }; setPixelRatio() {} setSize() {} render() {} forceContextLoss() {} dispose() {} }
  return { ...real, WebGLRenderer }
})
vi.mock('../Animations.jsx', () => ({ useAnimSources: () => ({ still: true, sources: [] }) }))
const { default: FormCoachViewer } = await import('./FormCoachViewer.tsx')

let host: HTMLDivElement, root: Root
beforeEach(() => {
  window.matchMedia = ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia
  host = document.createElement('div'); document.body.append(host); root = createRoot(host)
})
afterEach(() => { act(() => root.unmount()); document.body.innerHTML = '' })
const open = () => act(() => root.render(<FormCoachViewer spec={curl} title="Curl" onClose={() => {}} />))
const button = (name: string) => [...document.querySelectorAll('button')].find(b => (b.getAttribute('aria-label') || b.textContent) === name)
const video = () => document.querySelector<HTMLVideoElement>('.fc-tile video')
const shift = () => video()!.style.transform

test('opens on the render, from its authored side view, with the cue under it and no canvas', () => {
  open()
  expect(video()?.getAttribute('src')).toBe(`form-coach/${curl.id}.mp4`)
  expect(document.querySelector('.fc-view canvas')).toBeNull()
  expect(document.querySelector('.fc-stage > .fc-live .fc-cue')).not.toBeNull()
  expect(shift()).toBe('translate(-50%, 0%)') // camera: 'side' is 90 degrees, the third tile of the top row
  expect(button('Top')).toBeUndefined() // no render from above
})

test('the chips, the arrow keys and a drag turn the lifter, wrapping round', () => {
  open()
  act(() => button('Side')!.click())
  expect(shift()).toBe('translate(-50%, 0%)') // 90 degrees: the third tile of the top row
  const tile = document.querySelector<HTMLElement>('.fc-tile')!
  act(() => { tile.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true })) })
  act(() => { tile.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true })) })
  expect(shift()).toBe('translate(0%, -50%)') // 180 degrees: the first tile of the second row
  act(() => button('Front')!.click())
  act(() => { tile.dispatchEvent(new PointerEvent('pointerdown', { clientX: 100, bubbles: true })) })
  act(() => { tile.dispatchEvent(new PointerEvent('pointermove', { clientX: 136, bubbles: true })) })
  expect(shift()).toBe('translate(-75%, -50%)') // one step back from the front: 315 degrees
})

test('the scrubber moves the video to that moment of the rep, and a failed render shows the live figure', () => {
  open()
  const v = video()!
  Object.defineProperty(v, 'duration', { value: 5, configurable: true })
  const slider = document.querySelector<HTMLInputElement>('input[type="range"]')!
  const len = Number(slider.max)
  act(() => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(slider, String(len / 2)); slider.dispatchEvent(new Event('input', { bubbles: true })) })
  expect(v.currentTime).toBeCloseTo(2.5)
  act(() => { v.dispatchEvent(new Event('error')) })
  expect(video()).toBeNull()
  expect(document.querySelector('.fc-view canvas')).not.toBeNull()
})
