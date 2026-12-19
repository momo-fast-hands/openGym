// Shared checks for every registered 3D form spec (Tasks 11-14 add specs; these apply to all of them).
import { test, expect, describe } from 'vitest'
import * as THREE from 'three'
import { SPECS, hasFormSpec, loadFormSpec } from '../../../components/form-coach/registry.ts'
import { buildMannequin, applyPose } from '../../../components/form-coach/mannequin.ts'
import { poseAt } from '../timeline.ts'
import { MUSCLES } from '../../muscles.ts'
import { builtinById } from '../../exercises.ts'
import de from '../../../locales/de.js'
import type { FormSpec, Phase } from '../types.ts'

const ids = Object.keys(SPECS)
const specs: FormSpec[] = await Promise.all(ids.map(loadFormSpec))

test('the Monday exercises have a spec', () => {
  for (const id of ['0314', '0577', '0188', '0241', '2188']) expect(hasFormSpec(id), id).toBe(true)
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
  test.runIf(spec.hands)('the wrists reach their targets at the top and the bottom (5 cm)', () => {
    const m = buildMannequin()
    const at = { top: 0, bottom: spec.tempo.lower + spec.tempo.bottom / 2 }
    for (const key of ['top', 'bottom'] as const) {
      applyPose(m, poseAt(spec, at[key]))
      m.root.updateMatrixWorld(true)
      for (const side of ['L', 'R'] as const) {
        const target = spec.hands![key]?.[side]
        if (!target) continue
        const d = m.joints[`wrist${side}`].getWorldPosition(new THREE.Vector3()).distanceTo(new THREE.Vector3(...target))
        expect(d, `${key} ${side}`).toBeLessThan(0.05)
      }
    }
  })
})
