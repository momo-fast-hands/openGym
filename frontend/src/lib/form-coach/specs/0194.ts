// Overhead cable triceps extension with a rope (0194). Plan (Overhead Cable Extension): 2 x 10-15 @ 1-2 RIR.
import type { FormSpec, Pose } from '../types.ts'

// Facing away from the pulley, left foot forward in a staggered stance, torso leaning forward about 20 degrees,
// head up. Soft knees.
const body: Pose = { root: { y: 0.916, z: 0.003, pitch: 0 }, pelvis: [15, 0, 0], spine: [5, 0, 0], neck: [-10, 0, 0], hipL: [36.8, 0, 2.1], kneeL: [15, 0, 0], ankleL: [-6.8, 0, 0], hipR: [6.1, 0, 2.1], kneeR: [12, 0, 0], ankleR: [20.9, 0, 0] }

const spec: FormSpec = {
  id: '0194',
  equipment: 'cable-stack-rope',
  poses: {
    // Lockout: arms straight forward and up (elbow 8 degrees), the rope ends spread a little wider than at the stretch.
    // The elbows stay in the same place in both poses: beside the head, pointing forward and up.
    top: { ...body, shoulderL: [164.8, 3, -3.8], elbowL: [8, 0, 0], wristL: [0, 22.2, 0], shoulderR: [164.8, 3, -3.8], elbowR: [8, 0, 0], wristR: [0, 22.2, 0] },
    // Stretch: elbow bent about 135 degrees, hands behind the head at neck height, palms facing each other.
    bottom: { ...body, shoulderL: [166.4, -20.3, -4.1], elbowL: [135, 0, 0], wristL: [0, -6.7, 0], shoulderR: [166.4, -20.3, -4.1], elbowR: [135, 0, 0], wristR: [0, -6.7, 0] },
  },
  tempo: { lower: 3, bottom: 0.5, lift: 1.5, top: 0.5 },
  breath: { lower: 'inhale', bottom: 'hold', lift: 'exhale', top: 'hold' },
  cues: { lower: 'Bend your elbows slowly and let the rope travel behind your head', bottom: 'Elbows point forward and up; feel the stretch', lift: 'Straighten your arms, breathing out, and pull the rope ends apart at the finish', top: 'Squeeze; ribs down, elbows close to your head' },
  primary: ['triceps'], secondary: [],
  mistakes: [
    'Letting the elbows flare wide apart',
    'Arching the lower back instead of bracing',
    'Moving the upper arms so the shoulders do the work',
  ],
  hands: {
    top: { L: [0.155, 1.837, 0.445], R: [-0.155, 1.837, 0.445] },
    bottom: { L: [0.118, 1.551, 0.078], R: [-0.118, 1.551, 0.078] },
  },
  camera: 'side',
}
export default spec
