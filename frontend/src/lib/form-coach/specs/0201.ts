// Cable pushdown, straight bar (0201). Plan (Triceps Pressdown): 3 x 10-15 @ 1-2 RIR.
// The same movement as Monday's v-bar pushdown (0241); here the bar is straight and the overhand grip is about
// shoulder width, so the hands sit wider and the palms face the floor.
import type { FormSpec, Pose } from '../types.ts'

// Standing tall facing the high pulley, slight forward lean (8 degrees at the hips), soft knees.
const body: Pose = { root: { y: 0.94, z: -0.05, pitch: 0 }, pelvis: [8, 0, 0], kneeL: [16.4, 0, 0], kneeR: [16.4, 0, 0], hipL: [16.5, 0, 3.5], ankleL: [10.9, 0, 0], hipR: [16.5, 0, 3.5], ankleR: [10.9, 0, 0] }
// Upper arms the same in both poses: elbows at the sides, just in front of the ribs.
const upper: Pose = { shoulderL: [12.6, -2.1, -1.6], shoulderR: [12.6, -2.1, -1.6] }

const spec: FormSpec = {
  id: '0201',
  equipment: 'cable-stack-high',
  poses: {
    // Lockout: arms straight down (elbow 4 degrees), bar in front of the thighs, palms down.
    top: { ...body, ...upper, elbowL: [4, 0, 0], wristL: [0, -88, 0], elbowR: [4, 0, 0], wristR: [0, -88, 0] },
    // Stretch: elbows bent to 100 degrees, forearms just above parallel to the floor.
    bottom: { ...body, ...upper, elbowL: [100, 0, 0], wristL: [0, -92, 0], elbowR: [100, 0, 0], wristR: [0, -92, 0] },
  },
  tempo: { lower: 3, bottom: 0.5, lift: 1.5, top: 1 },
  breath: { lower: 'inhale', bottom: 'hold', lift: 'exhale', top: 'hold' },
  cues: { lower: 'Control the bar up; elbows stay pinned at your sides', bottom: 'Forearms just above parallel, upper arms still', lift: 'Drive the bar down to full lockout, breathing out', top: 'Arms straight; hold the squeeze for a second' },
  primary: ['triceps'], secondary: ['forearm'],
  mistakes: [
    'Elbows flaring out or drifting forward',
    'Hunching over the bar so your body weight does the work',
    'Stopping before the arms are fully straight',
  ],
  hands: {
    top: { L: [0.174, 0.849, 0.078], R: [-0.174, 0.849, 0.078] },
    bottom: { L: [0.174, 1.172, 0.291], R: [-0.174, 1.172, 0.291] },
  },
  camera: 'side',
}
export default spec
