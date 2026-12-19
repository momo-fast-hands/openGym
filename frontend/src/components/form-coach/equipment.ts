// Gym equipment from boxes and cylinders, in the mannequin's frame (mannequin.ts: y up, metres, the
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
import { themeColor } from './mannequin.ts'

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
export const LEG_PRESS_RAILS: V3 = [0, Math.SQRT1_2, Math.SQRT1_2]
/** Where the lever of a leg extension or leg curl pivots, as (y, z): the knee joint must sit on this axis. */
export const KNEE_PIVOTS: Partial<Record<EquipmentKind, [number, number]>> = { 'leg-extension': [0.555, 0.345], 'lying-leg-curl': [0.84, -0.45] }
/** The standing calf block's top surface: its height, and the z of its back edge (the heels hang off behind it). */
export const CALF_BLOCK = { top: 0.1, backEdge: 0.08 }

export function buildEquipment(kind: EquipmentKind): THREE.Group {
  const frame = new THREE.MeshStandardMaterial({ color: themeColor('--surface-3', '#3a3a3c'), roughness: 0.7, metalness: 0.3 })
  const pad = new THREE.MeshStandardMaterial({ color: themeColor('--surface-2', '#2c2c2e'), roughness: 0.95, metalness: 0 })
  const metal = new THREE.MeshStandardMaterial({ color: '#b0b0b5', roughness: 0.35, metalness: 0.8 })
  const g = new THREE.Group()
  g.name = kind

  const box = (w: number, h: number, d: number, at: V3, mat = frame, rotX = 0, parent: THREE.Object3D = g) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat)
    m.position.set(...at)
    m.rotation.x = rotX
    parent.add(m)
    return m
  }
  // A cylinder along x (bars, rollers), or along y with alongY.
  const cyl = (r: number, len: number, at: V3, mat = metal, alongY = false, parent: THREE.Object3D = g) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 16), mat)
    m.position.set(...at)
    if (!alongY) m.rotation.z = Math.PI / 2
    parent.add(m)
    return m
  }
  const post = (x: number, z: number, h: number) => box(0.06, h, 0.06, [x, h / 2, z])
  const seat = (y: number, z = 0, d = 0.4) => { box(0.32, 0.07, d, [0, y, z], pad); post(0, z, y - 0.035) }
  const backrest = (y: number, z: number, h = 0.6, tilt = 0) => box(0.3, h, 0.07, [0, y, z], pad, tilt)
  const column = (x: number, z: number, h: number, pulleyY: number) => {
    post(x - 0.06, z, h); post(x + 0.06, z, h)
    box(0.2, 0.06, 0.1, [x, h, z])
    box(0.16, 0.5, 0.08, [x, 0.25, z], frame) // weight stack
    cyl(0.05, 0.04, [x, pulleyY, z], metal)
  }
  const bar = (len: number, plateR: number, parent: THREE.Object3D) => {
    cyl(0.014, len, [0, 0, 0], metal, false, parent)
    for (const s of [1, -1]) cyl(plateR, 0.05, [s * (len / 2 - 0.2), 0, 0], frame, false, parent)
  }
  const held = (name: string, at: V3, rotX = 0) => { const h = new THREE.Group(); h.name = name; h.position.set(...at); h.rotation.x = rotX; g.add(h); return h }
  // A roller pad across both shins on a lever arm that pivots at the knee (leg extension, leg curl), in the shin's frame.
  const roller = (front: number, rotX: number) => {
    const [, y, z] = EQUIPMENT_ANCHORS[kind].feet!.L
    const h = held('heldShin', [0, y, z], rotX)
    cyl(0.05, 0.4, [0, 0.07, front], pad, false, h)
    box(0.04, 0.4, 0.04, [-0.22, 0.25, front / 2], metal, 0, h)
    cyl(0.04, 0.06, [-0.22, 0.42, 0], metal, false, h) // the pivot, on the knee's axis (lifter's right, clear of the Side view)
  }
  // A dumbbell (or with plates false, a machine grip) per hand: handle along the hand's grip, turned by the viewer with the wrist.
  const dumbbells = (at: Pair, plates = true, grip = metal) => {
    for (const side of ['L', 'R'] as const) {
      const h = held(`held${side}`, at[side])
      h.rotation.y = Math.PI / 2 // neutral grip, handle along z
      cyl(plates ? 0.015 : 0.02, 0.14, [0, 0, 0], grip, false, h)
      if (plates) for (const s of [1, -1]) cyl(0.06, 0.05, [s * 0.1, 0, 0], frame, false, h)
    }
  }

  switch (kind) {
    case 'flat-bench': {
      box(0.28, 0.06, 1.2, [0, 0.45, -0.3], pad); post(0, 0.2, 0.42); post(0, -0.8, 0.42)
      // One dumbbell held upright in both hands (seated overhead extension); 'held' follows the palms.
      const h = held('held', [0, 0.8, 0.1])
      cyl(0.015, 0.14, [0, 0, 0], metal, true, h)
      for (const s of [1, -1]) cyl(0.06, 0.05, [0, s * 0.1, 0], frame, true, h)
      break
    }
    case 'incline-bench':
    case 'incline-bench-prone':
    case 'incline-bench-steep': {
      seat(0.45, 0.12, 0.35)
      const a = ((kind === 'incline-bench-steep' ? 55 : 35) * Math.PI) / 180 // back pad up from horizontal, rising toward -z
      const mid: V3 = [0, 0.45 + 0.5 * Math.sin(a), -0.05 - 0.5 * Math.cos(a)]
      box(0.28, 0.06, 1.0, mid, pad, a)
      post(0, mid[2], mid[1] - 0.03)
      dumbbells(pair(0.2, 0.8, 0.3))
      break
    }
    case 'chest-press':
    case 'shoulder-press':
      seat(0.45); backrest(0.85, -0.22)
      post(0.35, -0.3, 1.5); post(-0.35, -0.3, 1.5)
      dumbbells(EQUIPMENT_ANCHORS[kind].handles!, false) // the grips travel with the hands
      break
    case 'cable-stack-dual':
      column(1.15, 0, 2.3, 1.4); column(-1.15, 0, 2.3, 1.4); box(2.4, 0.06, 0.1, [0, 2.3, 0])
      dumbbells(pair(1.1, 1.35, 0.05), false) // D-handle grips on the cable ends (moved to the hands by the viewer)
      break
    case 'cable-stack-high': // a 0.5 m straight bar: room for a shoulder-width grip (cable pushdown) as well as a close one
      column(0, 0.55, 2.2, 2.0); cyl(0.015, 0.5, [0, 0, 0], metal, false, held('held', [0, 1.25, 0.35]))
      break
    case 'cable-stack-low': // the straight bar on the cable end comes up with the hands (cable curl)
      column(0, 0.55, 2.0, 0.15); cyl(0.015, 0.5, [0, 0, 0], metal, false, held('held', [0, 0.79, 0.1]))
      break
    case 'cable-stack-side': { // one D-handle in the left hand
      column(-0.55, 0.15, 2.0, 0.15)
      const h = held('heldL', [0.2, 0.8, 0.1])
      h.rotation.y = Math.PI / 2
      cyl(0.02, 0.12, [0, 0, 0], metal, false, h)
      break
    }
    case 'cable-stack-rope': // the rope's two ends, one in each hand (dark, so they read as rope); the viewer draws the strands
      column(0, -0.6, 2.2, 1.8)
      dumbbells(pair(0.1, 1.55, 0), false, frame)
      break
    case 'lat-pulldown':
      seat(0.45); box(0.34, 0.08, 0.08, [0, 0.7, 0.25], pad) // knee pad
      column(0, 0.5, 2.4, 2.25); box(0.06, 0.06, 0.4, [0, 2.38, 0.3])
      cyl(0.015, 1.1, [0, 0, 0], metal, false, held('held', [0, 1.6, 0.1])) // the bar comes down with the hands
      break
    case 'seated-row':
      box(0.32, 0.07, 0.7, [0, 0.4, 0.1], pad); post(0, 0.1, 0.37)
      box(0.4, 0.3, 0.05, [0, 0.3, 0.78], frame, -0.35) // foot plate
      column(0, 1.0, 1.6, 0.8)
      { // close-grip V handle on the cable end: a crossbar and two upright grips, moved with the hands
        const h = held('held', [0, 0.85, 0.55])
        cyl(0.015, 0.12, [0, 0, 0], metal, false, h)
        for (const s of [1, -1]) cyl(0.016, 0.12, [s * 0.06, 0, 0], metal, true, h)
      }
      break
    case 'reverse-fly-machine':
      seat(0.45); box(0.3, 0.5, 0.08, [0, 0.95, 0.25], pad)
      post(0, 0.6, 1.9); box(0.9, 0.05, 0.05, [0, 1.9, 0.6])
      dumbbells(EQUIPMENT_ANCHORS[kind].handles!, false) // the upright grips swing out with the hands
      break
    case 'hack-squat': {
      const a = (20 * Math.PI) / 180 // the rails lean back 20 degrees from vertical
      box(0.6, 0.06, 0.5, [0, 0.186, 0.398], frame, -0.12) // foot platform, toes up a little
      box(0.5, 0.15, 0.3, [0, 0.075, 0.4]); box(0.5, 0.04, 0.8, [0, 0.02, 0.1]) // its base, tied to the rails
      for (const s of [1, -1]) box(0.06, 1.8, 0.06, [s * 0.15, 0.99, -0.291], frame, -a) // rails, just behind the back pad
      // The carriage slides down the rails with the lifter; its handles are the grips by the shoulder pads.
      const h = held('held', [0, 1.522, -0.092])
      box(0.36, 0.8, 0.07, [0, -0.244, -0.235], pad, -a, h) // back pad, the lifter's back flat on it
      for (const s of [1, -1]) {
        box(0.1, 0.06, 0.18, [s * 0.17, 0.046, -0.186], pad, -a, h) // shoulder pads
        cyl(0.02, 0.12, [s * 0.28, 0, 0], metal, true, h) // upright handles
      }
      break
    }
    case 'leg-press-45': {
      box(0.4, 0.07, 0.4, [0, 0.47, -0.15], pad); post(0, -0.15, 0.435) // seat
      backrest(0.659, -0.478, 0.75, -Math.PI / 3); post(0, -0.6, 0.55) // back pad, 30 degrees up from flat
      dumbbells(pair(0.316, 0.84, 0.085), false) // side handles
      for (const s of [1, -1]) post(s * 0.316, 0.085, 0.82)
      for (const s of [1, -1]) box(0.06, 0.06, 1.8, [s * 0.25, 1.028, 0.768], frame, -Math.PI / 4) // rails
      post(0, 1.35, 1.5); box(0.5, 0.04, 1.9, [0, 0.02, 0.55])
      // The sled rides up the rails under the feet; its foot plate is set nearly upright (75 degrees from flat).
      const h = held('heldFeet', [0, 1.084, 0.59])
      box(0.7, 0.75, 0.05, [0, 0.124, 0.075], frame, -0.261, h)
      box(0.6, 0.06, 0.5, [0, 0.074, 0.223], frame, -Math.PI / 4, h)
      break
    }
    case 'leg-extension':
      seat(0.45, 0.05, 0.5); backrest(0.85, -0.22) // the seat's front edge at the backs of the knees
      dumbbells(pair(0.299, 0.446, 0.067), false) // seat handles
      { const [y, z] = KNEE_PIVOTS[kind]!; box(0.05, y, 0.05, [-0.25, y / 2, z]) } // the lever's post, its pivot on the knee's axis
      roller(0.1, 0.087) // in front of the shins, just above the ankles
      break
    case 'lying-leg-curl':
      box(0.32, 0.07, 1.2, [0, 0.72, 0.2], pad); post(0, 0.65, 0.685); post(0, -0.25, 0.685) // pad ends just before the knees
      dumbbells(pair(0.24, 0.68, 0.85), false) // handles under the front of the pad
      for (const s of [1, -1]) post(s * 0.24, 0.85, 0.66)
      { const [y, z] = KNEE_PIVOTS[kind]!; box(0.05, y, 0.05, [-0.25, y / 2, z]) } // the lever's post, its pivot on the knee's axis
      roller(-0.1, 1.658) // on the backs of the lower legs, above the heels
      break
    case 'standing-calf': {
      box(0.6, 0.1, 0.25, [0, 0.05, 0.205], metal) // block (light, so it shows against the floor): the balls of the feet on its back edge, heels hanging off
      post(0.35, -0.2, 1.9); post(-0.35, -0.2, 1.9); box(0.76, 0.06, 0.06, [0, 1.9, -0.2])
      // Shoulder pads with handles, rising and falling with the lifter.
      const h = held('held', [0, 1.573, 0.23])
      for (const s of [1, -1]) {
        box(0.12, 0.08, 0.25, [s * 0.17, 0.085, -0.13], pad, 0, h)
        cyl(0.02, 0.12, [s * 0.28, 0, 0], metal, true, h)
      }
      box(0.7, 0.05, 0.05, [0, 0.085, -0.3], frame, 0, h) // the lever behind the pads
      break
    }
    case 'barbell':
      bar(2.2, 0.225, held('held', [0, 0.8, 0.08]))
      break
    case 'ez-bar': {
      const h = held('held', [0, 0.8, 0.08])
      bar(1.3, 0.15, h)
      for (const s of [1, -1]) box(0.12, 0.012, 0.035, [s * 0.21, 0, 0.02], metal, 0, h) // the angled outer grips
      break
    }
    case 'dumbbells':
      dumbbells(pair(0.2, 0.8, 0))
      break
    default: { const _never: never = kind; throw new Error(`no equipment for ${_never}`) }
  }
  return g
}
