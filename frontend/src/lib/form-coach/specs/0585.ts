// Lever leg extension (0585). Plan (Leg Extension: 2 x 10-15 @ 1-2 RIR).
import type { FormSpec, Pose } from '../types.ts'

// Seated upright against the back pad, thighs flat on the seat, the backs of the knees at its front edge so
// the knees line up with the machine's pivot; hands on the seat handles. The shin pad sits just above the ankles.
const body: Pose = { root: { y: 0.585, z: -0.075, pitch: 0 }, hipL: [90, 0, 0], ankleL: [10, 0, 0], hipR: [90, 0, 0], ankleR: [10, 0, 0], shoulderL: [5, 0, 10], elbowL: [15, 0, 0], shoulderR: [5, 0, 10], elbowR: [15, 0, 0] }

const spec: FormSpec = {
  id: '0585',
  equipment: 'leg-extension',
  poses: {
    // Top: legs fully straight (knees 3 degrees), thighs squeezed.
    top: { ...body, kneeL: [3, 0, 0], kneeR: [3, 0, 0] },
    // Bottom: knees bent 95 degrees, feet a little under the seat.
    bottom: { ...body, kneeL: [95, 0, 0], kneeR: [95, 0, 0] },
  },
  tempo: { lower: 3, bottom: 0.5, lift: 1.5, top: 1 },
  breath: { lower: 'inhale', bottom: 'hold', lift: 'exhale', top: 'hold' },
  cues: { lower: 'Lower the pad slowly, under control', bottom: 'Knees in line with the pivot, back against the pad', lift: 'Straighten your legs all the way, breathing out', top: 'Squeeze your thighs for a moment' },
  primary: ['quadriceps'], secondary: [],
  mistakes: [
    'Kicking the weight up with momentum',
    'Dropping the weight fast instead of lowering it',
    'Sitting with the knees out of line with the pivot',
  ],
  hands: {
    top: { L: [0.286, 0.520, 0.039], R: [-0.286, 0.520, 0.039] },
    bottom: { L: [0.286, 0.520, 0.039], R: [-0.286, 0.520, 0.039] },
  },
  camera: 'side',
}
export default spec
