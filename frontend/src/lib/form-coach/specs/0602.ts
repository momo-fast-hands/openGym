// Reverse fly machine (rear-delt fly) (0602). Plan (Rear-Delt Fly: 3 x 12-20 @ 1-2 RIR (Tue), 2 x 12-20 (Fri)).
import type { FormSpec, Pose } from '../types.ts'

// Seated, chest against the pad, feet flat.
const body: Pose = { root: { y: 0.55, z: 0.09, pitch: 3 }, hipL: [86.2, -3.6, 6.3], kneeL: [104.5, 0, 0], ankleL: [21, 0, 0], hipR: [86.2, -3.6, 6.3], kneeR: [104.5, 0, 0], ankleR: [21, 0, 0] }

const spec: FormSpec = {
  id: '0602',
  equipment: 'reverse-fly-machine',
  poses: {
    // Contraction: arms out to the sides at shoulder height, hands in line with the body, elbows soft (15 degrees), grips upright.
    top: { ...body, shoulderL: [-4.8, 10.5, 86.8], elbowL: [15, 0, 0], wristL: [0, 90, 0], shoulderR: [-4.8, 10.5, 86.8], elbowR: [15, 0, 0], wristR: [0, 90, 0] },
    // Halfway: arms 45 degrees out, same height and elbow bend (keeps the hands on a flat arc).
    mid: { ...body, shoulderL: [-2.1, -37.4, 90.8], elbowL: [15, 0, 0], wristL: [0, 90, 0], shoulderR: [-2.1, -37.4, 90.8], elbowR: [15, 0, 0], wristR: [0, 90, 0] },
    // Stretch: arms in front at shoulder height, hands about shoulder width apart, elbows soft (15 degrees).
    bottom: { ...body, shoulderL: [-51.5, -88, 142], elbowL: [15, 0, 0], wristL: [0, 90, 0], shoulderR: [-51.5, -88, 142], elbowR: [15, 0, 0], wristR: [0, 90, 0] },
  },
  tempo: { lower: 3, bottom: 0.5, lift: 1.5, top: 1 },
  breath: { lower: 'inhale', bottom: 'hold', lift: 'exhale', top: 'hold' },
  cues: { lower: 'Bring the handles forward slowly, elbows soft and fixed', bottom: 'Arms in front at shoulder height, shoulders down', lift: 'Sweep your arms out wide in a big arc', top: 'Squeeze the backs of your shoulders, hands in line with your body' },
  primary: ['rear-delts'], secondary: ['upper-back'],
  mistakes: [
    'Bending and straightening the elbows to move the weight',
    'Shrugging the shoulders up toward the ears',
    'Swinging the arms far behind the body',
  ],
  hands: {
    top: { L: [0.743, 0.994, 0.077], R: [-0.743, 0.994, 0.077] },
    bottom: { L: [0.135, 0.994, 0.666], R: [-0.135, 0.994, 0.666] }
  },
  camera: 'top',
}
export default spec
