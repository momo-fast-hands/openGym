import { test, expect, describe } from 'vitest'
import { repLength, phaseAt, poseAt } from './timeline.ts'
import type { FormSpec } from './types.ts'

const spec: FormSpec = {
  id: 'x', equipment: 'barbell',
  poses: {
    top: { elbowL: [0, 0, 0], kneeL: [10, 0, 0], root: { y: 1, z: 0, pitch: 0 } },
    bottom: { elbowL: [90, 20, 0], hipL: [40, 0, 0], root: { y: 0.5, z: 0.2, pitch: 10 } },
  },
  tempo: { lower: 3, bottom: 0.5, lift: 1.5, top: 0.5 },
  breath: { lower: 'inhale', bottom: 'hold', lift: 'exhale', top: 'brace' },
  cues: { lift: 'Drive up' },
  primary: [], secondary: [], mistakes: ['a', 'b', 'c'],
}
const zero: FormSpec = { ...spec, tempo: { lower: 2, bottom: 0, lift: 2, top: 0 } }

describe('timeline', () => {
  test('repLength', () => expect(repLength(spec)).toBe(5.5))
  test('phases and wrap', () => {
    expect(phaseAt(spec, 0).phase).toBe('lower')
    expect(phaseAt(spec, 3.2).phase).toBe('bottom')
    expect(phaseAt(spec, 4).phase).toBe('lift')
    expect(phaseAt(spec, 5.2).phase).toBe('top')
    expect(phaseAt(spec, 5.6).phase).toBe('lower')
    expect(phaseAt(spec, -0.1).phase).toBe('top')
  })
  test('effort, breath, cue, p', () => {
    // Loaded the whole rep: highest at the end of the lift, never slack while lowering, and no jumps.
    expect(phaseAt(spec, 4.25).effort).toBeCloseTo(0.85, 9)
    expect(phaseAt(spec, 1).effort).toBeGreaterThan(0.4)
    const e = (t: number) => phaseAt(spec, t).effort
    const peak = Math.max(...Array.from({ length: 560 }, (_, i) => e(i / 100)))
    expect(peak).toBeCloseTo(e(4.999), 2)
    for (let t = 0; t < 5.6; t += 0.01) expect(Math.abs(e(t + 0.01) - e(t))).toBeLessThan(0.05)
    const l = phaseAt(spec, 4.25)
    expect(l.breath).toBe('exhale'); expect(l.cue).toBe('Drive up'); expect(l.p).toBeCloseTo(0.5, 9)
    expect(phaseAt(spec, 1).cue).toBeUndefined()
  })
  test('poseAt endpoints and middle', () => {
    expect(poseAt(spec, 0).elbowL).toEqual([0, 0, 0])
    expect(poseAt(spec, 3.2)).toEqual({ ...spec.poses.top, ...spec.poses.bottom })
    const e = poseAt(spec, 1.5).elbowL!
    expect(e[0]).toBeGreaterThan(0); expect(e[0]).toBeLessThan(90)
    expect(poseAt(spec, 1.5).root!.y).toBeCloseTo(0.75, 9)
  })
  test('poseAt at t=0 equals top where both define joints', () => {
    expect(poseAt(spec, 0).root).toEqual(spec.poses.top.root)
  })
  test('an optional mid pose is passed through halfway', () => {
    const m: FormSpec = { ...spec, poses: { ...spec.poses, mid: { elbowL: [10, 0, 0] } } }
    expect(poseAt(m, 1.5).elbowL).toEqual([10, 0, 0]) // lower is 3 s: halfway, eased weight 0.5
    expect(poseAt(m, 0).elbowL).toEqual([0, 0, 0])
    expect(poseAt(m, 3.2).elbowL).toEqual([90, 20, 0])
    expect(poseAt(m, 0.75).elbowL![0]).toBeLessThan(10) // between top and mid, not toward bottom
  })
  test('a joint the mid pose leaves out blends straight from top to bottom (no snap halfway)', () => {
    const m: FormSpec = { ...spec, poses: { ...spec.poses, mid: { elbowL: [10, 0, 0] } } }
    const plain = poseAt(spec, 1.5)
    expect(poseAt(m, 1.5).root!.y).toBeCloseTo(plain.root!.y, 9)
    for (const t of [1.4, 1.6]) expect(poseAt(m, t).root!.y).toBeCloseTo(poseAt(spec, t).root!.y, 9)
  })
  test('missing joint is held', () => {
    expect(poseAt(spec, 1.5).kneeL).toEqual([10, 0, 0])
    expect(poseAt(spec, 1.5).hipL).toEqual([40, 0, 0])
  })
  test('zero-length phases do not NaN', () => {
    for (const t of [0, 1, 2, 3, 3.999, 4]) {
      expect(Number.isFinite(phaseAt(zero, t).p)).toBe(true)
      expect(Number.isFinite(poseAt(zero, t).elbowL![0])).toBe(true)
    }
    expect(phaseAt(zero, 2).phase).toBe('lift')
  })
})
