// The form-coach mannequin: a stylised 1.78 m adult built from capsules and spheres on a joint tree.
//
// FRAME (Tasks 11-14 author poses and IK targets in it, equipment.ts uses it too):
//   y up, metres. The mannequin faces +z. Its LEFT side is +x (seen from the front, its left is on your
//   right). Origin = the floor between the feet when standing. Standing pelvis joint is at y 0.95.
//
// ROTATIONS: Pose[joint] = [x, y, z] degrees, applied as a three.js Euler in 'XYZ' order on the joint.
//   [0, 0, 0] everywhere = anatomical standing pose, arms hanging at the sides, palms in.
//   x = flexion (+) / extension (-) on every joint:
//       spine, chest, neck, head, pelvis: + bends forward (pelvis: torso pitches forward over the hips)
//       shoulder, hip: + swings the limb forward;  elbow: + brings the forearm forward/up;
//       knee: + folds the shin backward;  ankle: + lifts the toes (dorsiflexion).
//       So twoBoneIK's `mid` (0 straight .. 180 folded) is directly an elbow/knee x value.
//   z = sideways: limbs + = abduction (away from the midline), mirrored so it means the same on both sides;
//       spine/chest/neck/head/pelvis + = lean to the mannequin's right.
//   y = twist about the bone: limbs + = external rotation (mirrored per side); trunk + = turn to the left.
//   Pose.root = { y, z, pitch }: where the pelvis joint is (metres) and a whole-body pitch about it
//   (degrees, + tips the head toward +z). No root = standing (y 0.95, z 0, pitch 0). Lying on the back
//   on a bench: pitch -90 (head toward -z). Lying face down: pitch +90.
//
// applyPose never mutates the pose it is given (timeline.poseAt may hand out the spec's own arrays).
import * as THREE from 'three'
import type { Joint, Pose } from '../../lib/form-coach/types.ts'
import { MUSCLES } from '../../lib/muscles.ts'

/** Bone lengths and joint offsets in metres, for twoBoneIK and for placing the body on equipment. */
export const SEGMENTS = {
  pelvisY: 0.95, // standing pelvis joint height
  hipX: 0.09, hipDrop: 0.03, // hip joints sit at (±0.09, -0.03) from the pelvis joint
  shoulderX: 0.19, shoulderAbovePelvis: 0.47, // shoulder joints at (±0.19, +0.47) from the pelvis joint
  upperArm: 0.30, forearm: 0.26, hand: 0.08, // hand = wrist to middle of the palm
  thigh: 0.42, shin: 0.42, ankleY: 0.08, footForward: 0.18,
  headTop: 1.78,
} as const

export type Mannequin = { root: THREE.Group; joints: Record<Joint, THREE.Object3D>; regions: Record<string, THREE.Mesh[]> }

const FALLBACK = { body: '#8e8e93', glow: '#ff9f0a' }
// Theme colours from the app's CSS variables, once per build; tests and SSR have no computed style.
export function themeColor(cssVar: string, fallback: string): string {
  try {
    const v = getComputedStyle(document.documentElement).getPropertyValue(cssVar).trim()
    return /^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(v) ? v : fallback
  } catch { return fallback }
}

const geoCache = new Map<string, THREE.BufferGeometry>()
const capsule = (r: number, len: number) => {
  const k = `c${r}:${len}`
  let g = geoCache.get(k)
  if (!g) geoCache.set(k, g = new THREE.CapsuleGeometry(r, len, 4, 10))
  return g
}
const SPHERE = new THREE.SphereGeometry(1, 16, 12) // scaled per mesh into ellipsoids
const REGION_SPHERE = new THREE.SphereGeometry(1, 24, 16) // smoother: a lit region's edge is what the eye follows

const SIDED = new Set<Joint>(['shoulderL', 'shoulderR', 'elbowL', 'elbowR', 'wristL', 'wristR', 'hipL', 'hipR', 'kneeL', 'kneeR', 'ankleL', 'ankleR'])
// Raw three.js +x swings a hanging bone backward; these joints flip it so + is always flexion.
const FLIP_X = new Set<Joint>(['shoulderL', 'shoulderR', 'elbowL', 'elbowR', 'wristL', 'wristR', 'hipL', 'hipR', 'ankleL', 'ankleR'])

