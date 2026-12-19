// Cable middle fly (0188). Plan: 2 x 10-15 @ 1-2 RIR.
import type { FormSpec, Pose } from '../types.ts'

// A step in front of the pulleys, soft knees, chest up with a slight forward lean (10 degrees at the hips).
const body: Pose = { root: { y: 0.935, z: 0.3, pitch: 0 }, pelvis: [10, 0, 0], kneeL: [20.3, 0, 0], kneeR: [20.3, 0, 0], hipL: [20.5, 0, 2.8], ankleL: [13, 0, 0], hipR: [20.5, 0, 2.8], ankleR: [13, 0, 0] }

const spec: FormSpec = {
  id: '0188',
  equipment: 'cable-stack-dual',
  poses: {
    // Squeeze: hands meet in front of the lower chest, elbows bent about 20 degrees.
    top: { ...body, shoulderL: [68.3, -99.6, 20.6], elbowL: [20.1, 0, 0], wristL: [0, -86.1, 0], shoulderR: [68.3, -99.6, 20.6], elbowR: [20.1, 0, 0], wristR: [0, -86.1, 0] },
    // Stretch: arms open wide at chest height, hands just behind the shoulders, same 20 degree elbow bend.
    bottom: { ...body, shoulderL: [18.6, 16.8, 79.6], elbowL: [20.1, 0, 0], wristL: [0, -102.3, 0], shoulderR: [18.6, 16.8, 79.6], elbowR: [20.1, 0, 0], wristR: [0, -102.3, 0] },
  },
  tempo: { lower: 3, bottom: 0.5, lift: 1.5, top: 1 },
  breath: { lower: 'inhale', bottom: 'hold', lift: 'exhale', top: 'hold' },
  cues: { lower: 'Open your arms in a wide arc, elbows soft and fixed', bottom: 'Stop with your hands in line with your chest and feel the stretch', lift: 'Hug a big tree: sweep your hands together', top: 'Squeeze your chest for a second' },
  primary: ['chest'], secondary: ['front-delts'],
  mistakes: [
    'Bending and straightening the elbows turns the fly into a press',
    'Opening the arms far behind the body strains the front of the shoulder',
    'Shrugging the shoulders up toward the ears',
  ],
  hands: {
    top: { L: [0.07, 1.278, 0.906], R: [-0.07, 1.278, 0.906] },
    bottom: { L: [0.728, 1.29, 0.328], R: [-0.728, 1.29, 0.328] },
  },
  camera: 'front',
}
export default spec
