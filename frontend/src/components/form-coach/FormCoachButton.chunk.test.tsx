// @vitest-environment happy-dom
// After a deploy the old viewer chunk can be gone (sw.js clears old caches): its import rejects,
// and the "3D form" button must say the view is unavailable instead of unmounting the app.
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { expect, test, vi } from 'vitest'
import curl from './__fixtures__/curl.ts'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
vi.mock('./registry.ts', () => ({ hasFormSpec: () => true, loadFormSpec: async () => curl }))
vi.mock('./FormCoachViewer.tsx', () => { throw new Error('Failed to fetch dynamically imported module') })
const { default: FormCoachButton } = await import('./FormCoachButton.tsx')

test('a viewer chunk that fails to load shows the unavailable panel', async () => {
  const host = document.createElement('div'); document.body.append(host)
  const root = createRoot(host)
  act(() => root.render(<FormCoachButton ex={{ id: '0314' }} />))
  await act(async () => { host.querySelector('button')!.click() })
  await vi.waitFor(() => expect(document.querySelector('[role="dialog"]')?.textContent).toContain("3D view isn't available on this device"), { timeout: 5000 })
  expect(document.body.textContent).toContain('Reload openGym')
  act(() => root.unmount())
})
