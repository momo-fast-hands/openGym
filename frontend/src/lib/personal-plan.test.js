import { test, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { parsePlan } from './plan-share.js'
const raw = readFileSync(new URL('../../../deploy/personal/israetel-12wk.opengym-plan.json', import.meta.url), 'utf8')
test('personal plan keeps every slot', () => {
  const p = parsePlan(raw, 'lb')
  expect(p.routines.map(r => r.name)).toEqual(['Chest + Triceps', 'Back + Biceps', 'Quads + Hamstrings', 'Shoulders + Arms'])
  expect(p.routines.map(r => r.ex.length)).toEqual([5, 6, 6, 7])
  expect(p.routines.every(r => r.prog === 'double')).toBe(true)
  expect(p.routines[0].ex[0]).toMatchObject({ id: '0314', sets: 3, repsMin: 6, repsMax: 10, restSec: 150 })
})