type V3 = [number, number, number]
// Muscle regions: id -> [joint side-less name, position, ellipsoid radii]. Positions are for the LEFT
// (+x) side in the parent joint's frame; the right side mirrors x. Trunk regions get both halves.
const REGIONS: Record<string, [string, V3, V3][]> = {
  'trapezius': [['chest', [0.07, 0.21, -0.03], [0.07, 0.035, 0.05]]],
  'chest': [['chest', [0.08, 0.12, 0.085], [0.075, 0.06, 0.04]]],
  'upper-back': [['chest', [0.07, 0.11, -0.09], [0.065, 0.07, 0.035]]],
  'lats': [['chest', [0.12, 0.0, -0.06], [0.05, 0.10, 0.045]]],
  'serratus': [['chest', [0.14, 0.03, 0.04], [0.03, 0.05, 0.04]]],
  'abs': [['spine', [0.035, 0.10, 0.085], [0.035, 0.10, 0.03]]],
  'obliques': [['spine', [0.11, 0.08, 0.03], [0.04, 0.08, 0.06]]],
  'lower-back': [['spine', [0.045, 0.06, -0.08], [0.04, 0.08, 0.03]]],
  'gluteal': [['pelvis', [0.08, -0.04, -0.08], [0.075, 0.08, 0.05]]],
  'hip-flexors': [['pelvis', [0.07, -0.02, 0.08], [0.04, 0.06, 0.03]]],
  'front-delts': [['shoulder', [0.01, -0.02, 0.035], [0.045, 0.06, 0.03]]],
  'side-delts': [['shoulder', [0.04, -0.03, 0], [0.03, 0.06, 0.045]]],
  'rear-delts': [['shoulder', [0.01, -0.02, -0.035], [0.045, 0.06, 0.03]]],
  'biceps': [['shoulder', [0, -0.15, 0.03], [0.035, 0.10, 0.03]]],
  'triceps': [['shoulder', [0, -0.14, -0.03], [0.038, 0.11, 0.032]]],
  'forearm': [['elbow', [0, -0.105, 0], [0.047, 0.075, 0.047]]], // just outside the 0.038 capsule, not through it
  'quadriceps': [['hip', [0, -0.20, 0.04], [0.065, 0.17, 0.05]]],
  'hamstring': [['hip', [0, -0.21, -0.04], [0.06, 0.16, 0.045]]],
  'adductors': [['hip', [-0.045, -0.12, 0], [0.035, 0.11, 0.045]]],
  'calves': [['knee', [0, -0.12, -0.035], [0.045, 0.10, 0.04]]],
  'tibialis': [['knee', [0.012, -0.15, 0.035], [0.022, 0.12, 0.02]]],
}

