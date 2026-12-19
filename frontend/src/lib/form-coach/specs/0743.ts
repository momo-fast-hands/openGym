// Sled hack squat (0743). Plan (Hack Squat: 3 x 6-10 @ 2-3 RIR).
import type { FormSpec, Pose } from '../types.ts'

// Back flat on the carriage pad (20 degrees back from upright, the rails' angle), hands on the handles by the
// shoulder pads. The carriage slides down the rails with the body, so only the legs change.
const arms: Pose = { shoulderL: [-3.2, 27.5, 26.4], elbowL: [147.4, 0, 0], shoulderR: [-3.2, 27.5, 26.4], elbowR: [147.4, 0, 0] }

const spec: FormSpec = {
  id: '0743',
  equipment: 'hack-squat',
  poses: {
    // Top: legs almost straight (knees 12 degrees, a soft lockout), feet flat mid-platform about hip width.
    top: { ...arms, root: { y: 1.046, z: -0.088, pitch: -20 }, hipL: [14.9, 0, 3.4], kneeL: [12, 0, 0], ankleL: [-16.1, 0, 2.4], hipR: [14.9, 0, 3.4], kneeR: [12, 0, 0], ankleR: [-16.1, 0, 2.4] },
    // Halfway down: keeps the feet planted (a straight blend of the joint angles would slide them).
    mid: { root: { y: 0.871, z: -0.024, pitch: -20 }, hipL: [50.6, 0, 5.9], kneeL: [78.1, 0, 0], ankleL: [14.3, 0, -1.3], hipR: [50.6, 0, 5.9], kneeR: [78.1, 0, 0], ankleR: [14.3, 0, -1.3] },
    // Bottom: hips just below the knees (knees about 111 degrees), knees over the toes, heels down, back still flat on the pad.
    bottom: { ...arms, root: { y: 0.696, z: 0.039, pitch: -20 }, hipL: [72.6, 0, 8.7], kneeL: [111.4, 0, 0], ankleL: [24.4, 0, 6.3], hipR: [72.6, 0, 8.7], kneeR: [111.4, 0, 0], ankleR: [24.4, 0, 6.3] },
  },
  tempo: { lower: 3, bottom: 0.5, lift: 1.5, top: 0.5 },
  breath: { lower: 'brace', bottom: 'brace', lift: 'exhale', top: 'inhale' },
  cues: { lower: 'Brace, then sit down slowly with your back flat on the pad', bottom: 'Knees over your toes, hips just below your knees, heels down', lift: 'Drive through your whole foot and breathe out as you rise', top: 'Stop just short of locking your knees; breathe in and brace' },
  primary: ['quadriceps'], secondary: ['gluteal', 'adductors'],
  mistakes: [
    'Letting the knees cave inward on the way up',
    'Lifting the heels off the platform',
    'Slamming the knees into lockout at the top',
  ],
  hands: {
    top: { L: [0.287, 1.449, -0.125], R: [-0.287, 1.449, -0.125] },
    bottom: { L: [0.287, 1.099, 0.002], R: [-0.287, 1.099, 0.002] },
  },
  camera: 'side',
}
export default spec
