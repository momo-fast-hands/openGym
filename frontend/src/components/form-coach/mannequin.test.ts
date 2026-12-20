import { test, expect, describe } from 'vitest'
import * as THREE from 'three'
import { buildMannequin, applyPose, setGlow } from './mannequin.ts'
import { buildEquipment, EQUIPMENT_ANCHORS } from './equipment.ts'
import { MUSCLES } from '../../lib/muscles.ts'
// @ts-expect-error node's types stay out of the app's tsconfig; vitest runs on node
import { readFileSync } from 'node:fs'
import { parseBody } from './body.ts'
import type { EquipmentKind, Pose } from '../../lib/form-coach/types.ts'

const KINDS = Object.keys(EQUIPMENT_ANCHORS) as EquipmentKind[]
const glowOf = (m: ReturnType<typeof buildMannequin>, id: string) => (m.regions[id]![0]!.material as THREE.MeshStandardMaterial).emissiveIntensity

describe('mannequin', () => {
  test('every MUSCLES id has region meshes on both sides', () => {
    const m = buildMannequin()
    for (const id of MUSCLES) expect(m.regions[id]?.length, id).toBeGreaterThanOrEqual(2)
  })
  test('each muscle keeps a named region per side, hidden until lit; a secondary is paler than a primary', () => {
    const m = buildMannequin()
    for (const id of MUSCLES) {
      for (const side of ['L', 'R']) expect(m.root.getObjectByName(`${id}:${side}`)?.visible, `${id}:${side}`).toBe(false)
    }
    setGlow(m, ['chest'], ['triceps'], 0)
    const color = (id: string) => (m.regions[id]![0]!.material as THREE.MeshStandardMaterial).color
    expect(color('chest').equals(color('triceps'))).toBe(false)
  })
  test('muscle heads lie on the skin: the pec within 2 cm of the chest front, the quads on the thigh', () => {
    const m = buildMannequin()
    const box = (name: string) => { const g = (m.root.getObjectByName(name) as THREE.Mesh).geometry; g.computeBoundingBox(); return g.boundingBox! }
    const pec = box('chest:L') // chest frame: the ribcage front is ~0.105 m
    expect(pec.max.z).toBeGreaterThan(0.09)
    expect(pec.max.z).toBeLessThan(0.125)
    expect(pec.min.x).toBeGreaterThan(0) // left pec stays on the left
    const quad = box('quadriceps:R') // hip frame: thigh radius 0.084 tapering to 0.05
    expect(quad.max.z).toBeLessThan(0.11)
    expect(quad.min.y).toBeGreaterThan(-0.43)
  })
  test('applyPose sets joint rotation in radians', () => {
    const m = buildMannequin()
    applyPose(m, { elbowL: [0, 0, 90] })
    expect(m.joints.elbowL.rotation.z).toBeCloseTo(Math.PI / 2, 9)
  })
  test('applyPose resets joints the pose leaves out and does not mutate the pose', () => {
    const m = buildMannequin()
    const pose: Pose = { kneeL: [60, 0, 0], root: { y: 0.6, z: 0.1, pitch: 20 } }
    const copy = JSON.stringify(pose)
    applyPose(m, pose)
    applyPose(m, { hipR: [10, 0, 0] })
    expect(m.joints.kneeL.rotation.x).toBe(0)
    expect(JSON.stringify(pose)).toBe(copy)
  })
  test('setGlow: primary 0.25+0.75*effort, secondary 0.35x, others 0 and hidden', () => {
    const m = buildMannequin()
    setGlow(m, ['abs'], [], 1)
    setGlow(m, ['chest'], ['triceps'], 1)
    expect(glowOf(m, 'chest')).toBeCloseTo(1, 9)
    expect(glowOf(m, 'triceps')).toBeCloseTo(0.35, 9)
    expect(glowOf(m, 'abs')).toBe(0)
    for (const mesh of m.regions.abs!) expect(mesh.visible).toBe(false)
    for (const mesh of m.regions.chest!) expect(mesh.visible).toBe(true)
    for (const mesh of m.regions.chest!) expect((mesh.material as THREE.MeshStandardMaterial).emissiveIntensity).toBeCloseTo(1, 9)
    setGlow(m, ['chest'], [], 0)
    expect(glowOf(m, 'chest')).toBeCloseTo(0.25, 9)
  })
  test('standing frame: wrist and head-top heights for a 1.78 m adult', () => {
    const m = buildMannequin()
    applyPose(m, {})
    m.root.updateMatrixWorld(true)
    const wrist = m.joints.wristL.getWorldPosition(new THREE.Vector3())
    expect(wrist.y).toBeGreaterThan(0.7)
    expect(wrist.y).toBeLessThan(0.9)
    expect(wrist.x).toBeGreaterThan(0) // left is +x when facing +z
    const head = new THREE.Box3().setFromObject(m.joints.head)
    expect(head.max.y).toBeGreaterThan(1.7)
    expect(head.max.y).toBeLessThan(1.82)
    expect(head.max.z).toBeGreaterThan(0.1) // nose points +z
  })
  test('knee flexion bends the shin backward, elbow flexion brings the forearm forward', () => {
    const m = buildMannequin()
    applyPose(m, { kneeL: [90, 0, 0], elbowL: [90, 0, 0] })
    m.root.updateMatrixWorld(true)
    const v = new THREE.Vector3()
    expect(m.joints.ankleL.getWorldPosition(v).z).toBeLessThan(-0.3)
    expect(m.joints.wristL.getWorldPosition(v).z).toBeGreaterThan(0.2)
  })
})

