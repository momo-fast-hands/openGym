// Lever standing calf raise (0605). Plan (Calf Raise: 3 x 8-15 @ 1-2 RIR).
import type { FormSpec, Pose } from '../types.ts'

// Standing under the shoulder pads, hands on their handles, the balls of the feet on the back edge of the
// block and the heels hanging off it. Knees nearly straight (4 degrees) the whole rep; the body stays stacked
// over the balls of the feet.
const body: Pose = { kneeL: [4, 0, 0], kneeR: [4, 0, 0], shoulderL: [2, 34.9, 33.3], elbowL: [152.3, 0, 0], shoulderR: [2, 34.9, 33.3], elbowR: [152.3, 0, 0] }

const spec: FormSpec = {
  id: '0605',
  equipment: 'standing-calf',
  poses: {
    // Top: as high as the ankles go (26 degrees of pointing the foot), heels well above the block.
    top: { ...body, root: { y: 1.103, z: 0.08, pitch: 2.4 }, hipL: [2.3, 0, 0], ankleL: [-25.9, 0, 0], hipR: [2.3, 0, 0], ankleR: [-25.9, 0, 0] },
    // Bottom: heels below the block (ankles bent 19 degrees), a full calf stretch.
    bottom: { ...body, root: { y: 1.02, z: 0.08, pitch: 2.4 }, hipL: [-2.4, 0, 0], ankleL: [18.9, 0, 0], hipR: [-2.4, 0, 0], ankleR: [18.9, 0, 0] },
  },
  tempo: { lower: 2, bottom: 1, lift: 1, top: 1 },
  breath: { lower: 'inhale', bottom: 'hold', lift: 'exhale', top: 'hold' },
  cues: { lower: 'Lower your heels slowly below the step', bottom: 'Pause in the stretch; no bouncing', lift: 'Rise as high as you can onto the balls of your feet', top: 'Squeeze your calves at the top' },
  primary: ['calves'], secondary: [],
  mistakes: [
    'Bouncing out of the bottom',
    'Bending the knees to push the weight up',
    'Cutting the range short at the top or the bottom',
  ],
  hands: {
    top: { L: [0.291, 1.514, 0.176], R: [-0.291, 1.514, 0.176] },
    bottom: { L: [0.291, 1.431, 0.176], R: [-0.291, 1.431, 0.176] },
  },
  camera: 'side',
}
export default spec
