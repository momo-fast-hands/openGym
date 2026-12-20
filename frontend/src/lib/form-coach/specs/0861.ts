// Seated cable row, close-grip V handle (0861). Plan (Seated Cable Row: 2 x 10-15 @ 1-2 RIR).
import type { FormSpec, Pose } from '../types.ts'

// Seated, feet on the foot plate, knees soft. Tall at the contraction, a small hinge forward at the stretch.
const legsTop: Pose = { root: { y: 0.48, z: 0, pitch: 0 }, hipL: [103.5, 1.4, 5.6], kneeL: [48.9, 0, 0], ankleL: [55.5, 0, 0], hipR: [103.5, 1.4, 5.6], kneeR: [48.9, 0, 0], ankleR: [55.5, 0, 0] }
const legsMid: Pose = { root: { y: 0.48, z: 0, pitch: 6 }, hipL: [109, 1.4, 5.5], kneeL: [48, 0, 0], ankleL: [54.9, 0, 0], hipR: [109, 1.4, 5.5], kneeR: [48, 0, 0], ankleR: [54.9, 0, 0] }
const legsBottom: Pose = { root: { y: 0.48, z: 0, pitch: 12 }, hipL: [114.5, 1.4, 5.5], kneeL: [47, 0, 0], ankleL: [54.4, 0, 0], hipR: [114.5, 1.4, 5.5], kneeR: [47, 0, 0], ankleR: [54.4, 0, 0] }

const spec: FormSpec = {
  id: '0861',
  equipment: 'seated-row',
  poses: {
    // Contraction: torso upright, handle at the lower ribs, elbows back past the torso and close to the sides.
    top: { ...legsTop, shoulderL: [-31.9, -31.7, 8.1], elbowL: [132.7, 0, 0], wristL: [0, -17.6, 0], shoulderR: [-31.9, -31.7, 8.1], elbowR: [132.7, 0, 0], wristR: [0, -17.6, 0] },
    // Halfway: torso 6 degrees forward, handle at the same height (keeps the cable level).
    mid: { ...legsMid, shoulderL: [24.3, -19.2, -4.1], elbowL: [96.3, 0, 0], wristL: [0, -5.8, 0], shoulderR: [24.3, -19.2, -4.1], elbowR: [96.3, 0, 0], wristR: [0, -5.8, 0] },
    // Stretch: arms straight toward the pulley, torso hinged about 12 degrees forward from the hips, back flat.
    bottom: { ...legsBottom, shoulderL: [91.9, -13.3, -11.4], elbowL: [3.5, 0, 0], wristL: [0, 5, 0], shoulderR: [91.9, -13.3, -11.4], elbowR: [3.5, 0, 0], wristR: [0, 5, 0] },
  },
  tempo: { lower: 3, bottom: 0.5, lift: 1.5, top: 1 },
  breath: { lower: 'inhale', bottom: 'hold', lift: 'exhale', top: 'hold' },
  cues: { lower: 'Let the handle pull your arms forward slowly', bottom: 'Arms long, lean forward a little and feel your back stretch', lift: 'Sit tall and lead with your elbows to your lower ribs', top: 'Squeeze your shoulder blades together' },
  primary: ['upper-back', 'lats'], secondary: ['rear-delts', 'biceps', 'forearm'],
  mistakes: [
    'Rocking the torso back and forth to move the weight',
    'Pulling with the arms and shrugging instead of driving the elbows back',
    'Rounding the lower back at the stretch',
  ],
  hands: {
    top: { L: [0.104, 0.755, 0.081], R: [-0.104, 0.755, 0.081] },
    bottom: { L: [0.079, 0.834, 0.636], R: [-0.079, 0.834, 0.636] }
  },
  camera: 'side',
}
export default spec
