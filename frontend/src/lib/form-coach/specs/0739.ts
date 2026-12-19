// Sled 45 degree leg press (0739). Plan (Leg Press: 3 x 10-15 @ 2 RIR).
import type { FormSpec, Pose } from '../types.ts'

// Back and hips on the reclined pad (30 degrees up from flat), hands on the side handles. The body stays put;
// the sled under the feet runs on the 45 degree rails.
const body: Pose = { root: { y: 0.62, z: -0.12, pitch: -60 }, shoulderL: [15, 0, 12], elbowL: [25, 0, 0], shoulderR: [15, 0, 12], elbowR: [25, 0, 0] }

const spec: FormSpec = {
  id: '0739',
  equipment: 'leg-press-45',
  poses: {
    // Top: legs almost straight (knees 10 degrees, never locked), feet flat on the platform about hip width.
    top: { ...body, hipL: [70, 0, 3.4], kneeL: [10, 0, 0], ankleL: [-15, 0, 0], hipR: [70, 0, 3.4], kneeR: [10, 0, 0], ankleR: [-15, 0, 0] },
    // Bottom: knees at 90 degrees and in line with the feet, heels down; it stops here, before the hips
    // would curl up off the seat (hip bend about 106 degrees).
    bottom: { ...body, hipL: [105.9, 0, 5.3], kneeL: [90, 0, 0], ankleL: [29.2, 0, 0.5], hipR: [105.9, 0, 5.3], kneeR: [90, 0, 0], ankleR: [29.2, 0, 0.5] },
  },
  tempo: { lower: 3, bottom: 0.5, lift: 1.5, top: 0.5 },
  breath: { lower: 'brace', bottom: 'brace', lift: 'exhale', top: 'inhale' },
  cues: { lower: 'Brace and let the sled come down slowly, knees in line with your toes', bottom: 'Stop at about 90 degrees at the knee, before your hips curl off the seat', lift: 'Push through your whole foot and breathe out', top: 'Keep a slight bend in your knees; breathe in and brace' },
  primary: ['quadriceps'], secondary: ['gluteal', 'adductors'],
  mistakes: [
    'Going so deep that the hips roll up and the lower back leaves the pad',
    'Locking the knees out hard at the top',
    'Letting the knees fall in toward each other',
  ],
  hands: {
    top: { L: [0.301, 0.826, 0.007], R: [-0.301, 0.826, 0.007] },
    bottom: { L: [0.301, 0.826, 0.007], R: [-0.301, 0.826, 0.007] },
  },
  camera: 'side',
}
export default spec
