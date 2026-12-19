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
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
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

// The look of the exercise clips: pale skin, dark shorts and hair, the working muscles in anatomy red.
const LOOK = { skin: '#ecd2bf', shorts: '#4d5057', hair: '#3a3634', muscle: '#c8402f' }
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

// Muscle heads, so a lit muscle reads as anatomy rather than a lump: each head is a belly swept from its
// origin to its insertion, tapering into a tendon at both ends, snapped onto the body's surface along `out`
// so it follows the body's curve, and striped along its length like muscle fibres.
// [parent joint without side, from, to, width, thickness, out, profile?]: points for the LEFT (+x) side in the
// parent joint's frame (the right side mirrors x), metres. profile < 1 makes a blunter belly (the abs' blocks).
type Head = [string, V3, V3, number, number, V3, number?]
const F: V3 = [0, 0, 1], BK: V3 = [0, 0, -1]
const HEADS: Record<string, Head[]> = {
  'trapezius': [
    ['chest', [0.02, 0.29, -0.03], [0.165, 0.205, -0.01], 0.085, 0.02, [0.2, 0.8, -0.5]], // upper: neck to shoulder
    ['chest', [0.01, 0.2, -0.08], [0.16, 0.19, -0.03], 0.076, 0.015, [0, 0.3, -1]],
    ['chest', [0.01, 0.04, -0.1], [0.1, 0.16, -0.08], 0.068, 0.013, BK], // lower, up to the shoulder blade
  ],
  'chest': [ // pec major: a fan from collarbone and breastbone, converging on the upper arm
    ['chest', [0.04, 0.205, 0.08], [0.16, 0.16, 0.06], 0.068, 0.018, F],
    ['chest', [0.012, 0.16, 0.1], [0.16, 0.15, 0.06], 0.076, 0.022, F],
    ['chest', [0.012, 0.11, 0.1], [0.16, 0.14, 0.06], 0.076, 0.025, F],
    ['chest', [0.03, 0.055, 0.1], [0.155, 0.13, 0.06], 0.068, 0.02, F],
  ],
  'upper-back': [
    ['chest', [0.01, 0.15, -0.1], [0.085, 0.07, -0.1], 0.068, 0.015, BK], // rhomboids
    ['chest', [0.06, 0.13, -0.1], [0.155, 0.155, -0.05], 0.076, 0.018, [0.3, 0, -1]], // infraspinatus
    ['chest', [0.09, 0.05, -0.09], [0.155, 0.12, -0.04], 0.051, 0.018, [0.5, 0, -0.85]], // teres major
  ],
  'lats': [ // one sheet from the armpit fanning down to the spine and the hip bone; the heads overlap, blunt at the spine
    ['chest', [0.02, 0.06, -0.1], [0.15, 0.12, -0.03], 0.09, 0.015, BK, 0.5],
    ['chest', [0.02, -0.05, -0.1], [0.15, 0.11, -0.03], 0.1, 0.018, BK, 0.5],
    ['chest', [0.03, -0.16, -0.095], [0.148, 0.1, -0.025], 0.1, 0.018, [0.4, 0, -0.9], 0.5],
    ['chest', [0.07, -0.25, -0.08], [0.145, 0.09, -0.015], 0.09, 0.018, [0.6, 0, -0.8], 0.5],
  ],
  'serratus': [0, 1, 2, 3].map(k => ['chest', [0.12, k * 0.035 - 0.01, 0.075], [0.165, k * 0.03 + 0.04, 0.02], 0.034, 0.013, [0.6, 0, 0.8]] as Head), // the fingers along the ribs
  'abs': [ // rectus abdominis: the blocks of a six-pack, plus the long lower one
    ['spine', [0.03, 0.24, 0.08], [0.03, 0.17, 0.08], 0.052, 0.014, F, 0.2],
    ['spine', [0.03, 0.162, 0.08], [0.03, 0.092, 0.08], 0.052, 0.015, F, 0.2],
    ['spine', [0.03, 0.084, 0.08], [0.03, 0.014, 0.08], 0.05, 0.015, F, 0.2],
    ['spine', [0.028, 0.006, 0.08], [0.02, -0.13, 0.09], 0.046, 0.014, F, 0.35],
  ],
  'obliques': [ // external oblique: down and forward, like hands in the pockets
    ['spine', [0.135, 0.22, 0.03], [0.075, 0.08, 0.075], 0.06, 0.015, [0.7, 0, 0.7]],
    ['spine', [0.135, 0.15, 0.02], [0.08, 0.02, 0.07], 0.06, 0.015, [0.75, 0, 0.65]],
    ['spine', [0.13, 0.08, 0.0], [0.09, -0.05, 0.06], 0.06, 0.015, [0.8, 0, 0.6]],
  ],
  'lower-back': [ // the erector columns either side of the spine
    ['spine', [0.03, -0.1, -0.08], [0.03, 0.25, -0.08], 0.051, 0.02, BK, 0.7],
    ['spine', [0.065, -0.06, -0.075], [0.07, 0.22, -0.075], 0.043, 0.015, [0.3, 0, -1], 0.7],
  ],
  'gluteal': [ // gluteus maximus as two broad overlapping bands, sacrum down and out to the thigh; medius above on the hip
    ['pelvis', [0.025, -0.01, -0.1], [0.13, -0.12, -0.05], 0.11, 0.013, [0.3, 0, -1], 0.5],
    ['pelvis', [0.025, -0.09, -0.105], [0.115, -0.15, -0.05], 0.1, 0.012, [0.3, -0.2, -1], 0.5],
    ['pelvis', [0.09, 0.07, -0.05], [0.14, -0.05, -0.01], 0.085, 0.012, [0.8, 0, -0.6], 0.5],
  ],
  'hip-flexors': [
    ['pelvis', [0.085, 0.05, 0.08], [0.06, -0.1, 0.09], 0.06, 0.015, F],
    ['pelvis', [0.12, 0.03, 0.04], [0.135, -0.12, 0.03], 0.051, 0.015, [0.8, 0, 0.6]], // tensor fasciae latae
  ],
  'front-delts': [
    ['shoulder', [0.0, 0.03, 0.04], [0.035, -0.14, 0.03], 0.06, 0.018, [0.3, 0, 1]],
    ['shoulder', [-0.025, 0.02, 0.035], [0.03, -0.13, 0.03], 0.043, 0.015, [0, 0, 1]],
  ],
  'side-delts': [-0.022, 0, 0.022].map(z => ['shoulder', [0.04, 0.04, z], [0.05, -0.14, z * 0.4], 0.044, 0.018, [1, 0.2, z * 10]] as Head), // multipennate
  'rear-delts': [
    ['shoulder', [0.0, 0.03, -0.04], [0.035, -0.14, -0.03], 0.06, 0.018, [0.3, 0, -1]],
    ['shoulder', [-0.025, 0.02, -0.035], [0.03, -0.13, -0.03], 0.043, 0.015, [0, 0, -1]],
  ],
  'biceps': [ // long and short heads, joining in one tendon at the elbow
    ['shoulder', [0.014, -0.05, 0.045], [0.0, -0.285, 0.035], 0.051, 0.025, [0.3, 0, 1]],
    ['shoulder', [-0.016, -0.05, 0.045], [-0.002, -0.285, 0.035], 0.051, 0.025, [-0.3, 0, 1]],
  ],
  'triceps': [ // the horseshoe: long, lateral and medial heads
    ['shoulder', [-0.008, -0.04, -0.04], [0.0, -0.285, -0.035], 0.054, 0.025, BK],
    ['shoulder', [0.032, -0.04, -0.03], [0.012, -0.22, -0.04], 0.051, 0.022, [0.6, 0, -0.8]],
    ['shoulder', [-0.03, -0.13, -0.03], [-0.01, -0.28, -0.035], 0.041, 0.018, [-0.6, 0, -0.8]],
  ],
  'forearm': [
    ['elbow', [0.03, 0.03, 0.02], [0.015, -0.2, 0.02], 0.048, 0.02, [0.7, 0, 0.7]], // brachioradialis, thumb side
    ['elbow', [-0.02, -0.01, 0.025], [-0.01, -0.2, 0.015], 0.048, 0.018, [-0.5, 0, 0.85]], // wrist flexors
    ['elbow', [-0.03, -0.01, 0.0], [-0.015, -0.2, 0.0], 0.041, 0.015, [-1, 0, 0]],
    ['elbow', [0.02, -0.01, -0.03], [0.01, -0.2, -0.02], 0.048, 0.018, [0.5, 0, -0.85]], // extensors
  ],
  'quadriceps': [
    ['hip', [0.0, -0.06, 0.07], [0.0, -0.385, 0.05], 0.068, 0.025, F, 0.8], // rectus femoris
    ['hip', [0.055, -0.06, 0.03], [0.035, -0.37, 0.03], 0.076, 0.025, [0.9, 0, 0.4]], // vastus lateralis
    ['hip', [-0.04, -0.22, 0.04], [-0.022, -0.385, 0.045], 0.068, 0.027, [-0.6, 0, 0.8], 0.7], // vastus medialis, the teardrop
  ],
  'hamstring': [
    ['hip', [0.03, -0.05, -0.06], [0.045, -0.385, -0.035], 0.061, 0.022, [0.4, 0, -1]], // biceps femoris
    ['hip', [-0.015, -0.05, -0.06], [-0.035, -0.385, -0.035], 0.054, 0.022, BK], // semitendinosus
    ['hip', [-0.035, -0.15, -0.05], [-0.04, -0.37, -0.03], 0.051, 0.02, [-0.5, 0, -0.85]], // semimembranosus
  ],
  'adductors': [
    ['hip', [-0.06, -0.02, 0.02], [-0.04, -0.3, 0.0], 0.065, 0.018, [-1, 0, 0.2]],
    ['hip', [-0.06, -0.02, -0.01], [-0.035, -0.2, -0.02], 0.054, 0.015, [-1, 0, -0.2]],
    ['hip', [-0.06, -0.03, 0.0], [-0.045, -0.4, -0.01], 0.031, 0.01, [-1, 0, 0]], // gracilis
  ],
  'calves': [
    ['knee', [-0.025, -0.03, -0.045], [-0.008, -0.22, -0.035], 0.071, 0.027, [-0.3, 0, -1], 0.8], // gastrocnemius, inner head
    ['knee', [0.025, -0.03, -0.045], [0.01, -0.2, -0.035], 0.061, 0.025, [0.3, 0, -1], 0.8], // outer head
    ['knee', [0, -0.15, -0.03], [0, -0.33, -0.03], 0.085, 0.015, BK], // soleus underneath
    ['knee', [0, -0.29, -0.03], [0, -0.41, -0.045], 0.027, 0.007, BK], // Achilles tendon
  ],
  'tibialis': [['knee', [0.02, -0.06, 0.04], [0.005, -0.34, 0.03], 0.041, 0.015, [0.4, 0, 0.9]]],
}

