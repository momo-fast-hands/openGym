// Chest-supported dumbbell row (9698). Plan (Chest-Supported Row: 3 x 8-12 @ 2 RIR).
import type { FormSpec, Pose } from '../types.ts'

// Face down on the 35 degree incline pad (pelvis turned 180 so the chest faces the pad), chest at the top
// edge and head over it, standing astride the end of the bench: feet flat about shoulder width apart,
// knees slightly bent (about 24 degrees), legs leaning into the bench. Head raised so the face clears the pad.
const body: Pose = { root: { y: 0.818, z: -0.33, pitch: -55 }, pelvis: [0, 180, 0], neck: [-30, 0, 0], head: [-15, 0, 0], hipL: [179.4, 42.4, 149.4], kneeL: [23.5, 0, 0], ankleL: [-14.9, 0, 0], hipR: [179.4, 42.4, 149.4], kneeR: [23.5, 0, 0], ankleR: [-14.9, 0, 0] }

const spec: FormSpec = {
  id: '9698',
  equipment: 'incline-bench-prone',
  poses: {
    // Contraction: elbows driven back to torso level, about 20 degrees out from the body, forearms vertical, dumbbells beside the lower ribs, neutral grip.
    top: { ...body, shoulderL: [-34.9, 0, 20], elbowL: [89.9, 0, 0], wristL: [0, 18.4, 0], shoulderR: [-34.9, 0, 20], elbowR: [89.9, 0, 0], wristR: [0, 18.4, 0] },
    // Stretch: arms hang straight down from the shoulders (elbows about 5 degrees), palms facing in.
    bottom: { ...body, shoulderL: [52.3, 0, 0], elbowL: [5, 0, 0], wristL: [0, 0, 0], shoulderR: [52.3, 0, 0], elbowR: [5, 0, 0], wristR: [0, 0, 0] },
  },
  tempo: { lower: 3, bottom: 0.5, lift: 1.5, top: 1 },
  breath: { lower: 'inhale', bottom: 'hold', lift: 'exhale', top: 'hold' },
  cues: { lower: 'Lower the dumbbells slowly until your arms hang straight', bottom: 'Let your shoulder blades spread; chest stays on the pad', lift: 'Lead with your elbows and row toward your hips', top: 'Squeeze your shoulder blades together for a moment' },
  primary: ['upper-back', 'lats'], secondary: ['rear-delts', 'biceps', 'forearm'],
  mistakes: [
    'Lifting the chest off the pad to heave the weight',
    'Curling the dumbbells up with the arms instead of driving the elbows',
    'Shrugging the shoulders up toward the ears',
  ],
  hands: {
    top: { L: [-0.293, 0.827, -0.433], R: [0.293, 0.827, -0.433] },
    bottom: { L: [-0.19, 0.528, -0.711], R: [0.19, 0.528, -0.711] },
  },
  camera: 'side',
}
export default spec
