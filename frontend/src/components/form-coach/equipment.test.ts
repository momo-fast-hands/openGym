// buildEquipment: every machine builds, its fixed parts merge to one mesh per material, and the held kit the
// viewer moves (by name) is still there, separate.
import { test, expect } from 'vitest'
import * as THREE from 'three'
import { buildEquipment, EQUIPMENT_ANCHORS, type EquipmentKind } from './equipment.ts'

const HELD: Partial<Record<EquipmentKind, string[]>> = {
  'flat-bench': ['held'], 'incline-bench': ['heldL', 'heldR'], 'chest-press': ['heldL', 'heldR'], 'cable-stack-side': ['heldL'],
  'cable-stack-rope': ['heldL', 'heldR'], 'lat-pulldown': ['held'], 'hack-squat': ['held'], 'leg-press-45': ['heldL', 'heldR', 'heldFeet'],
  'leg-extension': ['heldL', 'heldR', 'heldShin'], 'lying-leg-curl': ['heldL', 'heldR', 'heldShin'], 'standing-calf': ['held'], 'barbell': ['held'],
}

test.each(Object.keys(EQUIPMENT_ANCHORS) as EquipmentKind[])('%s: fixed parts merged, held kit separate', kind => {
  const g = buildEquipment(kind)
  const held = g.children.filter(c => c.name.startsWith('held')).map(c => c.name).sort()
  if (HELD[kind]) expect(held).toEqual([...HELD[kind]!].sort())
  const fixed = g.children.filter(c => !c.name.startsWith('held'))
  for (const c of fixed) expect(c).toBeInstanceOf(THREE.Mesh)
  expect(new Set(fixed.map(c => (c as THREE.Mesh).material)).size).toBe(fixed.length) // one mesh per material
  expect(fixed.length).toBeLessThanOrEqual(5)
})