// Fibres along each head: fine dark lines around the belly, so the stripes run lengthwise.
let fibres: THREE.Texture | null | undefined
function fibreTexture(): THREE.Texture | null {
  if (fibres !== undefined) return fibres
  const c = typeof document === 'undefined' ? null : document.createElement('canvas')
  const g = c?.getContext?.('2d')
  if (!c || !g) return (fibres = null) // tests: no canvas, plain material
  c.width = 128; c.height = 4
  g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 4)
  for (let x = 0, k = 0; x < 128; x += 2 + (k % 3), k++) { g.fillStyle = `rgba(0,0,0,${0.16 + (k * 7 % 5) * 0.05})`; g.fillRect(x, 0, 1, 4) }
  fibres = new THREE.CanvasTexture(c)
  fibres.wrapS = THREE.RepeatWrapping
  fibres.repeat.set(3, 1)
  fibres.colorSpace = THREE.SRGBColorSpace
  return fibres
}

const ray = new THREE.Raycaster()
/** One head's belly in its parent joint's frame (world matrices must be current, in the rest pose). */
type Weights = Map<number, number> // bone index to weight
type Conform = { weightsOf: (hit: THREE.Intersection | undefined) => Weights; near: (box: THREE.Box3) => THREE.Mesh }
function belly(parent: THREE.Object3D, skin: THREE.Object3D[], s: number, [, from, to, w, th, out, prof = 0.55]: Head, thick = 1, onPart: (hit: THREE.Intersection) => boolean = () => true,
  conform?: Conform): THREE.BufferGeometry {
  const weightsOf = conform?.weightsOf
  const mir = (v: V3) => new THREE.Vector3(s * v[0], v[1], v[2])
  const a = mir(from), b = mir(to), o = mir(out).normalize()
  const oW = o.clone().transformDirection(parent.matrixWorld)
  const ws: Weights[] = []
  const pts = [0, 0.25, 0.5, 0.75, 1].map(t => { // five points of the line, dropped onto the skin along `out`
    const p = a.clone().lerp(b, t)
    ray.set(parent.localToWorld(p.clone()).addScaledVector(oW, 0.4), oW.clone().negate())
    const hit = ray.intersectObjects(skin, false).find(onPart)
    if (weightsOf) ws.push(weightsOf(hit))
    return hit ? parent.worldToLocal(hit.point.clone()) : p
  })
  const curve = new THREE.CatmullRomCurve3(pts)
  // On the real body every vertex is dropped onto the skin near the head and raised along the skin's normal: a layer that hugs it.
  const near = conform && conform.near(new THREE.Box3().setFromPoints(pts.map(p => parent.localToWorld(p.clone()))).expandByScalar(w * 0.6 + 0.03))
  const L = new THREE.Vector3(), nW = new THREE.Vector3()
  const N = 20, M = 12, pos: number[] = [], uv: number[] = [], idx: number[] = [], si: number[] = [], sw: number[] = []
  const P = new THREE.Vector3(), T = new THREE.Vector3(), Nn = new THREE.Vector3(), Bn = new THREE.Vector3()
  for (let i = 0; i <= N; i++) {
    const t = i / N, f = Math.sin(Math.PI * t) ** prof
    curve.getPointAt(t, P); curve.getTangentAt(t, T)
    const four = weightsOf ? topFour(blendWeights(ws, t)) : undefined // the skin's weights where this ring sits
    Nn.copy(o).addScaledVector(T, -o.dot(T)).normalize()
    Bn.crossVectors(T, Nn)
    const hits = new Map<number, THREE.Intersection | undefined>() // j and M/2 - j sit over the same skin: one ray for both
    for (let j = 0; j <= M; j++) {
      const q = Math.PI * (1 + 2 * j / M) // the seam faces into the body
      const x = (w / 2) * f * Math.sin(q)
      if (near) {
        const h = thick * th * f * Math.max(0, Math.cos(q)) ** 0.6 // the underside lies on the skin
        L.copy(P).addScaledVector(Bn, x); parent.localToWorld(L)
        const key = Math.round(x * 1e5)
        if (!hits.has(key)) { ray.set(L.clone().addScaledVector(oW, 0.15), oW.clone().negate()); hits.set(key, ray.intersectObject(near, false).find(onPart)) }
        const hit = hits.get(key)
        if (hit) {
          nW.copy(hit.face!.normal) // rest skin is unposed and unmoved: object space is world space
          L.copy(hit.point).addScaledVector(nW, h + 0.0015)
        } else L.addScaledVector(oW, h)
        parent.worldToLocal(L)
        pos.push(L.x, L.y, L.z)
        const [k, v] = hit ? topFour(weightsOf!(hit)) : four!
        si.push(...k); sw.push(...v)
      } else {
        const n = thick * th * f * Math.cos(q) - 0.35 * thick * th // a third sunk into the body
        pos.push(P.x + Nn.x * n + Bn.x * x, P.y + Nn.y * n + Bn.y * x, P.z + Nn.z * n + Bn.z * x)
        if (four) { si.push(...four[0]); sw.push(...four[1]) }
      }
      uv.push(j / M, t)
    }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
    const k = i * (M + 1) + j, kn = k + M + 1
    idx.push(k, k + 1, kn, k + 1, kn + 1, kn)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  if (weightsOf) { g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)) }
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

