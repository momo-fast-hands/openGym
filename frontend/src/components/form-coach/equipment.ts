// Gym equipment from rounded pads, steel tubes, rods and plates, in the mannequin's frame (mannequin.ts: y up, metres, the
// lifter faces +z, their left is +x, origin on the floor where a standing lifter's feet are).
// Machines are placed so a lifter whose pelvis is roughly on EQUIPMENT_ANCHORS[kind].seat fits them.
//
// Held kit (bars, dumbbells, the benches' dumbbells, machine grips, the cable bars, D-handle and rope ends, the pulldown bar, the row handle,
// the hack squat carriage and the calf machine's shoulder pads) moves with the hands: the moving part is a child named
// 'held' (or 'heldL' / 'heldR' for dumbbells) whose origin is the grip centre, so the renderer can
// set its position from the wrists every frame. Its default position is a standing lifter's hang.
// Kit that moves with the legs follows the midpoint of the two ankle joints: 'heldFeet' only moves (the leg
// press sled), 'heldShin' also turns with the shin (the leg extension and leg curl rollers, drawn in the shin's
// frame: +y from the ankle up to the knee, +z the front of the shin).
import * as THREE from 'three'
import type { EquipmentKind } from '../../lib/form-coach/types.ts'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export type { EquipmentKind }
type V3 = [number, number, number]
type Pair = { L: V3; R: V3 } // L = lifter's left = +x
/** Contact points a spec author needs: the seat pad's rough position (where the pelvis goes, untested and up to
 * 9 cm off, so a guide and not an exact contact), the ankle joints (feet; specs.test.ts
 * FIXED_FEET names the machines where the feet move, and which pose the anchor is), and
 * for machines whose handles rest at one end of the rep, the wrists there (handles; specs.test.ts
 * FIXED_HANDLES says which pose). Cable handles have no anchor: they follow the hands, and the
 * renderer draws the cable from each pulley to the hand. */
export type Anchors = { seat?: V3; handles?: Pair; feet?: Pair; pulleys?: V3[] }

const pair = (x: number, y: number, z: number): Pair => ({ L: [x, y, z], R: [-x, y, z] })
const FEET_PRONE: V3 = [0.28, 0.08, 0.04]

export const EQUIPMENT_ANCHORS: Record<EquipmentKind, Anchors> = {
  'flat-bench': { seat: [0, 0.55, 0], feet: pair(0.25, 0.08, 0.55) },
  'incline-bench': { seat: [0, 0.58, 0.05], feet: pair(0.25, 0.08, 0.6) },
  // The same 35 degree bench, lain on face down (chest-supported row): the lifter faces -z, so their
  // left foot is at -x. Standing astride the end of the bench, feet flat about shoulder width apart, knees slightly bent.
  'incline-bench-prone': { feet: { L: [-FEET_PRONE[0], FEET_PRONE[1], FEET_PRONE[2]], R: FEET_PRONE } },
  // The back pad at 55 degrees (incline curl): the arms can hang straight down without the shoulder
  // forced to the end of its range, as it would be on the 35 degree pad.
  'incline-bench-steep': { seat: [0, 0.58, 0.05], feet: pair(0.25, 0.08, 0.6) },
  'chest-press': { seat: [0, 0.55, 0], handles: pair(0.30, 0.90, 0.46), feet: pair(0.15, 0.08, 0.5) }, // wrists at lockout, lower-chest height
  'cable-stack-dual': { pulleys: [[1.15, 1.4, 0], [-1.15, 1.4, 0]] }, // chest-height pulleys (middle fly)
  'cable-stack-high': { pulleys: [[0, 2.0, 0.55]] },
  'cable-stack-low': { pulleys: [[0, 0.15, 0.55]] },
  // Low pulley on the lifter's right (single-arm lateral raise with the left arm): the cable crosses in front of the body.
  'cable-stack-side': { pulleys: [[-0.55, 0.15, 0.15]] },
  // Pulley above and behind the lifter (overhead rope extension, facing away from the stack).
  'cable-stack-rope': { pulleys: [[0, 1.8, -0.6]] },
  'lat-pulldown': { seat: [0, 0.55, 0], handles: pair(0.354, 1.533, 0.007), feet: pair(0.15, 0.08, 0.45), pulleys: [[0, 2.25, 0.15]] }, // wrists at the stretch, arms nearly straight (the shoulders can't shrug here)
  'seated-row': { seat: [0, 0.48, 0], handles: pair(0.079, 0.834, 0.636), feet: pair(0.15, 0.3, 0.75), pulleys: [[0, 0.8, 1.0]] }, // wrists at the stretch, arms straight; pulley at grip height so the cable runs level
  'reverse-fly-machine': { seat: [0, 0.55, 0], handles: pair(0.135, 0.994, 0.666), feet: pair(0.15, 0.08, 0.35) }, // wrists at the stretch, arms in front at shoulder height
  'hack-squat': { feet: pair(0.135, 0.289, 0.327) }, // flat on the platform, the same at the top and the bottom
  'leg-press-45': { seat: [0, 0.62, -0.12], feet: pair(0.139, 1.084, 0.59) }, // at the top; the sled runs on 45 degree rails (LEG_PRESS_RAILS)
  'barbell': { feet: pair(0.13, 0.08, 0) },
  'leg-extension': { seat: [0, 0.585, -0.075], feet: pair(0.09, 0.137, 0.308) }, // feet at the start, knees bent 95 degrees under the roller
  'lying-leg-curl': { seat: [0, 0.84, 0], feet: pair(0.09, 0.877, -0.868) }, // feet at the stretch, legs almost straight under the roller
  'standing-calf': { feet: pair(0.09, 0.156, -0.021) }, // heels down at the stretch; the balls of the feet stay on the block (CALF_BLOCK)
  'shoulder-press': { seat: [0, 0.55, 0], handles: pair(0.25, 1.58, -0.02), feet: pair(0.15, 0.08, 0.45) }, // wrists at lockout overhead, back on the pad as on the chest press
  'dumbbells': {},
  'ez-bar': {},
}

