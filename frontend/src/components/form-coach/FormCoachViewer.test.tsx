// @vitest-environment happy-dom
// The full-screen 3D form viewer: a plain message when the device has no WebGL, and paused at the
// start for people who asked their phone for less motion.
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import curl from './__fixtures__/curl.ts'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
const gl = vi.hoisted(() => ({ fail: false, disposed: 0, lost: 0 }))
vi.mock('three', async orig => {
  const real = await orig<typeof import('three')>()
  class WebGLRenderer {
    domElement = document.createElement('canvas')
    shadowMap = { enabled: false, type: 0 }
    constructor() { if (gl.fail) throw new Error('no WebGL') }
    setPixelRatio() {} setSize() {} render() {}
    forceContextLoss() { gl.lost++ }
    dispose() { gl.disposed++ }
  }
  return { ...real, WebGLRenderer }
})
const { default: FormCoachViewer } = await import('./FormCoachViewer.tsx')

let host: HTMLDivElement, root: Root, reduce = false
beforeEach(() => {
  Object.assign(gl, { fail: false, disposed: 0, lost: 0 }); reduce = false
  window.matchMedia = ((q: string) => ({ matches: reduce && q.includes('reduce'), media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia
  host = document.createElement('div'); document.body.append(host); root = createRoot(host)
})
afterEach(() => { act(() => root.unmount()); document.body.innerHTML = '' })
const open = (onClose = () => {}) => act(() => root.render(<FormCoachViewer spec={curl} title="Curl" onClose={onClose} />))
const button = (name: string) => [...document.querySelectorAll('button')].find(b => (b.getAttribute('aria-label') || b.textContent) === name)

test('no WebGL: says so, with a Close button that closes', () => {
  gl.fail = true
  const onClose = vi.fn()
  open(onClose)
  expect(document.body.textContent).toContain("3D view isn't available on this device")
  button('Close')!.click()
  expect(onClose).toHaveBeenCalled()
})

test('reduced motion: starts paused, and Play still plays', () => {
  reduce = true
  open()
  expect(button('Play')).toBeTruthy()
  act(() => button('Play')!.click())
  expect(button('Pause')).toBeTruthy()
})

test('otherwise it plays, shows the breath, the cue, muscles and mistakes, and Escape closes it but not the sheet under it', () => {
  const onClose = vi.fn()
  open(onClose)
  expect(button('Pause')).toBeTruthy()
  const text = document.body.textContent!
  expect(text).toMatch(/Inhale|Exhale|Hold/)
  expect(text).toContain('Biceps')
  expect(text).toContain('Common mistakes')
  expect(text).toContain('Swinging the torso')
  for (const v of ['Front', 'Side', 'Top', '0.25×', '0.5×', '1×']) expect(button(v), v).toBeTruthy()
  const sheet = vi.fn() // the exercise sheet underneath listens on window too (Modals.jsx)
  window.addEventListener('keydown', sheet)
  act(() => { document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })) })
  window.removeEventListener('keydown', sheet)
  expect(onClose).toHaveBeenCalled()
  expect(sheet).not.toHaveBeenCalled()
})

test('the scrub slider pauses and shows that moment of the rep', () => {
  open()
  const slider = document.querySelector<HTMLInputElement>('input[type="range"]')!
  act(() => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(slider, '2.2'); slider.dispatchEvent(new Event('input', { bubbles: true })) })
  expect(button('Play')).toBeTruthy()
  expect(document.body.textContent).toContain('Hold') // 2.2 s is the bottom of the rep
})

test('unmount frees the WebGL context and disposes the renderer', () => {
  open()
  act(() => root.unmount())
  expect(gl.lost).toBe(1)
  expect(gl.disposed).toBe(1)
  root = createRoot(host)
})

test('Tab from the last control goes round to the first (Close)', () => {
  open()
  const last = button('1×')!
  last.focus()
  act(() => { last.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true })) })
  expect(document.activeElement).toBe(button('Close'))
})

test('a lost WebGL context shows the fallback instead of a blank canvas', () => {
  open()
  const lost = new Event('webglcontextlost', { cancelable: true })
  act(() => { document.querySelector('.fc-stage canvas')!.dispatchEvent(lost) })
  expect(lost.defaultPrevented).toBe(true)
  expect(document.body.textContent).toContain("3D view isn't available on this device")
})
