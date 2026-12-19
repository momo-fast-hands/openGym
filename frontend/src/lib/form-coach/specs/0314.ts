// Incline dumbbell press (0314). Plan: 3 x 6-10 @ 2-3 RIR.
import type { FormSpec, Pose } from '../types.ts'

// Back flat on the 35 degree bench, hips on the seat, feet flat and a little wider than the hips.
const body: Pose = { root: { y: 0.58, z: 0.05, pitch: -55 }, hipL: [22.7, 0, 14.6], kneeL: [58.9, 0, 0], ankleL: [-15.9, 0, 0], hipR: [22.7, 0, 14.6], kneeR: [58.9, 0, 0], ankleR: [-15.9, 0, 0] }

const spec: FormSpec = {
  id: '0314',
  equipment: 'incline-bench',
  poses: {
    // Lockout: arms vertical over the shoulders, dumbbells slightly in, elbows soft (about 6 degrees).
    top: { ...body, shoulderL: [65, -90.5, 60], elbowL: [5.8, 0, 0], wristL: [0, 0.2, 0], shoulderR: [65, -90.5, 60], elbowR: [5.8, 0, 0], wristR: [0, 0.2, 0] },
    // Stretch: forearms vertical, elbows about 55 degrees out from the sides and level with the torso, elbow bend about 110 degrees.
    bottom: { ...body, shoulderL: [25.2, 16.6, 58.7], elbowL: [109.2, 0, 0], wristL: [0, -29.8, 0], shoulderR: [25.2, 16.6, 58.7], elbowR: [109.2, 0, 0], wristR: [0, -29.8, 0] },
  },
  tempo: { lower: 3, bottom: 0.5, lift: 1.5, top: 0.5 },
  breath: { lower: 'inhale', bottom: 'hold', lift: 'exhale', top: 'hold' },
  cues: { lower: 'Lower slowly to the sides of your upper chest', bottom: 'Forearms vertical, feel the stretch across your chest', lift: 'Press up and slightly in, over your shoulders', top: 'Shoulder blades stay pinned to the bench' },
  primary: ['chest'], secondary: ['front-delts', 'triceps'],
  mistakes: [
    'Flaring the elbows out to 90 degrees stresses the front of the shoulder',
    'Bouncing out of the bottom or stopping short of the stretch',
    'Letting the shoulder blades lift off the bench at the top',
  ],
  hands: {
    top: { L: [0.16, 1.408, -0.335], R: [-0.16, 1.408, -0.335] },
    bottom: { L: [0.436, 1.011, -0.194], R: [-0.436, 1.011, -0.194] },
  },
  camera: 'side',
}
export default spec
