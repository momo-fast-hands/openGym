// @vitest-environment happy-dom
// The "3D form" button in an exercise's sheet: there only for exercises with a form spec, and
// opening the full-screen viewer, whose code (three.js included) loads on that first tap.
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import curl from './__fixtures__/curl.ts'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
const loadFormSpec = vi.hoisted(() => vi.fn())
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

test('"3D form" for one with a spec, and a tap opens the viewer', async () => {
  act(() => root.render(<FormCoachButton ex={{ id: '0314' }} />))
  const btn = host.querySelector('button')!
  expect(btn.textContent).toContain('3D form')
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
