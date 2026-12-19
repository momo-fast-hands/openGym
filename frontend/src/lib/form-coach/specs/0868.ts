// Cable curl, standing, straight bar on the low pulley (0868). Plan (Cable Curl): 2 x 10-15 @ 1-2 RIR.
import type { FormSpec, Pose } from '../types.ts'

// Standing tall facing the low pulley, palms up on the bar about shoulder width apart. The upper arms hang at the
// sides (a few degrees forward so the bar clears the thighs) and never move.
const arms: Pose = { shoulderL: [6.4, 1.1, 1.9], wristL: [0, 90, 0], shoulderR: [6.4, 1.1, 1.9], wristR: [0, 90, 0] }

const spec: FormSpec = {
  id: '0868',
  equipment: 'cable-stack-low',
  poses: {
    // Contraction: elbow bent about 125 degrees, elbows still at the sides.
    top: { ...arms, elbowL: [125, 0, 0], elbowR: [125, 0, 0] },
    // Stretch: arms straight (elbow 5 degrees); the cable still pulls up and toward the stack here.
    bottom: { ...arms, elbowL: [5, 0, 0], elbowR: [5, 0, 0] },
  },
  tempo: { lower: 3, bottom: 0.5, lift: 1.5, top: 0.5 },
  breath: { lower: 'inhale', bottom: 'hold', lift: 'exhale', top: 'hold' },
  cues: { lower: 'Let the bar down slowly against the pull of the cable', bottom: 'Arms straight, stand tall; the cable keeps the tension on', lift: 'Curl the bar toward your shoulders, elbows pinned', top: 'Squeeze, then lower under control' },
  primary: ['biceps'], secondary: ['forearm'],
  mistakes: [
    'Leaning back to help the weight up',
    'Letting the elbows travel forward',
    'Letting the cable yank your arms straight at the bottom',
  ],
  hands: {
    top: { L: [0.199, 1.294, 0.228], R: [-0.199, 1.294, 0.228] },
    bottom: { L: [0.209, 0.867, 0.084], R: [-0.209, 0.867, 0.084] },
  },
  camera: 'side',
}
export default spec
