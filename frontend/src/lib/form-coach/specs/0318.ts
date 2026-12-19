// Incline dumbbell curl (0318). Plan (Incline DB Curl: 3 x 8-12 @ 2 RIR).
import type { FormSpec, Pose } from '../types.ts'

// Back and head on the 55 degree pad, hips on the seat, feet flat.
const body: Pose = { root: { y: 0.58, z: 0.03, pitch: -35 }, hipL: [43.3, 2.1, 15.2], kneeL: [55.4, 0, 0], ankleL: [-22.9, 0, 0], hipR: [43.3, 2.1, 15.2], kneeR: [55.4, 0, 0], ankleR: [-22.9, 0, 0] }
// Upper arms hang straight down (35 degrees behind the torso on this pad) and never move. Palms forward.
const arms: Pose = { shoulderL: [-35, 0, 0], wristL: [0, 90, 0], shoulderR: [-35, 0, 0], wristR: [0, 90, 0] }

const spec: FormSpec = {
  id: '0318',
  equipment: 'incline-bench-steep',
  poses: {
    // Contraction: elbow bent about 125 degrees, upper arm still vertical.
    top: { ...body, ...arms, elbowL: [125, 0, 0], elbowR: [125, 0, 0] },
    // Stretch: arms straight down (elbow 5 degrees).
    bottom: { ...body, ...arms, elbowL: [5, 0, 0], elbowR: [5, 0, 0] },
  },
  tempo: { lower: 3, bottom: 0.5, lift: 1.5, top: 0.5 },
  breath: { lower: 'inhale', bottom: 'hold', lift: 'exhale', top: 'hold' },
  cues: { lower: 'Lower slowly until your arms are straight', bottom: 'Arms hang straight down; feel the stretch in your biceps', lift: 'Curl up; only your forearms move', top: 'Squeeze, elbows keep pointing at the floor' },
  primary: ['biceps'], secondary: ['forearm'],
  mistakes: [
    'Letting the elbows drift forward as you curl',
    'Stopping short of the stretch at the bottom',
    'Lifting the head and shoulders off the pad to swing the weight',
  ],
  hands: {
    top: { L: [0.19, 0.814, -0.027], R: [-0.19, 0.814, -0.027] },
    bottom: { L: [0.19, 0.406, -0.217], R: [-0.19, 0.406, -0.217] }
  },
  camera: 'side',
}
export default spec
