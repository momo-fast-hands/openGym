// Seated dumbbell overhead triceps extension (2188). Plan (Overhead Triceps Extension): 2 x 10-15 @ 1-2 RIR.
import type { FormSpec, Pose } from '../types.ts'

// Seated on the end of the bench, torso upright, feet flat and wide.
const body: Pose = { root: { y: 0.57, z: 0.05, pitch: 0 }, hipL: [82.2, 0, 16], kneeL: [67.6, 0, 0], ankleL: [-11.7, 0, 0], hipR: [82.2, 0, 16], kneeR: [67.6, 0, 0], ankleR: [-11.7, 0, 0] }

const spec: FormSpec = {
  id: '2188',
  equipment: 'flat-bench',
  poses: {
    // Lockout: arms overhead, hands together on one dumbbell, upper arms by the ears, elbows soft (about 8 degrees).
    top: { ...body, shoulderL: [173.7, -3.4, -14.4], elbowL: [8.4, 0, 0], shoulderR: [173.7, -3.4, -14.4], elbowR: [8.4, 0, 0] },
    // Stretch: upper arms still near vertical with elbows pointing forward, elbow bend about 128 degrees, dumbbell behind the head.
    bottom: { ...body, shoulderL: [167.1, -34.1, -4.6], elbowL: [128.2, 0, 0], shoulderR: [167.1, -34.1, -4.6], elbowR: [128.2, 0, 0] },
  },
  tempo: { lower: 3, bottom: 0.5, lift: 1.5, top: 0.5 },
  breath: { lower: 'inhale', bottom: 'hold', lift: 'exhale', top: 'hold' },
  cues: { lower: 'Lower the dumbbell behind your head slowly, elbows pointing forward', bottom: 'Feel the stretch along the backs of your arms', lift: 'Straighten your arms; upper arms stay close to your head', top: 'Ribs down, don\'t arch your lower back' },
  primary: ['triceps'], secondary: [],
  mistakes: [
    'Elbows flaring out to the sides',
    'Arching the lower back to push the weight up',
    'Stopping short of the stretch behind the head',
  ],
  hands: {
    top: { L: [0.049, 1.58, 0.08], R: [-0.049, 1.58, 0.08] },
    bottom: { L: [0.066, 1.212, -0.078], R: [-0.066, 1.212, -0.078] },
  },
  camera: 'side',
}
export default spec
