import { describe, it, expect } from 'vitest'
import fc from 'fast-check'
import { twoBoneIK } from './ik.ts'

const rad = (d: number) => (d * Math.PI) / 180

describe('twoBoneIK', () => {
  // dist is clamped 1e-3 inside reach; bend grows ~sqrt(margin), so "straight" is ~6.6 deg for 0.3m bones, not 0.
  it('straight chain has ~0 mid bend (within clamp margin)', () => {
    expect(twoBoneIK(0.3, 0.3, 0.6).mid).toBeLessThan(7)
  })
  it('equilateral gives 120 deg mid', () => {
    expect(twoBoneIK(0.3, 0.3, 0.3).mid).toBeCloseTo(120, 6)
  })
  it('over-reach is finite and equals the straight result', () => {
    const r = twoBoneIK(0.3, 0.3, 5)
    expect(Number.isFinite(r.root) && Number.isFinite(r.mid)).toBe(true)
    expect(r).toEqual(twoBoneIK(0.3, 0.3, 0.6))
  })
  it('end point lands on the target direction at the clamped distance', () => {
    fc.assert(
      fc.property(
        fc.double({ min: 0.05, max: 1, noNaN: true }),
        fc.double({ min: 0.05, max: 1, noNaN: true }),
        fc.double({ min: 0, max: 3, noNaN: true }),
        (u, l, d) => {
          const { root, mid } = twoBoneIK(u, l, d)
          const cd = Math.min(Math.max(d, Math.abs(u - l) + 1e-3), u + l - 1e-3)
          const a = rad(root)
          const b = a - rad(mid) // lower bends back toward the axis
          const x = u * Math.cos(a) + l * Math.cos(b)
          const y = u * Math.sin(a) + l * Math.sin(b)
          expect(Math.hypot(x, y)).toBeCloseTo(cd, 6)
          expect(Math.abs(y)).toBeLessThan(1e-6)
        },
      ),
    )
  })
})
