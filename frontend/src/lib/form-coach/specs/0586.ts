// Lever lying leg curl (0586). Plan (Leg Curl: 3 x 10-15 @ 1-2 RIR).
import type { FormSpec, Pose } from '../types.ts'

// Face down on the pad, hips pressed into it, knees just past its end (in line with the pivot), the roller
// on the backs of the lower legs above the heels; head up a little, hands on the handles under the front.
const body: Pose = { root: { y: 0.84, z: 0, pitch: 90 }, neck: [-20, 0, 0], head: [-20, 0, 0], ankleL: [10, 0, 0], ankleR: [10, 0, 0], shoulderL: [102.7, 0, 11.8], elbowL: [99.3, 0, 0], shoulderR: [102.7, 0, 11.8], elbowR: [99.3, 0, 0] }

const spec: FormSpec = {
  id: '0586',
  equipment: 'lying-leg-curl',
  poses: {
    // Top: heels curled toward the glutes (knees 120 degrees), hips still on the pad.
    top: { ...body, kneeL: [120, 0, 0], kneeR: [120, 0, 0] },
    // Bottom: legs almost straight (knees 5 degrees), full stretch without locking.
    bottom: { ...body, kneeL: [5, 0, 0], kneeR: [5, 0, 0] },
  },
  tempo: { lower: 3, bottom: 0.5, lift: 1.5, top: 1 },
  breath: { lower: 'inhale', bottom: 'hold', lift: 'exhale', top: 'hold' },
  cues: { lower: 'Lower slowly until your legs are almost straight', bottom: 'Full stretch, hips pressed into the pad', lift: 'Curl your heels toward your glutes, breathing out', top: 'Squeeze your hamstrings; hips stay down' },
  primary: ['hamstring'], secondary: ['calves'],
  mistakes: [
    'Lifting the hips off the pad to finish the curl',
    'Stopping short of the stretch at the bottom',
    'Dropping the weight fast instead of lowering it',
  ],
  hands: {
    top: { L: [0.243, 0.650, 0.776], R: [-0.243, 0.650, 0.776] },
    bottom: { L: [0.243, 0.650, 0.776], R: [-0.243, 0.650, 0.776] },
  },
  camera: 'side',
}
export default spec
