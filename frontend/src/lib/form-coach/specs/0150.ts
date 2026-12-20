// Lat pulldown, wide overhand grip (0150). Plan (Lat Pulldown: 3 x 8-12 @ 2 RIR).
import type { FormSpec, Pose } from '../types.ts'

// Seated, thighs under the knee pad, feet flat, torso leaning back about 12 degrees the whole rep.
const body: Pose = { root: { y: 0.55, z: 0, pitch: -12 }, hipL: [75, -1.8, 5.8], kneeL: [83.4, 0, 0], ankleL: [-3.8, 0, 0], hipR: [75, -1.8, 5.8], kneeR: [83.4, 0, 0], ankleR: [-3.8, 0, 0] }

const spec: FormSpec = {
  id: '0150',
  equipment: 'lat-pulldown',
  poses: {
    // Contraction: bar just in front of the upper chest, elbows down and slightly behind the torso, wide overhand grip.
    top: { ...body, shoulderL: [-4.7, 38, 41.2], elbowL: [134.4, 0, 0], wristL: [0, -31.1, 0], shoulderR: [-4.7, 38, 41.2], elbowR: [134.4, 0, 0], wristR: [0, -31.1, 0] },
    // Halfway: bar at nose height a hand in front of the face, elbows out to the sides (keeps the bar on its real path).
    mid: { ...body, shoulderL: [35.7, -7.5, 96.6], elbowL: [103, 0, 0], wristL: [0, -11.5, 0], shoulderR: [35.7, -7.5, 96.6], elbowR: [103, 0, 0], wristR: [0, -11.5, 0] },
    // Stretch: arms nearly straight overhead (elbows about 10 degrees), hands on the bar wider than the shoulders.
    bottom: { ...body, shoulderL: [75.5, -68.1, 81.5], elbowL: [9.9, 0, 0], wristL: [0, -1, 0], shoulderR: [75.5, -68.1, 81.5], elbowR: [9.9, 0, 0], wristR: [0, -1, 0] },
  },
  tempo: { lower: 3, bottom: 0.5, lift: 1.5, top: 0.5 },
  breath: { lower: 'inhale', bottom: 'hold', lift: 'exhale', top: 'hold' },
  cues: { lower: 'Let the bar rise slowly until your arms are straight', bottom: 'Feel the stretch along your sides, chest stays up', lift: 'Drive your elbows down and back, bar to your upper chest', top: 'Squeeze your back; lean back only a little' },
  primary: ['lats'], secondary: ['upper-back', 'rear-delts', 'biceps', 'forearm'],
  mistakes: [
    'Swinging the torso back to yank the weight down',
    'Pulling the bar down behind the neck',
    'Stopping before the arms are straight at the top',
  ],
  hands: {
    top: { L: [0.366, 0.934, 0.011], R: [-0.366, 0.934, 0.011] },
    bottom: { L: [0.354, 1.533, 0.007], R: [-0.354, 1.533, 0.007] }
  },
  camera: 'side',
}
export default spec