// The weights at t along a head: a linear blend of its five snapped points' (at 0, 0.25 ... 1).
function blendWeights(ws: Weights[], t: number): Weights {
  const x = t * (ws.length - 1), i = Math.min(Math.floor(x), ws.length - 2), f = x - i, out: Weights = new Map()
  for (const [k, w] of ws[i]!) out.set(k, (out.get(k) ?? 0) + w * (1 - f))
  for (const [k, w] of ws[i + 1]!) out.set(k, (out.get(k) ?? 0) + w * f)
  return out
}
// The four strongest bones, renormalised: what a skinned vertex holds.
function topFour(w: Weights): [number[], number[]] {
  const top = [...w].sort((p, q) => q[1] - p[1]).slice(0, 4)
  const sum = top.reduce((n, [, v]) => n + v, 0) || 1
  while (top.length < 4) top.push([0, 0])
  return [top.map(([k]) => k), top.map(([, v]) => v / sum)]
}

/** Bone order of the realistic body's skin weights (scripts/form-coach-body.py JOINTS). */
export const JOINT_ORDER: Joint[] = ['pelvis', 'spine', 'chest', 'neck', 'head', 'shoulderL', 'elbowL', 'wristL', 'shoulderR', 'elbowR', 'wristR',
  'hipL', 'kneeL', 'ankleL', 'hipR', 'kneeR', 'ankleR']

