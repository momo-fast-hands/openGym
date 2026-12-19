// EZ-bar curl, standing (0447). Plan (EZ-Bar Curl): 3 x 8-12 @ 2 RIR.
import type { FormSpec, Pose } from '../types.ts'

// Standing tall, hands on the outer angled grips about shoulder width apart. The upper arms hang at the sides
// (a few degrees forward so the bar clears the thighs) and never move. The wrists are turned in about 35 degrees
// from palms-up, as the angled grip sets them, and stay straight.
const arms: Pose = { shoulderL: [6.4, 1.1, 1.9], wristL: [0, 55, 0], shoulderR: [6.4, 1.1, 1.9], wristR: [0, 55, 0] }

const spec: FormSpec = {
  id: '0447',
  equipment: 'ez-bar',
  poses: {
    // Contraction: elbow bent about 125 degrees, bar in front of the upper chest, elbows still at the sides.
    top: { ...arms, elbowL: [125, 0, 0], elbowR: [125, 0, 0] },
    // Stretch: arms straight (elbow 5 degrees), bar in front of the thighs.
    bottom: { ...arms, elbowL: [5, 0, 0], elbowR: [5, 0, 0] },
  },
  tempo: { lower: 3, bottom: 0.5, lift: 1.5, top: 0.5 },
  breath: { lower: 'inhale', bottom: 'hold', lift: 'exhale', top: 'hold' },
  cues: { lower: 'Lower the bar slowly all the way to straight arms', bottom: 'Arms straight, elbows at your sides, wrists in line with your forearms', lift: 'Curl the bar up without swinging your hips', top: 'Squeeze your biceps, elbows still by your sides' },
  primary: ['biceps'], secondary: ['forearm'],
  mistakes: [
    'Swinging the hips to heave the bar up',
    'Elbows drifting forward as the bar rises',
    'Stopping short of straight arms at the bottom',
  ],
  hands: {
    top: { L: [0.199, 1.294, 0.228], R: [-0.199, 1.294, 0.228] },
    bottom: { L: [0.209, 0.867, 0.084], R: [-0.209, 0.867, 0.084] },
  },
  camera: 'angle', // the near plate hides the arms in Side
}
export default spec
