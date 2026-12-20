// @vitest-environment happy-dom
// The full-screen 3D form viewer: a plain message when the device has no WebGL, and paused at the
// start for people who asked their phone for less motion.
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import curl from './__fixtures__/curl.ts'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
const gl = vi.hoisted(() => ({ fail: false, disposed: 0, lost: 0, scene: null as unknown }))
vi.mock('./body.ts', () => ({ bodyNow: () => null, loadBody: async () => null })) // the built-in figure, no fetch
vi.mock('./renders.ts', () => ({ renderOf: () => null })) // these tests drive the live figure, not the render
vi.mock('three', async orig => {
  const real = await orig<typeof import('three')>()
  class WebGLRenderer {
    domElement = document.createElement('canvas')
    shadowMap = { enabled: false, type: 0 }
    constructor() { if (gl.fail) throw new Error('no WebGL') }
    setPixelRatio() {} setSize() {} render(scene: unknown) { gl.scene = scene }
    forceContextLoss() { gl.lost++ }
    dispose() { gl.disposed++ }
  }
  return { ...real, WebGLRenderer }
})
const { default: FormCoachViewer, startView } = await import('./FormCoachViewer.tsx')
const THREE = await import('three')
const specs = Object.fromEntries(await Promise.all(['0085', '0150', '0447', '0577', '0586', '0602', '0861', '9698'].map(async id => [id, (await import(`../../lib/form-coach/specs/${id}.ts`)).default])))

let host: HTMLDivElement, root: Root, reduce = false
beforeEach(() => {
  Object.assign(gl, { fail: false, disposed: 0, lost: 0, scene: null }); reduce = false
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
  expect(button('Three-quarter view')).toBeUndefined() // curl opens on Side, which has its own chip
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

test('default view: an authored Side wins, else rear for back muscles, else the authored view', () => {
  for (const id of ['0150', '0586', '0861', '9698']) expect(startView(specs[id]), id).toBe('side')
  expect(startView(specs['0085']!)).toBe('rear') // hamstrings, authored angle
  expect(startView(specs['0602']!)).toBe('rear') // rear delts, authored top
  expect(startView(specs['0447']!)).toBe('angle')
  expect(startView(curl)).toBe('side')
})

test('a rear or angle default gets a "3/4" chip that brings it back after another view', () => {
  act(() => root.render(<FormCoachViewer spec={specs['0602']} title="Reverse fly" onClose={() => {}} />))
  expect(button('Three-quarter view')!.getAttribute('aria-pressed')).toBe('true')
  act(() => button('Front')!.click())
  expect(button('Three-quarter view')!.getAttribute('aria-pressed')).toBe('false')
  act(() => button('Three-quarter view')!.click())
  expect(button('Three-quarter view')!.getAttribute('aria-pressed')).toBe('true')
})

test('a pressing machine draws a lever arm per grip, freed on unmount', async () => {
  act(() => root.render(<FormCoachViewer spec={specs['0577']} title="Chest press" onClose={() => {}} />))
  await act(() => new Promise(r => setTimeout(r, 50))) // one animation frame renders the scene
  const levers = (gl.scene as InstanceType<typeof THREE.Scene>).getObjectByName('levers')!
  expect(levers.children).toHaveLength(2)
  const arm = levers.children[0] as InstanceType<typeof THREE.Mesh>
  expect(arm.scale.y).toBeGreaterThan(0.2) // stretched from the pivot to the grip
  // paused, the far end of each arm sits on its grip at the top and the middle (bottom) of the rep
  act(() => button('Pause')!.click())
  const slider = document.querySelector<HTMLInputElement>('input[type="range"]')!
  for (const at of [0, Number(slider.max) / 2]) {
    act(() => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(slider, String(at)); slider.dispatchEvent(new Event('input', { bubbles: true })) })
    await act(() => new Promise(r => setTimeout(r, 50)))
    for (const a of levers.children as InstanceType<typeof THREE.Mesh>[]) {
      const end = new THREE.Vector3(0, a.scale.y / 2, 0).applyQuaternion(a.quaternion).add(a.position)
      expect(end.distanceTo((a.userData.grip as InstanceType<typeof THREE.Object3D>).position), `t=${at}`).toBeLessThan(0.01)
    }
  }
  const freed = vi.fn()
  arm.geometry.addEventListener('dispose', freed)
  act(() => root.unmount())
  expect(freed).toHaveBeenCalled()
  root = createRoot(host)
})
