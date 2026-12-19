// Cable triceps pushdown (v-bar) (0241). Plan (Cable Triceps Extension): 3 x 10-15 @ 2 RIR.
import type { FormSpec, Pose } from '../types.ts'

// Standing tall facing the high pulley, slight forward lean (8 degrees at the hips), soft knees.
const body: Pose = { root: { y: 0.94, z: -0.05, pitch: 0 }, pelvis: [8, 0, 0], kneeL: [16.4, 0, 0], kneeR: [16.4, 0, 0], hipL: [16.5, 0, 3.5], ankleL: [10.9, 0, 0], hipR: [16.5, 0, 3.5], ankleR: [10.9, 0, 0] }

const spec: FormSpec = {
  id: '0241',
  equipment: 'cable-stack-high',
  poses: {
    // Squeeze: arms straight down (elbow about 4 degrees), hands in front of the thighs. Upper arms are the same in both poses.
    top: { ...body, shoulderL: [15, -15, -8], elbowL: [4, 0, 0], wristL: [0, -75.4, 0], shoulderR: [15, -15, -8], elbowR: [4, 0, 0], wristR: [0, -75.4, 0] },
    // Stretch: elbows bent to 100 degrees, forearms just above parallel to the floor, elbows still at the sides.
    bottom: { ...body, shoulderL: [15, -15, -8], elbowL: [100, 0, 0], wristL: [0, -100.5, 0], shoulderR: [15, -15, -8], elbowR: [100, 0, 0], wristR: [0, -100.5, 0] },
  },
  tempo: { lower: 3, bottom: 0.5, lift: 1.5, top: 1 },
  breath: { lower: 'inhale', bottom: 'hold', lift: 'exhale', top: 'hold' },
  cues: { lower: 'Let the bar rise slowly, upper arms stay still', bottom: 'Stop with your forearms just above parallel', lift: 'Push down until your arms are straight; only the forearms move', top: 'Squeeze the backs of your arms' },
  primary: ['triceps'], secondary: ['forearm'],
  mistakes: [
    'Elbows drifting forward and back so the shoulders take over',
    'Leaning over the bar and pushing with body weight',
    'Letting the bar fly up fast instead of controlling it',
  ],
  hands: {
    top: { L: [0.11, 0.855, 0.08], R: [-0.11, 0.855, 0.08] },
    bottom: { L: [0.089, 1.184, 0.283], R: [-0.089, 1.184, 0.283] },
  },
  camera: 'side',
}
export default spec