/** The figure on its joint tree. With `bodyGeo` (body.ts) it is the realistic skinned body; without, the built-in lathed figure. */
export function buildMannequin(bodyGeo?: THREE.BufferGeometry | null): Mannequin {
  const doll = !bodyGeo
  const body = new THREE.MeshStandardMaterial({ color: LOOK.skin, roughness: 0.7, metalness: 0 })
  const shorts = new THREE.MeshStandardMaterial({ color: LOOK.shorts, roughness: 0.9, metalness: 0 })
  const hair = new THREE.MeshStandardMaterial({ color: LOOK.hair, roughness: 0.95, metalness: 0 })
  const root = new THREE.Group()
  root.name = 'mannequin'
  const mover = new THREE.Group() // carries Pose.root
  mover.name = 'mover'
  root.add(mover)

  const joints = {} as Record<Joint, THREE.Object3D>
  const joint = (name: Joint, parent: THREE.Object3D, x: number, y: number, z = 0) => {
    const o = new THREE.Bone() // a plain joint for the built-in figure, a skinning bone for the realistic body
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
  const shape = (...a: Parameters<typeof mesh>) => { if (doll) mesh(...a) } // the built-in figure's parts only

  const pelvis = joint('pelvis', mover, 0, 0)
  const spine = joint('spine', pelvis, 0, 0.10)
  const chest = joint('chest', spine, 0, 0.20)
  const neck = joint('neck', chest, 0, 0.22)
  const head = joint('head', neck, 0, 0.08)
  // Torso: hips, a narrower waist, then a ribcage that widens to the shoulders; flattened front to back.
  shape(pelvis, lathe([[-0.13, 0.1], [-0.07, 0.142], [0, 0.148], [0.07, 0.134], [0.13, 0.128]]), [0, 0, 0], [1, 1, 0.7], shorts)
  shape(pelvis, SPHERE, [0.068, -0.065, -0.06], [0.074, 0.08, 0.055], shorts) // buttocks
  shape(pelvis, SPHERE, [-0.068, -0.065, -0.06], [0.074, 0.08, 0.055], shorts)
  shape(spine, lathe([[-0.03, 0.132], [0.07, 0.122], [0.15, 0.128], [0.22, 0.14]]), [0, 0, 0], [1, 1, 0.66])
  shape(chest, lathe([[-0.06, 0.135], [0.02, 0.15], [0.11, 0.175], [0.18, 0.172], [0.225, 0.11], [0.245, 0.06]]), [0, 0, 0], [1, 1, 0.6])
  for (const s of [1, -1]) shape(chest, SPHERE, [s * 0.12, 0.185, -0.005], [0.085, 0.045, 0.065], body, [0, 0, s * -14]) // the yoke from neck to shoulder, so the arms don't hang off balls
  shape(neck, lathe([[-0.06, 0.068], [0.02, 0.052], [0.09, 0.048]]), [0, 0, 0])
  shape(head, SPHERE, [0, 0.125, -0.005], [0.088, 0.105, 0.1]) // cranium
  shape(head, SPHERE, [0, 0.065, 0.035], [0.066, 0.06, 0.07]) // jaw and chin
  shape(head, SPHERE, [0, 0.145, -0.02], [0.092, 0.092, 0.096], hair, [-12, 0, 0]) // short hair over the crown and back
  shape(head, SPHERE, [0, 0.1, 0.1], [0.016, 0.026, 0.022]) // nose: which way the head faces
  for (const s of [1, -1]) shape(head, SPHERE, [s * 0.088, 0.105, -0.005], [0.014, 0.028, 0.02]) // ears

  for (const side of ['L', 'R'] as const) {
    const s = side === 'L' ? 1 : -1
    const sh = joint(`shoulder${side}`, chest, s * S.shoulderX, S.shoulderAbovePelvis - 0.30)
    const el = joint(`elbow${side}`, sh, 0, -S.upperArm)
    const wr = joint(`wrist${side}`, el, 0, -S.forearm)
    shape(sh, SPHERE, [s * 0.008, -0.03, 0], [0.058, 0.08, 0.058]) // the deltoid's cap, sloping into the trapezius
    shape(sh, lathe([[0, 0.05], [-0.1, 0.048], [-0.22, 0.04], [-0.3, 0.036]]), [0, 0, 0])
    shape(el, SPHERE, [0, 0, 0], [0.035, 0.035, 0.035])
    shape(el, lathe([[0, 0.037], [-0.06, 0.042], [-0.17, 0.032], [-0.255, 0.025]]), [0, 0, 0])
    // A mitten hand, palm toward the body when the arm hangs: palm, fingers, and the thumb forward.
    shape(wr, SPHERE, [0, -0.05, 0.004], [0.022, 0.05, 0.043])
    shape(wr, SPHERE, [-s * 0.004, -0.105, 0.002], [0.018, 0.042, 0.039])
    shape(wr, lathe([[0, 0.012], [-0.04, 0.01]]), [-s * 0.008, -0.03, 0.035], undefined, body, [-35, 0, 0])
    const hip = joint(`hip${side}`, pelvis, s * S.hipX, -S.hipDrop)
    const kn = joint(`knee${side}`, hip, 0, -S.thigh)
    const an = joint(`ankle${side}`, kn, 0, -S.shin)
    shape(hip, lathe([[0.01, 0.084], [-0.08, 0.08], [-0.25, 0.066], [-0.4, 0.05]]), [0, 0, 0])
    shape(hip, lathe([[0.01, 0.09], [-0.08, 0.086], [-0.16, 0.08]]), [0, 0, 0], undefined, shorts) // the shorts' legs
    shape(kn, SPHERE, [0, 0, 0.005], [0.052, 0.054, 0.054])
    shape(kn, lathe([[0, 0.05], [-0.09, 0.054], [-0.2, 0.044], [-0.36, 0.031], [-0.4, 0.03]]), [0, 0, -0.005])
    shape(an, SPHERE, [0, -0.005, 0], [0.032, 0.035, 0.035])
    shape(an, SPHERE, [0, -0.05, 0.075], [0.045, 0.03, 0.11]) // foot, sole on the floor
    shape(an, SPHERE, [0, -0.045, -0.012], [0.036, 0.035, 0.042]) // heel
  }

  // Heads are snapped onto the skin in the rest pose: torso heads onto the trunk, limb heads onto their own segment.
  applyPose({ root, joints, regions: {} }, {})
  root.updateMatrixWorld(true)
  let rest: THREE.Object3D | undefined
  if (bodyGeo) {
    const skinned = new THREE.SkinnedMesh(bodyGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0 }))
    skinned.name = 'body'
    skinned.castShadow = true
    skinned.frustumCulled = false // its bounds are the rest pose's; a lying or reaching pose leaves them
    root.add(skinned)
    root.updateMatrixWorld(true)
    skinned.bind(new THREE.Skeleton(JOINT_ORDER.map(j => joints[j] as THREE.Bone)))
    rest = new THREE.Mesh(bodyGeo) // the same skin unposed, for snapping the muscle heads
    rest.updateMatrixWorld(true)
  }
  const skeleton = rest ? (root.getObjectByName('body') as THREE.SkinnedMesh).skeleton : undefined
  // A hit's weights: the hit face's corners' blend at the hit point. No hit: the head's own bone.
  const skinWeights = (mine: number) => (hit: THREE.Intersection | undefined): Weights => {
    const out: Weights = new Map()
    if (!hit?.face) return out.set(mine, 1)
    const ix = bodyGeo!.getAttribute('skinIndex'), wt = bodyGeo!.getAttribute('skinWeight')
    const bary = THREE.Triangle.getBarycoord(hit.point, ...([hit.face.a, hit.face.b, hit.face.c].map(v => new THREE.Vector3().fromBufferAttribute(bodyGeo!.getAttribute('position'), v)) as [THREE.Vector3, THREE.Vector3, THREE.Vector3]), new THREE.Vector3())
    ;[hit.face.a, hit.face.b, hit.face.c].forEach((v, c) => {
      const b = bary ? bary.getComponent(c) : 1 / 3
      for (let k = 0; k < 4; k++) out.set(ix.getComponent(v, k), (out.get(ix.getComponent(v, k)) ?? 0) + b * wt.getComponent(v, k))
    })
    return out
  }
  // The rest skin's triangles with a corner in a box, sharing its attributes (so a hit's face indexes the body's own skin weights).
  const near = (box: THREE.Box3) => {
    const P = bodyGeo!.getAttribute('position'), I = bodyGeo!.getIndex()!, v = new THREE.Vector3(), keep: number[] = []
    for (let i = 0; i < I.count; i += 3) for (let c = 0; c < 3; c++) if (box.containsPoint(v.fromBufferAttribute(P, I.getX(i + c)))) { keep.push(I.getX(i), I.getX(i + 1), I.getX(i + 2)); break }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', P); g.setIndex(keep)
    return new THREE.Mesh(g)
  }
  const skinnedHead = (geo: THREE.BufferGeometry, mat: THREE.Material) => {
    const m = new THREE.SkinnedMesh(geo, mat)
    m.frustumCulled = false
    root.add(m)
    m.updateMatrixWorld(true)
    m.bind(skeleton!)
    return m
  }
  // On the realistic body a head only lands on skin its own joint moves (an arm hanging by the ribs is not the lats).
  const TRUNK = ['pelvis', 'spine', 'chest', 'neck'].map(j => JOINT_ORDER.indexOf(j as Joint))
  const owner = (hit: THREE.Intersection) => bodyGeo!.getAttribute('skinIndex').getX(hit.face!.a)
  const skinOf = (...js: THREE.Object3D[]) => js.flatMap(j => j.children.filter(c => c instanceof THREE.Mesh))
  const trunk = skinOf(joints.pelvis, joints.spine, joints.chest, joints.neck)
  const regions: Record<string, THREE.Mesh[]> = {}
  const strong = new THREE.Color(LOOK.muscle), soft = new THREE.Color(LOOK.skin).lerp(strong, 0.45)
  const tex = fibreTexture()
  for (const id of MUSCLES) {
    // polygonOffset: a head drawn where it meets the skin wins the depth test instead of z-fighting.
    const mat = new THREE.MeshStandardMaterial({ color: strong, roughness: 0.45, metalness: 0, emissive: LOOK.muscle, emissiveIntensity: 0, map: tex, emissiveMap: tex, bumpMap: tex, bumpScale: 1.5, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })
    mat.userData = { strong, soft } // setGlow: the full accent for a primary muscle, a paler one for a secondary
    regions[id] = []
    const heads = HEADS[id] ?? []
    if (!heads.length) continue
    const base = heads[0]![0] // every head of a muscle shares its parent joint: one merged mesh per side
    for (const side of ['L', 'R'] as const) {
      const s = side === 'L' ? 1 : -1
      const parent = (base === 'chest' || base === 'spine' || base === 'pelvis') ? joints[base] : joints[`${base}${side}` as Joint]
      const trunkHead = parent === joints[base as Joint], mine = JOINT_ORDER.indexOf(parent.name as Joint)
      const skin = rest ? [rest] : trunkHead ? trunk : skinOf(parent)
      const onPart = rest ? (h: THREE.Intersection) => trunkHead ? TRUNK.includes(owner(h)) : owner(h) === mine : undefined
      // On the real body a thin layer over its own muscles, skinned with the skin's own weights under it so it bends with the joints.
      const geo = mergeGeometries(heads.map(h => belly(parent, skin, s, h, rest ? 0.35 : 1, onPart, rest ? { weightsOf: skinWeights(mine), near } : undefined)))!
      const m = rest ? skinnedHead(geo.applyMatrix4(parent.matrixWorld), mat) : mesh(parent, geo, [0, 0, 0], undefined, mat)
      m.userData.own = true // its geometry is this build's, unlike the shared figure parts
      m.name = `${id}:${side}`
      m.visible = false // shown only while lit (setGlow), so the body keeps a clean silhouette
      regions[id].push(m)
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
