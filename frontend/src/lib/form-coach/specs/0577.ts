// Machine chest press (0577). Plan: 3 x 8-12 @ 2 RIR.
import type { FormSpec, Pose } from '../types.ts'

// Seated upright, back and head on the pad, feet flat on the floor.
const body: Pose = { root: { y: 0.57, z: -0.07, pitch: 0 }, hipL: [80.1, 0, 5.4], kneeL: [57.9, 0, 0], ankleL: [-19.1, 0, 0], hipR: [80.1, 0, 5.4], kneeR: [57.9, 0, 0], ankleR: [-19.1, 0, 0] }

const spec: FormSpec = {
  id: '0577',
  equipment: 'chest-press',
  poses: {
    // Lockout: arms out in front at lower-chest height, elbows soft (about 8 degrees), neutral grip on upright handles.
    top: { ...body, shoulderL: [53.5, -52.4, 24.1], elbowL: [8.3, 0, 0], wristL: [0, 57.9, 0], shoulderR: [53.5, -52.4, 24.1], elbowR: [8.3, 0, 0], wristR: [0, 57.9, 0] },
    // Stretch: handles just in front of the chest, elbows about 50 degrees out from the sides and slightly behind the torso, elbow bend about 110 degrees.
    bottom: { ...body, shoulderL: [-0.7, 12.4, 50.6], elbowL: [109.5, 0, 0], wristL: [0, 52.2, 0], shoulderR: [-0.7, 12.4, 50.6], elbowR: [109.5, 0, 0], wristR: [0, 52.2, 0] },
  },
  tempo: { lower: 3, bottom: 0.5, lift: 1.5, top: 0.5 },
  breath: { lower: 'inhale', bottom: 'hold', lift: 'exhale', top: 'hold' },
  cues: { lower: 'Let the handles come back slowly, elbows about 45 degrees from your sides', bottom: 'Handles beside your chest, feel the stretch', lift: 'Push forward with your back and head on the pad', top: 'Arms straight, but don\'t slam into lockout' },
  primary: ['chest'], secondary: ['front-delts', 'triceps'],
  mistakes: [
    'Seat at the wrong height: set it so the handles line up with your mid to lower chest',
    'Rounding the shoulders forward off the pad at the end of each rep',
    'Letting the weight stack crash down instead of a slow return',
  ],
  hands: {
    top: { L: [0.299, 0.901, 0.46], R: [-0.299, 0.901, 0.46] },
    bottom: { L: [0.404, 0.902, 0.132], R: [-0.404, 0.902, 0.132] },
  },
  camera: 'side',
}
export default spec
