// Which exercises have a 3D form spec. Adding one is one line here (Tasks 11-14); the spec itself
// loads on first open with import(), so it stays out of the main bundle. No three.js in this file.
import type { FormSpec } from '../../lib/form-coach/types.ts'

export const SPECS: Record<string, () => Promise<{ default: FormSpec }>> = {
  '0314': () => import('../../lib/form-coach/specs/0314.ts'),
  '0577': () => import('../../lib/form-coach/specs/0577.ts'),
  '0188': () => import('../../lib/form-coach/specs/0188.ts'),
  '0241': () => import('../../lib/form-coach/specs/0241.ts'),
  '2188': () => import('../../lib/form-coach/specs/2188.ts'),
  '0150': () => import('../../lib/form-coach/specs/0150.ts'),
  '9698': () => import('../../lib/form-coach/specs/9698.ts'),
  '0861': () => import('../../lib/form-coach/specs/0861.ts'),
  '0602': () => import('../../lib/form-coach/specs/0602.ts'),
  '0318': () => import('../../lib/form-coach/specs/0318.ts'),
  '0313': () => import('../../lib/form-coach/specs/0313.ts'),
  '0743': () => import('../../lib/form-coach/specs/0743.ts'),
  '0739': () => import('../../lib/form-coach/specs/0739.ts'),
  '0085': () => import('../../lib/form-coach/specs/0085.ts'),
  '0585': () => import('../../lib/form-coach/specs/0585.ts'),
  '0586': () => import('../../lib/form-coach/specs/0586.ts'),
  '0605': () => import('../../lib/form-coach/specs/0605.ts'),
  '0603': () => import('../../lib/form-coach/specs/0603.ts'),
  '0178': () => import('../../lib/form-coach/specs/0178.ts'),
  '0447': () => import('../../lib/form-coach/specs/0447.ts'),
  '0868': () => import('../../lib/form-coach/specs/0868.ts'),
  '0201': () => import('../../lib/form-coach/specs/0201.ts'),
  '0194': () => import('../../lib/form-coach/specs/0194.ts'),
}

export const hasFormSpec = (id: string): boolean => Object.hasOwn(SPECS, id)

export async function loadFormSpec(id: string): Promise<FormSpec> {
  const load = SPECS[id]
  if (!load) throw new Error(`no form spec for ${id}`)
  return (await load()).default
}
