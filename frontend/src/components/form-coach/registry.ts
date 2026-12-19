// Which exercises have a 3D form spec. Adding one is one line here (Tasks 11-14); the spec itself
// loads on first open with import(), so it stays out of the main bundle. No three.js in this file.
import type { FormSpec } from '../../lib/form-coach/types.ts'

const SPECS: Record<string, () => Promise<{ default: FormSpec }>> = {}

export const hasFormSpec = (id: string): boolean => Object.hasOwn(SPECS, id)

export async function loadFormSpec(id: string): Promise<FormSpec> {
  const load = SPECS[id]
  if (!load) throw new Error(`no form spec for ${id}`)
  return (await load()).default
}
