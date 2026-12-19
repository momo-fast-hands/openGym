// Shared checks for every registered 3D form spec (Tasks 11-14 add specs; these apply to all of them).
import { test, expect, describe } from 'vitest'
import * as THREE from 'three'
import { SPECS, hasFormSpec, loadFormSpec } from '../../../components/form-coach/registry.ts'
import { buildMannequin, applyPose } from '../../../components/form-coach/mannequin.ts'
import { EQUIPMENT_ANCHORS } from '../../../components/form-coach/equipment.ts'
import { poseAt } from '../timeline.ts'
import { MUSCLES } from '../../muscles.ts'
import { builtinById } from '../../exercises.ts'
import de from '../../../locales/de.js'
import type { EquipmentKind, FormSpec, Joint, Phase } from '../types.ts'

const ids = Object.keys(SPECS)
// Machines whose handles sit at one end of the rep, and which pose that is (top = t 0). Pressing
// machines rest at lockout here; the pulling machines' anchors are the arms-out stretch (bottom).
const FIXED_HANDLES: Partial<Record<EquipmentKind, 'top' | 'bottom'>> = {
  'chest-press': 'top', 'shoulder-press': 'top', 'lat-pulldown': 'bottom', 'seated-row': 'bottom', 'reverse-fly-machine': 'bottom',
}
type V3 = [number, number, number]
const CABLE_LINE: Partial<Record<EquipmentKind, 'vertical' | 'horizontal'>> = { 'lat-pulldown': 'vertical', 'seated-row': 'horizontal' }
// World position of each side's joint at the top (t 0) and the bottom (middle of the bottom pause).
function jointsAt(spec: FormSpec, key: 'top' | 'bottom', joint: 'wrist' | 'ankle'): Record<'L' | 'R', THREE.Vector3> {
  const m = buildMannequin()
  applyPose(m, poseAt(spec, key === 'top' ? 0 : spec.tempo.lower + spec.tempo.bottom / 2))
  m.root.updateMatrixWorld(true)
  const at = (side: 'L' | 'R') => m.joints[`${joint}${side}` as Joint].getWorldPosition(new THREE.Vector3())
  return { L: at('L'), R: at('R') }
}
const off = (v: THREE.Vector3, target: V3) => v.distanceTo(new THREE.Vector3(...target))
const specs: FormSpec[] = await Promise.all(ids.map(loadFormSpec))

test('the Monday exercises have a spec', () => {
  for (const id of ['0314', '0577', '0188', '0241', '2188']) expect(hasFormSpec(id), id).toBe(true)
})
test('the Tuesday exercises have a spec', () => {
  for (const id of ['0150', '9698', '0861', '0602', '0318', '0313']) expect(hasFormSpec(id), id).toBe(true)
})

describe.each(specs.map(s => [s.id, s] as const))('spec %s', (id, spec) => {
  test('the id is a catalogue exercise', () => {
    expect(builtinById(id)?.id).toBe(id)
  })
  test('muscles are MUSCLES ids, no secondary repeats a primary', () => {
    expect(spec.primary.length).toBeGreaterThan(0)
    for (const m of [...spec.primary, ...spec.secondary]) expect(MUSCLES, m).toContain(m)
    for (const m of spec.secondary) expect(spec.primary, m).not.toContain(m)
  })
  test('three mistakes', () => expect(spec.mistakes.length).toBe(3))
  test('controlled lowering: lower >= 2 s, lift <= 2 s', () => {
    expect(spec.tempo.lower).toBeGreaterThanOrEqual(2)
    expect(spec.tempo.lift).toBeLessThanOrEqual(2)
  })
  test('every phase has a breath; cues are non-empty with no em dash', () => {
    for (const ph of ['lower', 'bottom', 'lift', 'top'] as Phase[]) {
      expect(['inhale', 'exhale', 'hold', 'brace'], ph).toContain(spec.breath[ph])
      const cue = spec.cues[ph]
      if (cue !== undefined) { expect(cue.trim(), ph).not.toBe(''); expect(cue, ph).not.toContain('\u2014') }
    }
    for (const s of spec.mistakes) { expect(s.trim()).not.toBe(''); expect(s).not.toContain('\u2014') }
  })
  test('cues and mistakes are in the locale packs (they render through t())', () => {
    for (const s of [...Object.values(spec.cues), ...spec.mistakes]) expect(Object.hasOwn(de, s!), s).toBe(true)
  })
  // Regression guard: the spec's own wrist targets (taken from its poses when it was written).
  test.runIf(spec.hands)('the wrists reach the spec targets at the top and the bottom (5 cm)', () => {
    for (const key of ['top', 'bottom'] as const) {
      const w = jointsAt(spec, key, 'wrist')
      for (const side of ['L', 'R'] as const) {
        const target = spec.hands![key]?.[side]
        if (target) expect(off(w[side], target), `${key} ${side}`).toBeLessThan(0.05)
      }
    }
  })
  // Contact with the equipment, from outside the spec: feet anchors are ankle joints.
  test.runIf(EQUIPMENT_ANCHORS[spec.equipment].feet)('the ankles stay on the equipment feet anchors (5 cm)', () => {
    const feet = EQUIPMENT_ANCHORS[spec.equipment].feet!
    for (const key of ['top', 'bottom'] as const) {
      const a = jointsAt(spec, key, 'ankle')
      for (const side of ['L', 'R'] as const) expect(off(a[side], feet[side]), `${key} ${side}`).toBeLessThan(0.05)
    }
  })
  // The cable runs the way the machine pulls: down from overhead on a pulldown, level on a seated row.
  test.runIf(CABLE_LINE[spec.equipment])('the cable from the pulley to the hands runs the right way at the stretch (20 degrees)', () => {
    const w = jointsAt(spec, 'bottom', 'wrist'), mid = w.L.clone().add(w.R).multiplyScalar(0.5)
    const d = mid.sub(new THREE.Vector3(...EQUIPMENT_ANCHORS[spec.equipment].pulleys![0]!)).normalize()
    const fromVertical = Math.acos(Math.abs(d.y)) * 180 / Math.PI
    expect(CABLE_LINE[spec.equipment] === 'vertical' ? fromVertical : 90 - fromVertical).toBeLessThan(20)
  })
  test.runIf(FIXED_HANDLES[spec.equipment])('the wrists start on the machine handle anchors (5 cm)', () => {
    const key = FIXED_HANDLES[spec.equipment]!, handles = EQUIPMENT_ANCHORS[spec.equipment].handles!
    const w = jointsAt(spec, key, 'wrist')
    for (const side of ['L', 'R'] as const) expect(off(w[side], handles[side]), `${key} ${side}`).toBeLessThan(0.05)
  })
})
