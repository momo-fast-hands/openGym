// @vitest-environment happy-dom
// The "3D form" button in an exercise's sheet: there only for exercises with a form spec, and
// opening the full-screen viewer, whose code (three.js included) loads on that first tap.
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import curl from './__fixtures__/curl.ts'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
const loadFormSpec = vi.hoisted(() => vi.fn())
vi.mock('./body.ts', () => ({ bodyNow: () => null, loadBody: async () => null })) // no fetch of the body file
vi.mock('./registry.ts', () => ({ hasFormSpec: (id: string) => id === '0314', loadFormSpec }))
const { default: FormCoachButton } = await import('./FormCoachButton.tsx')

let host: HTMLDivElement, root: Root
beforeEach(() => {
  loadFormSpec.mockResolvedValue(curl)
  host = document.createElement('div'); document.body.append(host); root = createRoot(host)
})
afterEach(() => { act(() => root.unmount()); document.body.innerHTML = '' })

test('nothing for an exercise without a spec', () => {
  act(() => root.render(<FormCoachButton ex={{ id: '0001' }} />))
  expect(host.innerHTML).toBe('')
})

test('"Form coach" for one with a spec, and a tap opens the viewer', async () => {
  act(() => root.render(<FormCoachButton ex={{ id: '0314' }} />))
  const btn = host.querySelector('button')!
  expect(btn.textContent).toContain('Form coach')
  await act(async () => { btn.click() })
  await vi.waitFor(() => expect(document.querySelector('[role="dialog"]')).not.toBeNull(), { timeout: 5000 })
  expect(loadFormSpec).toHaveBeenCalledWith('0314')
})

test('closing gives the focus back to the button', async () => {
  act(() => root.render(<FormCoachButton ex={{ id: '0314' }} />))
  const btn = host.querySelector('button')!
  btn.focus()
  await act(async () => { btn.click() })
  await vi.waitFor(() => expect(document.querySelector('[role="dialog"]')).not.toBeNull(), { timeout: 5000 })
  expect(document.activeElement).not.toBe(btn) // the viewer took it (its Close)
  act(() => (document.querySelector('[role="dialog"] button[aria-label="Close"]') as HTMLButtonElement).click())
  expect(document.querySelector('[role="dialog"]')).toBeNull()
  expect(document.activeElement).toBe(btn)
})

const unavailable = () => vi.waitFor(() => {
  expect(document.querySelector('[role="dialog"]')?.textContent).toContain("3D view isn't available on this device")
  expect(document.body.textContent).toContain('Reload openGym')
}, { timeout: 5000 })

test('a spec that fails to load says the 3D view is unavailable, and Close closes it', async () => {
  loadFormSpec.mockRejectedValueOnce(new Error('stale chunk'))
  act(() => root.render(<FormCoachButton ex={{ id: '0314' }} />))
  await act(async () => { host.querySelector('button')!.click() })
  await unavailable()
  act(() => (document.querySelector('[role="dialog"] button[aria-label="Close"]') as HTMLButtonElement).click())
  expect(document.querySelector('[role="dialog"]')).toBeNull()
})

test('a viewer that throws shows the unavailable panel instead of taking the app down', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  loadFormSpec.mockResolvedValueOnce({}) // no tempo: the viewer throws while rendering
  act(() => root.render(<FormCoachButton ex={{ id: '0314' }} />))
  await act(async () => { host.querySelector('button')!.click() })
  await unavailable()
  expect(host.querySelector('button')!.textContent).toContain('Form coach') // the sheet is still there
  vi.mocked(console.error).mockRestore()
})