/** The leg press sled's direction of travel (up the rails), a unit vector. */
/** Where the pressing machines' lever arms pivot (the left arm's; the right mirrors x). The viewer draws the arms from
 * here, and the reverse fly's hubs below sit on the same points. */
export const LEVER_PIVOT: Partial<Record<EquipmentKind, V3>> = {
  'chest-press': [0.4, 1.42, -0.32], // on the frame's uprights, above and behind the shoulders
  'shoulder-press': [0.4, 1.2, -0.36], // behind the shoulders
  'reverse-fly-machine': [0.05, 1.0, 0.74], // on the central post, at shoulder height
}
export const LEG_PRESS_RAILS: V3 = [0, Math.SQRT1_2, Math.SQRT1_2]
/** Where the lever of a leg extension or leg curl pivots, as (y, z): the knee joint must sit on this axis. */
export const KNEE_PIVOTS: Partial<Record<EquipmentKind, [number, number]>> = { 'leg-extension': [0.555, 0.345], 'lying-leg-curl': [0.84, -0.45] }
/** The standing calf block's top surface: its height, and the z of its back edge (the heels hang off behind it). */
export const CALF_BLOCK = { top: 0.1, backEdge: 0.08 }

// The machines' look: light powder-coated steel frames (they must read on the dark stage), dark upholstery
// with rounded edges, chrome rods and bars, dark iron plates, black rubber grips.
export function buildEquipment(kind: EquipmentKind, vBar = false): THREE.Group {
  const frame = new THREE.MeshStandardMaterial({ color: '#d8dadd', roughness: 0.4, metalness: 0.3 }) // light frames, like the clips' machines
  const pad = new THREE.MeshStandardMaterial({ color: '#2e3138', roughness: 0.55, metalness: 0 })
  const metal = new THREE.MeshStandardMaterial({ color: '#c4c6cc', roughness: 0.3, metalness: 0.85 })
  const iron = new THREE.MeshStandardMaterial({ color: '#45474e', roughness: 0.5, metalness: 0.4 })
  const rubber = new THREE.MeshStandardMaterial({ color: '#17181b', roughness: 0.85, metalness: 0 })
  const g = new THREE.Group()
  g.name = kind

  const place = (geo: THREE.BufferGeometry, mat: THREE.Material, at: V3, parent: THREE.Object3D, rotX = 0) => {
    const m = new THREE.Mesh(geo, mat)
    m.position.set(...at)
    m.rotation.x = rotX
    parent.add(m)
    return m
  }
  const box = (w: number, h: number, d: number, at: V3, mat: THREE.Material = frame, rotX = 0, parent: THREE.Object3D = g) =>
    place(new THREE.BoxGeometry(w, h, d), mat, at, parent, rotX)
  // Upholstery: a rounded box, so the pads read as cushions with thickness, not slabs.
  const cushion = (w: number, h: number, d: number, at: V3, rotX = 0, parent: THREE.Object3D = g) =>
    place(new RoundedBoxGeometry(w, h, d, 3, Math.min(w, h, d) * 0.35), pad, at, parent, rotX)
  // A cylinder along x (bars, rollers, plates), or along y with alongY; sides 6 makes a hex dumbbell head.
  const cyl = (r: number, len: number, at: V3, mat: THREE.Material = metal, alongY = false, parent: THREE.Object3D = g, sides = 16) => {
    const m = place(new THREE.CylinderGeometry(r, r, len, sides), mat, at, parent)
    if (!alongY) m.rotation.z = Math.PI / 2
    return m
  }
  // A tube from a to b: square steel (frames) or round (rods, rails).
  const UP = new THREE.Vector3(0, 1, 0)
  const span = (geo: THREE.BufferGeometry, a: V3, b: V3, mat: THREE.Material, parent: THREE.Object3D) => {
    const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A)
    const m = place(geo, mat, [0, 0, 0], parent)
    m.position.copy(A).addScaledVector(d, 0.5)
    m.quaternion.setFromUnitVectors(UP, d.normalize())
    return m
  }
  const len = (a: V3, b: V3) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
  const beam = (a: V3, b: V3, s = 0.06, mat: THREE.Material = frame, parent: THREE.Object3D = g) => span(new THREE.BoxGeometry(s, len(a, b), s), a, b, mat, parent)
  const rod = (a: V3, b: V3, r = 0.012, mat: THREE.Material = metal, parent: THREE.Object3D = g) => span(new THREE.CylinderGeometry(r, r, len(a, b), 12), a, b, mat, parent)
  const post = (x: number, z: number, h: number) => beam([x, 0, z], [x, h, z])
  // A floor foot across x (benches, machine bases), with rubber caps at the ends.
  const foot = (z: number, w = 0.5) => {
    beam([-w / 2, 0.03, z], [w / 2, 0.03, z])
    for (const s of [1, -1]) box(0.05, 0.03, 0.07, [s * (w / 2 + 0.01), 0.015, z], rubber)
  }
  // A seat on a post standing in a floor foot. Its top stays where the old flat seat's was (y + 0.035).
  const seat = (y: number, z = 0, d = 0.42) => { cushion(0.36, 0.09, d, [0, y - 0.01, z]); post(0, z, y - 0.05); foot(z, 0.5) }
  const backrest = (y: number, z: number, h = 0.66, tilt = 0) => cushion(0.34, h, 0.09, [0, y, z - 0.01], tilt)
  const pulley = (at: V3, axisZ: boolean) => {
    const w = cyl(0.055, 0.03, at, metal)
    if (axisZ) w.rotation.set(Math.PI / 2, 0, 0) // the wheel turns in the x-y plane (a cable running across x)
    return w
  }
  // A selectorised weight stack: two uprights, a top crossbar, chrome guide rods with iron plates on them, and
  // the selector rod rising from the top plate. Built facing +z at the origin, then turned and moved to (x, z).
  const tower = (x: number, z: number, h: number, turn = 0) => {
    const t = new THREE.Group()
    t.position.set(x, 0, z)
    t.rotation.y = turn
    g.add(t)
    box(0.5, 0.04, 0.36, [0, 0.02, 0], frame, 0, t)
    for (const s of [1, -1]) {
      beam([s * 0.21, 0, 0], [s * 0.21, h, 0], 0.07, frame, t)
      rod([s * 0.08, 0.04, 0], [s * 0.08, h - 0.04, 0], 0.009, metal, t)
    }
    box(0.5, 0.08, 0.12, [0, h, 0], frame, 0, t)
    for (let i = 0; i < 12; i++) box(0.3, 0.036, 0.12, [0, 0.08 + i * 0.044, 0], iron, 0, t)
    box(0.3, 0.03, 0.12, [0, 0.6, 0], metal, 0, t) // the top plate
    rod([0, 0.6, 0], [0, 0.95, 0], 0.01, metal, t)
    return t
  }
  const held = (name: string, at: V3, rotX = 0) => { const h = new THREE.Group(); h.name = name; h.position.set(...at); h.rotation.x = rotX; g.add(h); return h }
  // A barbell or EZ bar's ends: chrome sleeves from x0 to x1 (each side), a collar, and an iron plate.
  const sleeves = (x0: number, x1: number, plateR: number, parent: THREE.Object3D) => {
    for (const s of [1, -1]) {
      cyl(0.025, x1 - x0, [s * (x0 + x1) / 2, 0, 0], metal, false, parent)
      cyl(0.035, 0.03, [s * x0, 0, 0], metal, false, parent)
      cyl(plateR, 0.05, [s * (x0 + 0.08), 0, 0], iron, false, parent, 32)
      cyl(0.06, 0.055, [s * (x0 + 0.08), 0, 0], metal, false, parent) // the plate's hub
    }
  }
  // A roller pad across both shins on a lever arm that pivots at the knee (leg extension, leg curl), in the shin's frame.
  const roller = (front: number, rotX: number) => {
    const [, y, z] = EQUIPMENT_ANCHORS[kind].feet!.L
    const h = held('heldShin', [0, y, z], rotX)
    for (const s of [1, -1]) cyl(0.055, 0.17, [s * 0.1, 0.07, front], pad, false, h, 20)
    cyl(0.012, 0.44, [0, 0.07, front], metal, false, h) // the axle through both rollers
    box(0.04, 0.42, 0.04, [-0.22, 0.25, front / 2], frame, 0, h)
    cyl(0.045, 0.06, [-0.22, 0.42, 0], metal, false, h) // the pivot, on the knee's axis (lifter's right, clear of the Side view)
  }
  // The lever's pivot post beside the knee, on the lifter's right.
  const pivotPost = () => {
    const [y, z] = KNEE_PIVOTS[kind]!
    beam([-0.25, 0, z], [-0.25, y, z], 0.06); foot(z, 0.6)
  }
  // A dumbbell (hex iron heads) or, with plates false, a machine grip, per hand: handle along the hand's grip,
  // turned by the viewer with the wrist.
  const dumbbells = (at: Pair, plates = true) => {
    for (const side of ['L', 'R'] as const) {
      const h = held(`held${side}`, at[side])
      h.rotation.y = Math.PI / 2 // neutral grip, handle along z
      if (plates) dumbbell(h, false)
      else cyl(0.02, 0.13, [0, 0, 0], rubber, false, h)
    }
  }
  function dumbbell(h: THREE.Object3D, alongY: boolean) {
    cyl(0.015, 0.14, [0, 0, 0], metal, alongY, h)
    for (const s of [1, -1]) cyl(0.065, 0.06, alongY ? [0, s * 0.1, 0] : [s * 0.1, 0, 0], iron, alongY, h, 6)
  }
  // A D-handle on a cable end: the grip, and the ring round the fingers to the cable clip (away from the palm, -y).
  const dHandles = (at: Pair, sides: ('L' | 'R')[]) => {
    for (const side of sides) {
      const h = held(`held${side}`, at[side])
      h.rotation.y = Math.PI / 2
      cyl(0.018, 0.12, [0, 0, 0], rubber, false, h)
      const ring = place(new THREE.TorusGeometry(0.065, 0.007, 6, 16, Math.PI), metal, [0, 0, 0], h)
      ring.rotation.z = Math.PI
    }
  }
  // An incline bench: the seat, the back pad rising at a degrees toward -z, a floor spine with feet, and the
  // strut under the back pad.
  const inclineBench = (a: number) => {
    cushion(0.34, 0.09, 0.36, [0, 0.44, 0.12])
    const dir: V3 = [0, Math.sin(a), -Math.cos(a)], at = (t: number, down = 0): V3 => [0, 0.45 + t * dir[1] - down * Math.cos(a), -0.05 + t * dir[2] - down * Math.sin(a)]
    cushion(0.3, 0.08, 1.0, at(0.5), a)
    beam([0, 0.05, 0.35], [0, 0.05, -0.85]); foot(0.35); foot(-0.85)
    beam([0, 0.05, 0.12], [0, 0.39, 0.12]) // seat post
    beam(at(0.62, 0.05), [0, 0.05, at(0.62)[2] + 0.2]) // the back pad's strut
    beam(at(0.05, 0.05), [0, 0.05, -0.05])
    cyl(0.03, 0.2, at(0, 0.05), metal) // the hinge
  }

  switch (kind) {
    case 'flat-bench': {
      cushion(0.3, 0.09, 1.2, [0, 0.435, -0.3])
      beam([0, 0.34, 0.2], [0, 0.34, -0.8], 0.07)
      for (const z of [0.18, -0.78]) { beam([0, 0.34, z], [0, 0.03, z]); foot(z) }
      // One dumbbell held upright in both hands (seated overhead extension); 'held' follows the palms.
      dumbbell(held('held', [0, 0.8, 0.1]), true)
      break
    }
    case 'incline-bench':
    case 'incline-bench-prone':
    case 'incline-bench-steep':
      inclineBench(((kind === 'incline-bench-steep' ? 55 : 35) * Math.PI) / 180)
      dumbbells(pair(0.2, 0.8, 0.3))
      break
    case 'chest-press':
    case 'shoulder-press': {
      seat(0.45); backrest(0.88, -0.22)
      beam([0, 0.6, -0.3], [0, 1.25, -0.3]); beam([0, 0.05, -0.3], [0, 0.6, -0.3]); beam([0, 0.05, 0], [0, 0.05, -0.75])
      // The press arms' frame: uprights either side of the back pad, a crossbar and the pivot housing.
      const top = kind === 'shoulder-press' ? 1.8 : 1.5
      for (const s of [1, -1]) { beam([s * 0.4, 0, -0.32], [s * 0.4, top, -0.32], 0.07); foot(-0.32, 0.9) }
      beam([0.4, top, -0.32], [-0.4, top, -0.32], 0.07)
      cyl(0.05, 0.9, [0, top - 0.08, -0.32], metal)
      tower(0, -0.75, top)
      dumbbells(EQUIPMENT_ANCHORS[kind].handles!, false) // the grips travel with the hands
      break
    }
    case 'cable-stack-dual': // a cable crossover: a stack each side, the pulleys on carriages on vertical tracks
      for (const s of [1, -1]) {
        tower(s * 1.3, 0, 2.3, -s * Math.PI / 2)
        rod([s * 1.21, 0.05, 0], [s * 1.21, 2.26, 0], 0.02)
        box(0.08, 0.14, 0.08, [s * 1.2, 1.4, 0], frame) // the carriage
        pulley([s * 1.15, 1.4, 0], true)
      }
      beam([1.3, 2.3, 0], [-1.3, 2.3, 0], 0.08)
      dHandles(pair(1.1, 1.35, 0.05), ['L', 'R']) // moved to the hands by the viewer
      break
    case 'cable-stack-high': // a 0.5 m straight bar: room for a shoulder-width grip (cable pushdown) as well as a close one
      tower(0, 0.85, 2.3, Math.PI); beam([0, 2.22, 0.85], [0, 2.22, 0.5], 0.07); box(0.04, 0.16, 0.08, [0, 2.1, 0.55])
      pulley([0, 2.0, 0.55], false)
      ;(vBar ? vHandle : straightBar)(held('held', [0, 1.25, 0.35]))
      break
    case 'cable-stack-low': // the straight bar on the cable end comes up with the hands (cable curl)
      tower(0, 0.85, 2.0, Math.PI); box(0.1, 0.1, 0.3, [0, 0.12, 0.7])
      pulley([0, 0.15, 0.55], false)
      straightBar(held('held', [0, 0.79, 0.1]))
      break
    case 'cable-stack-side': // the stack on the lifter's right, one D-handle in the left hand
      tower(-0.76, 0.15, 2.0, Math.PI / 2); box(0.2, 0.1, 0.1, [-0.63, 0.12, 0.15])
      pulley([-0.55, 0.15, 0.15], true)
      dHandles(pair(0.2, 0.8, 0.1), ['L'])
      break
    case 'cable-stack-rope': // the rope's two ends, one in each hand, with the stoppers; the viewer draws the strands
      tower(0, -0.9, 2.2); beam([0, 1.8, -0.9], [0, 1.8, -0.62], 0.07)
      pulley([0, 1.8, -0.6], false)
      for (const side of ['L', 'R'] as const) {
        const h = held(`held${side}`, pair(0.1, 1.55, 0)[side])
        h.rotation.y = Math.PI / 2
        cyl(0.018, 0.14, [0, 0, 0], rubber, false, h)
        place(new THREE.SphereGeometry(0.028, 12, 8), rubber, [0.08, 0, 0], h)
      }
      break
    case 'lat-pulldown':
      seat(0.45)
      // Thigh pads: two rollers that hold the knees down, on a post rising between the shins.
      beam([0, 0.04, 0], [0, 0.04, 0.85]); beam([0, 0.04, 0.32], [0, 0.64, 0.33], 0.05)
      rod([0.22, 0.64, 0.33], [-0.22, 0.64, 0.33], 0.012)
      for (const s of [1, -1]) cyl(0.055, 0.15, [s * 0.13, 0.64, 0.33], pad, false, g, 20)
      tower(0, 0.85, 2.42, Math.PI); beam([0, 2.42, 0.85], [0, 2.42, 0.1], 0.08)
      box(0.04, 0.14, 0.08, [0, 2.32, 0.15]); pulley([0, 2.25, 0.15], false)
      { // the long bar with its bent ends, the bar comes down with the hands
        const h = held('held', [0, 1.6, 0.1])
        cyl(0.014, 0.9, [0, 0, 0], metal, false, h)
        for (const s of [1, -1]) {
          rod([s * 0.44, 0, 0], [s * 0.62, -0.09, 0], 0.014, metal, h)
          rod([s * 0.47, -0.015, 0], [s * 0.6, -0.08, 0], 0.019, rubber, h)
        }
        place(new THREE.TorusGeometry(0.025, 0.006, 6, 12), metal, [0, 0.03, 0], h) // the cable clip's ring
      }
      break
    case 'seated-row':
      cushion(0.34, 0.09, 0.7, [0, 0.39, 0.1])
      beam([0, 0.05, -0.3], [0, 0.05, 1.25], 0.08); foot(-0.3); beam([0, 0.05, 0.1], [0, 0.35, 0.1])
      for (const s of [1, -1]) box(0.17, 0.3, 0.04, [s * 0.14, 0.3, 0.78], metal, -0.35) // the foot plates
      beam([0, 0.05, 0.86], [0, 0.22, 0.83]); box(0.42, 0.05, 0.05, [0, 0.2, 0.84])
      tower(0, 1.25, 1.9, Math.PI); beam([0, 0.8, 1.25], [0, 0.8, 1.05], 0.07)
      pulley([0, 0.8, 1.0], false)
      { // close-grip V handle on the cable end: a crossbar and two upright grips, moved with the hands
        const h = held('held', [0, 0.85, 0.55])
        cyl(0.015, 0.12, [0, 0, 0], metal, false, h)
        for (const s of [1, -1]) cyl(0.018, 0.12, [s * 0.06, 0, 0], rubber, true, h)
        rod([0.06, 0.02, 0], [0, 0.06, 0.08], 0.01, metal, h); rod([-0.06, 0.02, 0], [0, 0.06, 0.08], 0.01, metal, h)
      }
      break
    case 'reverse-fly-machine':
      seat(0.45); cushion(0.34, 0.56, 0.09, [0, 0.95, 0.255]) // chest pad, the lifter facing it
      beam([0, 0.95, 0.3], [0, 0.95, 0.7]); beam([0, 0.04, 0], [0, 0.04, 0.75])
      tower(0, 0.8, 1.95, Math.PI)
      beam([0, 1.95, 0.8], [0, 1.95, 0.35], 0.08)
      for (const s of [1, -1]) cyl(0.06, 0.1, [s * LEVER_PIVOT[kind]![0], LEVER_PIVOT[kind]![1], LEVER_PIVOT[kind]![2]], metal, true) // the arms' pivot hubs, where the viewer's levers pivot
      dumbbells(EQUIPMENT_ANCHORS[kind].handles!, false) // the upright grips swing out with the hands
      break
    case 'hack-squat': {
      const a = (20 * Math.PI) / 180 // the rails lean back 20 degrees from vertical
      box(0.62, 0.05, 0.5, [0, 0.186, 0.398], metal, -0.12) // foot platform, toes up a little
      box(0.5, 0.15, 0.3, [0, 0.075, 0.4]); box(0.5, 0.04, 0.8, [0, 0.02, 0.1]) // its base, tied to the rails
      for (const s of [1, -1]) {
        rod([s * 0.15, 0.144, 0.017], [s * 0.15, 1.836, -0.599], 0.028) // rails, just behind the back pad
        beam([s * 0.15, 1.836, -0.599], [s * 0.3, 0.02, -0.95]) // rear legs
        beam([s * 0.3, 0.03, 0.55], [s * 0.3, 0.03, -0.95])
        beam([s * 0.15, 0.144, 0.017], [s * 0.3, 0.03, 0.017])
      }
      beam([0.15, 1.836, -0.599], [-0.15, 1.836, -0.599], 0.07); foot(-0.95, 0.7)
      // The carriage slides down the rails with the lifter; its handles are the grips by the shoulder pads.
      const h = held('held', [0, 1.522, -0.092])
      cushion(0.38, 0.82, 0.09, [0, -0.244, -0.245], -a, h) // back pad, the lifter's back flat on it
      for (const s of [1, -1]) {
        cushion(0.11, 0.09, 0.2, [s * 0.17, 0.05, -0.186], -a, h) // shoulder pads
        cyl(0.02, 0.13, [s * 0.28, 0, 0], rubber, true, h) // upright handles
      }
      break
    }
    case 'leg-press-45': {
      cushion(0.42, 0.1, 0.42, [0, 0.455, -0.15]); post(0, -0.15, 0.41) // seat, top where it was
      backrest(0.659, -0.478, 0.78, -Math.PI / 3); beam([0, 0.05, -0.65], [0, 0.6, -0.65]) // back pad, 30 degrees up from flat
      dumbbells(pair(0.316, 0.84, 0.085), false) // side handles
      for (const s of [1, -1]) beam([s * 0.316, 0, 0.085], [s * 0.316, 0.82, 0.085], 0.05)
      for (const s of [1, -1]) {
        rod([s * 0.25, 0.392, 0.132], [s * 0.25, 1.664, 1.404], 0.028) // rails
        beam([s * 0.3, 0.03, -0.8], [s * 0.3, 0.03, 1.5], 0.07) // base
        beam([s * 0.25, 0.02, 1.4], [s * 0.25, 1.62, 1.4], 0.07) // the rails' top support
        beam([s * 0.25, 0.02, 0.15], [s * 0.25, 0.39, 0.15])
      }
      beam([0.3, 0.03, -0.75], [-0.3, 0.03, -0.75]); beam([0.3, 0.03, 0.15], [-0.3, 0.03, 0.15]); beam([0.25, 1.62, 1.4], [-0.25, 1.62, 1.4])
      // The sled rides up the rails under the feet; its foot plate is set nearly upright (75 degrees from flat),
      // with a weight horn each side loaded with two plates.
      const h = held('heldFeet', [0, 1.084, 0.59])
      box(0.72, 0.78, 0.04, [0, 0.124, 0.075], metal, -0.261, h).name = 'footPlate' // the viewer frames this, not the plates
      box(0.6, 0.08, 0.5, [0, 0.074, 0.223], frame, -Math.PI / 4, h)
      for (const s of [1, -1]) {
        cyl(0.025, 0.28, [s * 0.44, 0.12, 0.3], metal, false, h)
        for (const k of [0, 1]) cyl(0.2, 0.04, [s * (0.42 + k * 0.05), 0.12, 0.3], iron, false, h, 32)
      }
      break
    }
    case 'leg-extension':
      seat(0.45, 0.05, 0.5); backrest(0.88, -0.22) // the seat's front edge at the backs of the knees
      beam([0, 0.4, -0.3], [0, 1.2, -0.3]); beam([0, 0.03, 0.05], [0, 0.03, -0.3]); foot(-0.3)
      for (const s of [1, -1]) beam([s * 0.17, 0.42, 0.067], [s * 0.3, 0.42, 0.067], 0.04) // the seat handles' arms
      dumbbells(pair(0.299, 0.446, 0.067), false) // seat handles
      pivotPost() // the lever's pivot on the knee's axis
      tower(-0.62, -0.1, 1.3, Math.PI / 2)
      roller(0.1, 0.087) // in front of the shins, just above the ankles
      break
    case 'lying-leg-curl':
      cushion(0.34, 0.09, 1.2, [0, 0.71, 0.2]) // pad ends just before the knees
      for (const z of [0.65, -0.25]) { beam([0, 0, z], [0, 0.665, z], 0.07); foot(z) }
      beam([0, 0.64, 0.75], [0, 0.64, -0.35], 0.06)
      dumbbells(pair(0.24, 0.68, 0.85), false) // handles under the front of the pad
      for (const s of [1, -1]) beam([s * 0.24, 0, 0.85], [s * 0.24, 0.66, 0.85], 0.045)
      pivotPost() // the lever's pivot on the knee's axis
      roller(-0.1, 1.658) // on the backs of the lower legs, above the heels
      break
    case 'standing-calf': {
      box(0.6, 0.1, 0.25, [0, 0.05, 0.205], metal) // block (light, so it shows against the floor): the balls of the feet on its back edge, heels hanging off
      box(1.0, 0.03, 0.7, [0, 0.015, -0.1], frame) // base plate
      for (const s of [1, -1]) beam([s * 0.35, 0, -0.2], [s * 0.35, 1.9, -0.2], 0.07)
      beam([0.35, 1.9, -0.2], [-0.35, 1.9, -0.2], 0.07)
      tower(0, -0.5, 1.9)
      // Shoulder pads with handles, rising and falling with the lifter.
      const h = held('held', [0, 1.573, 0.23])
      for (const s of [1, -1]) {
        cushion(0.13, 0.09, 0.26, [s * 0.17, 0.085, -0.13], 0, h)
        cyl(0.02, 0.13, [s * 0.28, 0, 0], rubber, true, h)
      }
      box(0.7, 0.05, 0.05, [0, 0.085, -0.3], frame, 0, h) // the lever behind the pads
      for (const s of [1, -1]) box(0.04, 0.04, 0.3, [s * 0.35, 0.085, -0.4], frame, 0, h) // its arms back to the uprights
      break
    }
    case 'barbell': {
      const h = held('held', [0, 0.8, 0.08])
      cyl(0.014, 1.31, [0, 0, 0], metal, false, h)
      sleeves(0.655, 1.1, 0.225, h)
      break
    }
    case 'ez-bar': { // the cambered bar: the hands on the angled stretches either side of the middle
      const h = held('held', [0, 0.8, 0.08])
      const zig: [number, number][] = [[0, 0], [0.1, 0], [0.15, 0.03], [0.25, -0.01], [0.3, 0.02], [0.42, 0.02]]
      for (const s of [1, -1]) for (let i = 1; i < zig.length; i++) {
        const [x0, z0] = zig[i - 1]!, [x1, z1] = zig[i]!
        rod([s * x0, 0, z0], [s * x1, 0, z1], 0.014, metal, h)
      }
      cyl(0.014, 0.06, [0, 0, 0.02], metal, false, h) // the sleeves' line: the bar's ends are straight
      sleeves(0.42, 0.65, 0.15, h)
      break
    }
    case 'dumbbells':
      dumbbells(pair(0.2, 0.8, 0))
      break
    default: { const _never: never = kind; throw new Error(`no equipment for ${_never}`) }
  }

  // A cable bar: chrome with rubber grips either side of the clip ring.
  function straightBar(h: THREE.Object3D) {
    cyl(0.015, 0.5, [0, 0, 0], metal, false, h)
    for (const s of [1, -1]) cyl(0.019, 0.16, [s * 0.15, 0, 0], rubber, false, h)
    place(new THREE.TorusGeometry(0.022, 0.006, 6, 12), metal, [0, 0.025, 0], h)
  }
  // A V-bar (close-grip pushdown): two grips sloping down and out from the clip ring at the top.
  function vHandle(h: THREE.Object3D) {
    for (const s of [1, -1]) {
      rod([0, 0.05, 0], [s * 0.05, 0.01, 0], 0.013, metal, h)
      rod([s * 0.05, 0.01, 0], [s * 0.16, -0.04, 0], 0.018, rubber, h)
    }
    place(new THREE.TorusGeometry(0.022, 0.006, 6, 12), metal, [0, 0.075, 0], h)
  }
  mergeStatic(g)
  return g
}

