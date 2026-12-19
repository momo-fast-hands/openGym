// Dumbbell hammer curl, standing (0313). Plan (Hammer Curl: 2 x 10-15 @ 1-2 RIR).
import type { FormSpec, Pose } from '../types.ts'

// Standing tall. Upper arms by the sides (6 degrees out so the dumbbells clear the thighs), neutral grip.
const arms: Pose = { shoulderL: [0, 0, 6], wristL: [0, 0, 0], shoulderR: [0, 0, 6], wristR: [0, 0, 0] }

const spec: FormSpec = {
  id: '0313',
  equipment: 'dumbbells',
  poses: {
    // Contraction: elbow bent about 125 degrees, thumbs up, elbows still at the sides.
    top: { ...arms, elbowL: [125, 0, 0], elbowR: [125, 0, 0] },
    // Stretch: arms straight down (elbow 5 degrees).
    bottom: { ...arms, elbowL: [5, 0, 0], elbowR: [5, 0, 0] },
  },
  tempo: { lower: 3, bottom: 0.5, lift: 1.5, top: 0.5 },
  breath: { lower: 'inhale', bottom: 'hold', lift: 'exhale', top: 'hold' },
  cues: { lower: 'Lower slowly, thumbs pointing up', bottom: 'Arms straight, elbows by your sides', lift: 'Curl up with palms facing each other; only your forearms move', top: 'Squeeze, elbows stay pinned to your sides' },
  primary: ['biceps', 'forearm'], secondary: [],
  mistakes: [
    'Swinging the body to get the weight up',
    'Elbows drifting forward or away from the sides',
    'Dropping the weight fast instead of lowering it',
  ],
  hands: {
    top: { L: [0.206, 1.27, 0.213], R: [-0.206, 1.27, 0.213] },
    bottom: { L: [0.248, 0.864, 0.023], R: [-0.248, 0.864, 0.023] }
  },
  camera: 'side',
}
export default spec
