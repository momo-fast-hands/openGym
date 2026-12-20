// Machine shoulder press (0603, lever shoulder press). Plan (Machine Shoulder Press): 3 x 6-10 @ 2 RIR.
import type { FormSpec, Pose } from '../types.ts'

// Seated upright, back and head on the pad, feet flat on the floor.
const body: Pose = { root: { y: 0.57, z: -0.07, pitch: 0 }, hipL: [82.6, 0, 6], kneeL: [67.9, 0, 0], ankleL: [-14.7, 0, 0], hipR: [82.6, 0, 6], kneeR: [67.9, 0, 0], ankleR: [-14.7, 0, 0] }

const spec: FormSpec = {
  id: '0603',
  equipment: 'shoulder-press',
  poses: {
    // Lockout: hands over the shoulders and slightly in, about half a metre apart, elbows soft (12 degrees), overhand grip.
    top: { ...body, shoulderL: [155.6, -55.5, 19.4], elbowL: [12, 0, 0], wristL: [0, 147.7, 0], shoulderR: [155.6, -55.5, 19.4], elbowR: [12, 0, 0], wristR: [0, 147.7, 0] },
    // Halfway: hands at forehead height, still on the straight line between the two ends (without it they bow forward 7 cm).
    mid: { shoulderL: [107.1, -7.5, 38], elbowL: [97.1, 0, 0], wristL: [0, 127.5, 0], shoulderR: [107.1, -7.5, 38], elbowR: [97.1, 0, 0], wristR: [0, 127.5, 0] },
    // Bottom: handles at chin height, forearms vertical, elbows below the hands and about 40 degrees in front of the body line (not flared straight out).
    bottom: { ...body, shoulderL: [64, 27, 44.4], elbowL: [133, 0, 0], wristL: [0, 140.3, 0], shoulderR: [64, 27, 44.4], elbowR: [133, 0, 0], wristR: [0, 140.3, 0] },
  },
  tempo: { lower: 3, bottom: 0.5, lift: 1.5, top: 0.5 },
  breath: { lower: 'inhale', bottom: 'brace', lift: 'exhale', top: 'hold' },
  cues: { lower: 'Lower the handles slowly to about chin height', bottom: 'Elbows a little in front of you, back flat on the pad; brace', lift: 'Press up and slightly in, breathing out', top: 'Stop just short of locking your elbows; ribs stay down' },
  primary: ['front-delts'], secondary: ['side-delts', 'triceps', 'trapezius'],
  mistakes: [
    'Arching the lower back off the pad to push the weight up',
    'Flaring the elbows straight out to the sides',
    'Cutting the range short instead of lowering to chin height',
  ],
  hands: {
    top: { L: [0.25, 1.591, -0.02], R: [-0.25, 1.591, -0.02] },
    bottom: { L: [0.353, 1.119, 0.066], R: [-0.353, 1.119, 0.066] },
  },
  camera: 'side',
}
export default spec