/** Merges the machine's fixed parts into one mesh per material: a few draw calls on a phone GPU instead of a
 * hundred. Held kit ('held*' groups) stays separate, since the renderer moves it every frame. The source
 * geometries are freed here; the merged ones belong to the group, freed with it. */
function mergeStatic(g: THREE.Group) {
  g.updateMatrixWorld(true)
  const byMat = new Map<THREE.Material, THREE.BufferGeometry[]>()
  const parts: THREE.Object3D[] = []
  for (const c of g.children) {
    if (c.name.startsWith('held')) continue
    parts.push(c)
    c.traverse(o => {
      if (!(o instanceof THREE.Mesh)) return
      const mat = o.material as THREE.Material
      // RoundedBoxGeometry is non-indexed and mergeGeometries wants all one way.
      const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
      o.geometry.dispose()
      byMat.set(mat, [...(byMat.get(mat) ?? []), geo.applyMatrix4(o.matrixWorld)])
    })
  }
  for (const p of parts) p.removeFromParent()
  for (const [mat, geos] of byMat) {
    const merged = mergeGeometries(geos)
    for (const x of geos) x.dispose()
    if (!merged) throw new Error('equipment: could not merge parts')
    const m = new THREE.Mesh(merged, mat)
    m.name = 'frame'
    g.add(m)
  }
}