describe('realistic body (body.bin)', () => {
  const file = readFileSync(new URL('./body.bin', import.meta.url))
  const geo = parseBody(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength))
  test('a 1.65-1.8 m adult standing on the floor, skinned to the 17 joints, its left at +x', () => {
    geo.computeBoundingBox()
    const b = geo.boundingBox!
    expect(b.min.y).toBeGreaterThan(-0.01)
    expect(b.max.y).toBeGreaterThan(1.65)
    expect(b.max.y).toBeLessThan(1.8)
    const m = buildMannequin(geo)
    const body = m.root.getObjectByName('body') as THREE.SkinnedMesh
    expect(body.skeleton.bones.length).toBe(17)
    expect(m.root.getObjectByName('chest:L')).toBeTruthy()
  }, 90_000) // the realistic body builds in ~2 s here, 20+ s on a busy CI runner
  test('the muscles bend with the skin: in a deep hip hinge the glutes stay on the body, not off it like wings', () => {
    const m = buildMannequin(geo)
    const body = m.root.getObjectByName('body') as THREE.SkinnedMesh, glute = m.root.getObjectByName('gluteal:L') as THREE.SkinnedMesh
    expect(glute).toBeInstanceOf(THREE.SkinnedMesh)
    expect(glute.skeleton).toBe(body.skeleton)
    applyPose(m, { hipL: [-85, 0, 0], hipR: [-85, 0, 0] })
    m.root.updateMatrixWorld(true); body.skeleton.update()
    const skin = Array.from({ length: geo.getAttribute('position').count }, (_, i) => body.getVertexPosition(i, new THREE.Vector3()))
    const n = glute.geometry.getAttribute('position').count
    let worst = 0; const ds: number[] = []
    for (let i = 0; i < n; i += 7) {
      const v = glute.getVertexPosition(i, new THREE.Vector3())
      const d = Math.min(...skin.map(p => p.distanceToSquared(v))); worst = Math.max(worst, d); ds.push(Math.sqrt(d))
    }
    ds.sort((a, b) => a - b)
    expect(ds[Math.floor(ds.length * 0.9)]).toBeLessThan(0.035) // the bulk hugs the skin (the wings were ~0.1)
    expect(Math.sqrt(worst)).toBeLessThan(0.08) // the crease, where the skin itself folds, and nothing beyond it
  }, 90_000)
  test('the skin follows the joints: elbow flexion brings the left hand forward', () => {
    const m = buildMannequin(geo)
    const body = m.root.getObjectByName('body') as THREE.SkinnedMesh
    const idx = geo.getAttribute('skinIndex'), w = geo.getAttribute('skinWeight')
    let hand = -1 // the vertex most firmly on the left wrist
    for (let i = 0; i < idx.count; i++) if (idx.getX(i) === 7 && (hand < 0 || w.getX(i) > w.getX(hand))) hand = i
    const at = () => { m.root.updateMatrixWorld(true); body.skeleton.update(); return body.getVertexPosition(hand, new THREE.Vector3()).applyMatrix4(body.matrixWorld) }
    const rest = at()
    expect(rest.x).toBeGreaterThan(0.1)
    applyPose(m, { elbowL: [90, 0, 0] })
    expect(at().z).toBeGreaterThan(rest.z + 0.15)
  }, 90_000) // the realistic body builds in ~2 s here, 20+ s on a busy CI runner
})

describe('equipment', () => {
  test('every kind builds a non-empty group', () => {
    for (const k of KINDS) {
      const g = buildEquipment(k)
      expect(g.children.length, k).toBeGreaterThan(0)
      expect(EQUIPMENT_ANCHORS[k], k).toBeDefined()
    }
  })
  test('kit that moves with the hands is a held child', () => {
    const names = (k: EquipmentKind) => ['held', 'heldL', 'heldR', 'heldFeet', 'heldShin'].filter(n => buildEquipment(k).getObjectByName(n))
    expect(names('incline-bench')).toEqual(['heldL', 'heldR'])
    expect(names('chest-press')).toEqual(['heldL', 'heldR'])
    expect(names('flat-bench')).toEqual(['held'])
    expect(names('cable-stack-high')).toEqual(['held'])
    expect(names('cable-stack-low')).toEqual(['held'])
    expect(names('cable-stack-side')).toEqual(['heldL'])
    expect(names('cable-stack-rope')).toEqual(['heldL', 'heldR'])
    expect(names('lat-pulldown')).toEqual(['held'])
    expect(names('seated-row')).toEqual(['held'])
    expect(names('reverse-fly-machine')).toEqual(['heldL', 'heldR'])
    expect(names('hack-squat')).toEqual(['held'])
    expect(names('standing-calf')).toEqual(['held'])
    expect(names('leg-press-45')).toEqual(['heldL', 'heldR', 'heldFeet'])
    expect(names('leg-extension')).toEqual(['heldL', 'heldR', 'heldShin'])
    expect(names('lying-leg-curl')).toEqual(['heldL', 'heldR', 'heldShin'])
  })
})
