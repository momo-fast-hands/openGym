// The form-coach mannequin: a stylised 1.78 m adult, lathed tapered limbs and torso on a joint tree.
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

const FALLBACK = { body: '#bdb6ac', glow: '#30d158' }
// Theme colours from the app's CSS variables, once per build; tests and SSR have no computed style.
export function themeColor(cssVar: string, fallback: string): string {
  try {
    const v = getComputedStyle(document.documentElement).getPropertyValue(cssVar).trim()
    return /^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(v) ? v : fallback
  } catch { return fallback }
}

type V3 = [number, number, number]
// Body parts are lathed from a radius profile ([y, radius] pairs, metres, in the part's joint frame) and
// shared by every build: a smooth spline through the profile, rounded caps at both ends.
const geoCache = new Map<string, THREE.BufferGeometry>()
const lathe = (prof: [number, number][]) => {
  const k = JSON.stringify(prof)
  let g = geoCache.get(k)
  if (g) return g
  const pts = [...prof].sort((a, b) => a[0] - b[0])
  const [y0, r0] = pts[0]!, [y1, r1] = pts[pts.length - 1]!
  const ctrl = [[0, y0 - r0 * 0.85], [r0 * 0.7, y0 - r0 * 0.55], ...pts.map(([y, r]) => [r, y]), [r1 * 0.7, y1 + r1 * 0.55], [0, y1 + r1 * 0.85]]
  geoCache.set(k, g = new THREE.LatheGeometry(new THREE.SplineCurve(ctrl.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(32), 24))
  return g
}
const SPHERE = new THREE.SphereGeometry(1, 24, 16) // scaled per mesh into ellipsoids

const SIDED = new Set<Joint>(['shoulderL', 'shoulderR', 'elbowL', 'elbowR', 'wristL', 'wristR', 'hipL', 'hipR', 'kneeL', 'kneeR', 'ankleL', 'ankleR'])
// Raw three.js +x swings a hanging bone backward; these joints flip it so + is always flexion.
const FLIP_X = new Set<Joint>(['shoulderL', 'shoulderR', 'elbowL', 'elbowR', 'wristL', 'wristR', 'hipL', 'hipR', 'ankleL', 'ankleR'])

// Muscle regions: id -> [joint side-less name, position, ellipsoid radii, rotation in degrees?]. Positions are
// for the LEFT (+x) side in the parent joint's frame; the right side mirrors x (and the y/z turns).
// Each sits a few millimetres proud of the body so a lit muscle reads as a shape on it, not a stain.
const REGIONS: Record<string, [string, V3, V3, V3?][]> = {
  'trapezius': [['chest', [0.06, 0.205, -0.025], [0.08, 0.035, 0.055], [0, 0, -22]]],
  'chest': [['chest', [0.075, 0.115, 0.07], [0.08, 0.062, 0.042], [0, 0, -12]]], // the fan from breastbone to armpit
  'upper-back': [['chest', [0.065, 0.12, -0.07], [0.075, 0.075, 0.04]]],
  'lats': [['chest', [0.105, -0.01, -0.055], [0.05, 0.145, 0.05], [0, 0, -22]]], // a wing from the armpit down to the lower back
  'serratus': [['chest', [0.135, 0.03, 0.045], [0.032, 0.055, 0.035]]],
  'abs': [['spine', [0.035, 0.10, 0.068], [0.036, 0.115, 0.03]]],
  'obliques': [['spine', [0.1, 0.08, 0.025], [0.04, 0.085, 0.06]]],
  'lower-back': [['spine', [0.04, 0.07, -0.068], [0.036, 0.095, 0.03]]],
  'gluteal': [['pelvis', [0.075, -0.065, -0.07], [0.082, 0.088, 0.06]]],
  'hip-flexors': [['pelvis', [0.075, -0.03, 0.075], [0.04, 0.06, 0.03]]],
  'front-delts': [['shoulder', [0.012, -0.035, 0.035], [0.046, 0.07, 0.034]]],
  'side-delts': [['shoulder', [0.045, -0.04, 0], [0.034, 0.07, 0.048]]],
  'rear-delts': [['shoulder', [0.012, -0.035, -0.035], [0.046, 0.07, 0.034]]],
  'biceps': [['shoulder', [0, -0.15, 0.025], [0.037, 0.095, 0.034]]],
  'triceps': [['shoulder', [0, -0.135, -0.025], [0.041, 0.11, 0.036]]],
  'forearm': [['elbow', [0, -0.085, 0.004], [0.044, 0.085, 0.044]]],
  'quadriceps': [['hip', [0, -0.19, 0.035], [0.072, 0.175, 0.058]], ['hip', [-0.03, -0.34, 0.035], [0.036, 0.055, 0.036]]], // + the teardrop above the knee
  'hamstring': [['hip', [0, -0.215, -0.035], [0.064, 0.165, 0.052]]],
  'adductors': [['hip', [-0.045, -0.12, 0], [0.04, 0.11, 0.05]]],
  'calves': [['knee', [0, -0.11, -0.025], [0.05, 0.1, 0.045]]],
  'tibialis': [['knee', [0.012, -0.15, 0.03], [0.022, 0.12, 0.024]]],
}

export function buildMannequin(): Mannequin {
  const bodyColor = FALLBACK.body // a light warm grey that reads on both the dark and the light stage
  const glow = themeColor('--acc', FALLBACK.glow) // the body map's colour
  const body = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.78, metalness: 0 })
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
  const RADV = Math.PI / 180
  const mesh = (parent: THREE.Object3D, geo: THREE.BufferGeometry, pos: V3, scale?: V3, mat: THREE.Material = body, rot?: V3) => {
    const m = new THREE.Mesh(geo, mat)
    m.position.set(...pos)
    if (scale) m.scale.set(...scale)
    if (rot) m.rotation.set(rot[0] * RADV, rot[1] * RADV, rot[2] * RADV)
    m.castShadow = true
    parent.add(m)
    return m
  }
  const S = SEGMENTS

  const pelvis = joint('pelvis', mover, 0, 0)
  const spine = joint('spine', pelvis, 0, 0.10)
  const chest = joint('chest', spine, 0, 0.20)
  const neck = joint('neck', chest, 0, 0.22)
  const head = joint('head', neck, 0, 0.08)
  // Torso: hips, a narrower waist, then a ribcage that widens to the shoulders; flattened front to back.
  mesh(pelvis, lathe([[-0.13, 0.1], [-0.07, 0.142], [0, 0.148], [0.07, 0.134], [0.13, 0.128]]), [0, 0, 0], [1, 1, 0.7])
  mesh(pelvis, SPHERE, [0.068, -0.065, -0.06], [0.074, 0.08, 0.055]) // buttocks
  mesh(pelvis, SPHERE, [-0.068, -0.065, -0.06], [0.074, 0.08, 0.055])
  mesh(spine, lathe([[-0.03, 0.132], [0.07, 0.122], [0.15, 0.128], [0.22, 0.14]]), [0, 0, 0], [1, 1, 0.66])
  mesh(chest, lathe([[-0.06, 0.135], [0.02, 0.15], [0.11, 0.175], [0.18, 0.172], [0.225, 0.11], [0.245, 0.06]]), [0, 0, 0], [1, 1, 0.6])
  for (const s of [1, -1]) mesh(chest, SPHERE, [s * 0.12, 0.185, -0.005], [0.085, 0.045, 0.065], body, [0, 0, s * -14]) // the yoke from neck to shoulder, so the arms don't hang off balls
  mesh(neck, lathe([[-0.06, 0.068], [0.02, 0.052], [0.09, 0.048]]), [0, 0, 0])
  mesh(head, SPHERE, [0, 0.125, -0.005], [0.088, 0.105, 0.1]) // cranium
  mesh(head, SPHERE, [0, 0.065, 0.035], [0.066, 0.06, 0.07]) // jaw and chin
  mesh(head, SPHERE, [0, 0.1, 0.1], [0.016, 0.026, 0.022]) // nose: which way the head faces
  for (const s of [1, -1]) mesh(head, SPHERE, [s * 0.088, 0.105, -0.005], [0.014, 0.028, 0.02]) // ears

  for (const side of ['L', 'R'] as const) {
    const s = side === 'L' ? 1 : -1
    const sh = joint(`shoulder${side}`, chest, s * S.shoulderX, S.shoulderAbovePelvis - 0.30)
    const el = joint(`elbow${side}`, sh, 0, -S.upperArm)
    const wr = joint(`wrist${side}`, el, 0, -S.forearm)
    mesh(sh, SPHERE, [s * 0.008, -0.03, 0], [0.058, 0.08, 0.058]) // the deltoid's cap, sloping into the trapezius
    mesh(sh, lathe([[0, 0.05], [-0.1, 0.048], [-0.22, 0.04], [-0.3, 0.036]]), [0, 0, 0])
    mesh(el, SPHERE, [0, 0, 0], [0.035, 0.035, 0.035])
    mesh(el, lathe([[0, 0.037], [-0.06, 0.042], [-0.17, 0.032], [-0.255, 0.025]]), [0, 0, 0])
    // A mitten hand, palm toward the body when the arm hangs: palm, fingers, and the thumb forward.
    mesh(wr, SPHERE, [0, -0.05, 0.004], [0.022, 0.05, 0.043])
    mesh(wr, SPHERE, [-s * 0.004, -0.105, 0.002], [0.018, 0.042, 0.039])
    mesh(wr, lathe([[0, 0.012], [-0.04, 0.01]]), [-s * 0.008, -0.03, 0.035], undefined, body, [-35, 0, 0])
    const hip = joint(`hip${side}`, pelvis, s * S.hipX, -S.hipDrop)
    const kn = joint(`knee${side}`, hip, 0, -S.thigh)
    const an = joint(`ankle${side}`, kn, 0, -S.shin)
    mesh(hip, lathe([[0.01, 0.084], [-0.08, 0.08], [-0.25, 0.066], [-0.4, 0.05]]), [0, 0, 0])
    mesh(kn, SPHERE, [0, 0, 0.005], [0.052, 0.054, 0.054])
    mesh(kn, lathe([[0, 0.05], [-0.09, 0.054], [-0.2, 0.044], [-0.36, 0.031], [-0.4, 0.03]]), [0, 0, -0.005])
    mesh(an, SPHERE, [0, -0.005, 0], [0.032, 0.035, 0.035])
    mesh(an, SPHERE, [0, -0.05, 0.075], [0.045, 0.03, 0.11]) // foot, sole on the floor
    mesh(an, SPHERE, [0, -0.045, -0.012], [0.036, 0.035, 0.042]) // heel
  }

  const regions: Record<string, THREE.Mesh[]> = {}
  const strong = new THREE.Color(glow), soft = new THREE.Color(bodyColor).lerp(strong, 0.45)
  for (const id of MUSCLES) {
    // polygonOffset: a region drawn where it meets its limb wins the depth test instead of z-fighting.
    const mat = new THREE.MeshStandardMaterial({ color: strong, roughness: 0.5, metalness: 0, emissive: glow, emissiveIntensity: 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })
    mat.userData = { strong, soft } // setGlow: the full accent for a primary muscle, a paler one for a secondary
    regions[id] = []
    for (const [base, [x, y, z], r, rot] of REGIONS[id] ?? []) {
      for (const side of ['L', 'R'] as const) {
        const s = side === 'L' ? 1 : -1
        const parent = (base === 'chest' || base === 'spine' || base === 'pelvis') ? joints[base] : joints[`${base}${side}` as Joint]
        const m = mesh(parent, SPHERE, [s * x, y, z], r, mat, rot && [rot[0], s * rot[1], s * rot[2]])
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
    for (const mesh of meshes) {
      const mat = mesh.material as THREE.MeshStandardMaterial
      mat.emissiveIntensity = v
      mat.color.copy(primary.includes(id) ? mat.userData.strong : mat.userData.soft)
      mesh.visible = v > 0
    }
  }
}
