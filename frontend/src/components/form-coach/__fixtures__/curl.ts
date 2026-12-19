// Test and render-check fixture, never registered: a standing dumbbell curl.
import type { FormSpec } from '../../../lib/form-coach/types.ts'

const spec: FormSpec = {
  id: 'fixture-curl',
  equipment: 'dumbbells',
  poses: {
    top: { shoulderL: [15, 0, 5], shoulderR: [15, 0, 5], elbowL: [135, 0, 0], elbowR: [135, 0, 0] },
    bottom: { shoulderL: [0, 0, 5], shoulderR: [0, 0, 5], elbowL: [8, 0, 0], elbowR: [8, 0, 0] },
  },
  tempo: { lower: 2, bottom: 0.5, lift: 1.5, top: 0.5 },
  breath: { lower: 'inhale', bottom: 'hold', lift: 'exhale', top: 'hold' },
  cues: { lower: 'Lower slowly, elbows pinned', lift: 'Curl up without swinging', top: 'Squeeze the biceps' },
  primary: ['biceps'], secondary: ['forearm', 'front-delts'],
  mistakes: ['Swinging the torso', 'Elbows drifting forward', 'Cutting the bottom short'],
  camera: 'side',
}
export default spec
