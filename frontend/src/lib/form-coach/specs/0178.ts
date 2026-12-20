// Single-arm cable lateral raise (0178), left arm working. Plan (Cable Lateral Raise): 3 x 10-20 @ 1-2 RIR.
import type { FormSpec, Pose } from '../types.ts'

// Standing tall beside the stack, the low pulley on the right. The right hand holds the machine's post for balance.
const free: Pose = { shoulderR: [-25.4, 0, 42.3], elbowR: [68.9, 0, 0], wristR: [0, 52.4, 0] }

const spec: FormSpec = {
  id: '0178',
  equipment: 'cable-stack-side',
  poses: {
    // Top: arm out to the side at shoulder height, about 20 degrees in front of the body line, elbow soft (15 degrees)
    // and level with or just above the hand, palm facing down.
    top: { ...free, shoulderL: [-13.4, -11.9, 92.8], elbowL: [15, 0, 0], wristL: [0, 12.7, 0] },
    // Bottom: the hand crosses slightly in front of the body, at hip height; the same elbow bend.
    bottom: { ...free, shoulderL: [25.2, -43.2, -11.3], elbowL: [15, 0, 0], wristL: [0, 12.7, 0] },
  },
  tempo: { lower: 3, bottom: 0.5, lift: 1.5, top: 0.5 },
  breath: { lower: 'inhale', bottom: 'hold', lift: 'exhale', top: 'hold' },
  cues: { lower: 'Lower slowly, letting your hand cross in front of your body', bottom: 'Stand tall; feel the stretch at the side of your shoulder', lift: 'Lead with your elbow, out to the side up to shoulder height', top: 'Shoulder down, elbow soft; pause for a moment' },
  primary: ['side-delts'], secondary: ['front-delts', 'trapezius'],
  mistakes: [
    'Shrugging your shoulder up toward your ear',
    'Swinging the torso to throw the weight up',
    'Letting the arm drop fast instead of lowering it with control',
  ],
  hands: {
    top: { L: [0.715, 1.405, 0.181], R: [-0.455, 1.053, 0.094] },
    bottom: { L: [0.065, 0.92, 0.208], R: [-0.455, 1.053, 0.094] },
  },
  camera: 'front',
}
export default spec
