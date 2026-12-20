// Barbell Romanian deadlift (0085). Plan (Romanian Deadlift: 3 x 6-10 @ 2-3 RIR).
import type { FormSpec } from '../types.ts'

const spec: FormSpec = {
  id: '0085',
  equipment: 'barbell',
  poses: {
    // Top: standing tall, knees soft (15 degrees), overhand grip just outside the thighs, bar against the
    // thighs over the middle of the foot.
    top: { root: { y: 0.94, z: -0.049, pitch: 0 }, hipL: [10.9, 0, 2.8], kneeL: [15, 0, 0], ankleL: [4.1, 0, -2.7], hipR: [10.9, 0, 2.8], kneeR: [15, 0, 0], ankleR: [4.1, 0, -2.7], shoulderL: [10.5, 0, 3.6], elbowL: [3, 0, 0], wristL: [0, -90, 0], shoulderR: [10.5, 0, 3.6], elbowR: [3, 0, 0], wristR: [0, -90, 0] },
    // Halfway: hips travelling back, torso 37 degrees forward, bar still over the middle of the foot.
    mid: { root: { y: 0.924, z: -0.102, pitch: 37.5 }, hipL: [54.8, 0, 2.8], kneeL: [18, 0, 0], ankleL: [0.7, 0, -2.7], hipR: [54.8, 0, 2.8], kneeR: [18, 0, 0], ankleR: [0.7, 0, -2.7], shoulderL: [26.9, 0, 3.6], shoulderR: [26.9, 0, 3.6] },
    // Bottom: hips pushed well back, shins about vertical, knees still soft (24 degrees), back flat with the
    // torso 70 degrees forward, arms hanging about 12 degrees off vertical, bar just below the knees and close
    // to the shins, head in line with the back.
    bottom: { root: { y: 0.873, z: -0.222, pitch: 69.5 }, hipL: [99.3, 0, 2.8], kneeL: [24, 0, 0], ankleL: [-5.8, 0, -2.6], hipR: [99.3, 0, 2.8], kneeR: [24, 0, 0], ankleR: [-5.8, 0, -2.6], shoulderL: [55.9, 0, 3.6], elbowL: [3, 0, 0], wristL: [0, -90, 0], shoulderR: [55.9, 0, 3.6], elbowR: [3, 0, 0], wristR: [0, -90, 0] },
  },
  tempo: { lower: 3, bottom: 0.5, lift: 1.5, top: 0.5 },
  breath: { lower: 'brace', bottom: 'brace', lift: 'exhale', top: 'inhale' },
  cues: { lower: 'Brace, unlock your knees and push your hips back', bottom: 'Back flat, bar close to your legs; feel the stretch in your hamstrings', lift: 'Drive your hips forward to stand tall, breathing out', top: 'Stand tall without leaning back; breathe in and brace' },
  primary: ['hamstring', 'gluteal'], secondary: ['lower-back', 'forearm'],
  mistakes: [
    'Rounding the back to reach lower',
    'Letting the bar drift away from the legs',
    'Bending the knees more and more until it turns into a squat',
  ],
  hands: {
    top: { L: [0.225, 0.863, 0.066], R: [-0.225, 0.863, 0.066] },
    bottom: { L: [0.225, 0.492, 0.100], R: [-0.225, 0.492, 0.100] },
  },
  camera: 'angle', // raised three-quarter view: in Side the near plate hides the knees and the bar on the shins
}
export default spec