export function buildMannequin(): Mannequin {
  const bodyColor = themeColor('--grey', FALLBACK.body)
  const glow = themeColor('--orange', FALLBACK.glow)
  const body = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.85, metalness: 0 })
  const root = new THREE.Group()
  root.name = 'mannequin'
  const mover = new THREE.Group() // carries Pose.root
  mover.name = 'mover'
  root.add(mover)

  const joints = {} as Record<Joint, THREE.Object3D>
  const joint = (name: Joint, parent: THREE.Object3D, x: number, y: number, z = 0) => {
    const o = new THREE.Object3D()
    o.name = name
    o.position.set(x, y, z)
    parent.add(o)
    joints[name] = o
    return o
  }
  const mesh = (parent: THREE.Object3D, geo: THREE.BufferGeometry, pos: V3, scale?: V3, mat: THREE.Material = body) => {
    const m = new THREE.Mesh(geo, mat)
    m.position.set(...pos)
    if (scale) m.scale.set(...scale)
    parent.add(m)
    return m
  }
  const S = SEGMENTS

  const pelvis = joint('pelvis', mover, 0, 0)
  const spine = joint('spine', pelvis, 0, 0.10)
  const chest = joint('chest', spine, 0, 0.20)
  const neck = joint('neck', chest, 0, 0.22)
  const head = joint('head', neck, 0, 0.08)
  mesh(pelvis, SPHERE, [0, 0, 0], [0.16, 0.10, 0.11])
  mesh(spine, SPHERE, [0, 0.10, 0], [0.14, 0.14, 0.10])
  mesh(chest, SPHERE, [0, 0.08, 0], [0.17, 0.16, 0.11])
  mesh(neck, capsule(0.05, 0.06), [0, 0.02, 0])
  mesh(head, SPHERE, [0, 0.12, 0.01], [0.095, 0.11, 0.105])
  mesh(head, SPHERE, [0, 0.11, 0.115], [0.018, 0.025, 0.02]) // nose: which way the head faces

  for (const side of ['L', 'R'] as const) {
    const s = side === 'L' ? 1 : -1
    const sh = joint(`shoulder${side}`, chest, s * S.shoulderX, S.shoulderAbovePelvis - 0.30)
    const el = joint(`elbow${side}`, sh, 0, -S.upperArm)
    const wr = joint(`wrist${side}`, el, 0, -S.forearm)
    mesh(sh, SPHERE, [0, 0, 0], [0.055, 0.055, 0.055])
    mesh(sh, capsule(0.045, S.upperArm - 0.09), [0, -S.upperArm / 2, 0])
    mesh(el, capsule(0.038, S.forearm - 0.076), [0, -S.forearm / 2, 0])
    mesh(wr, SPHERE, [0, -0.06, 0], [0.025, 0.06, 0.042])
    const hip = joint(`hip${side}`, pelvis, s * S.hipX, -S.hipDrop)
    const kn = joint(`knee${side}`, hip, 0, -S.thigh)
    const an = joint(`ankle${side}`, kn, 0, -S.shin)
    mesh(hip, capsule(0.07, S.thigh - 0.12), [0, -S.thigh / 2, 0])
    mesh(kn, capsule(0.05, S.shin - 0.08), [0, -S.shin / 2, 0])
    mesh(an, SPHERE, [0, -0.045, 0.06], [0.045, 0.035, 0.125]) // foot, sole on the floor
  }

  const regions: Record<string, THREE.Mesh[]> = {}
  for (const id of MUSCLES) {
    // polygonOffset: a region drawn where it meets its limb wins the depth test instead of z-fighting.
    const mat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.75, metalness: 0, emissive: glow, emissiveIntensity: 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })
    regions[id] = []
    for (const [base, [x, y, z], r] of REGIONS[id] ?? []) {
      for (const side of ['L', 'R'] as const) {
        const s = side === 'L' ? 1 : -1
        const parent = (base === 'chest' || base === 'spine' || base === 'pelvis') ? joints[base] : joints[`${base}${side}` as Joint]
        const m = mesh(parent, REGION_SPHERE, [s * x, y, z], r, mat)
        m.name = `${id}:${side}`
        m.visible = false // shown only while lit (setGlow), so the body keeps a clean silhouette
        regions[id].push(m)
      }
    }
  }
  applyPose({ root, joints, regions }, {})
  return { root, joints, regions }
}

const RAD = Math.PI / 180
export function applyPose(m: Mannequin, pose: Pose): void {
  const r = pose.root
  const mover = m.joints.pelvis.parent!
  mover.position.set(0, r ? r.y : SEGMENTS.pelvisY, r ? r.z : 0)
  mover.rotation.set(r ? r.pitch * RAD : 0, 0, 0)
  for (const name of Object.keys(m.joints) as Joint[]) {
    const a = pose[name]
    const o = m.joints[name]
    if (!a) { o.rotation.set(0, 0, 0); continue }
    const mirror = SIDED.has(name) && name.endsWith('R') ? -1 : 1
    o.rotation.set((FLIP_X.has(name) ? -1 : 1) * a[0] * RAD, mirror * a[1] * RAD, mirror * a[2] * RAD, 'XYZ')
  }
}

/** Light the trained muscles: primary 0.25 + 0.75 * effort, secondary 0.35x that, every other region 0 and hidden. */
export function setGlow(m: Mannequin, primary: string[], secondary: string[], effort: number): void {
  const p = 0.25 + 0.75 * effort
  for (const [id, meshes] of Object.entries(m.regions)) {
    const v = primary.includes(id) ? p : secondary.includes(id) ? 0.35 * p : 0
    for (const mesh of meshes) { (mesh.material as THREE.MeshStandardMaterial).emissiveIntensity = v; mesh.visible = v > 0 }
  }
}
