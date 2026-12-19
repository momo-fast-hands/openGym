export type Joint = 'pelvis'|'spine'|'chest'|'neck'|'head'|'shoulderL'|'shoulderR'|'elbowL'|'elbowR'|'wristL'|'wristR'|'hipL'|'hipR'|'kneeL'|'kneeR'|'ankleL'|'ankleR'
export type Pose = Partial<Record<Joint, [number, number, number]>> & { root?: { y: number; z: number; pitch: number } } // degrees, metres
export type Phase = 'lower' | 'bottom' | 'lift' | 'top'
export type Breath = 'inhale' | 'exhale' | 'hold' | 'brace'
export type EquipmentKind = 'incline-bench'|'incline-bench-prone'|'incline-bench-steep'|'flat-bench'|'chest-press'|'cable-stack-dual'|'cable-stack-high'|'cable-stack-low'|'cable-stack-side'|'cable-stack-rope'|'lat-pulldown'|'seated-row'|'reverse-fly-machine'|'hack-squat'|'leg-press-45'|'barbell'|'leg-extension'|'lying-leg-curl'|'standing-calf'|'shoulder-press'|'dumbbells'|'ez-bar'
export interface FormSpec {
  id: string // catalogue id
  equipment: EquipmentKind
  // top = start/lockout, bottom = stretch. mid (optional) = halfway through the movement: the joint
  // angles are blended linearly, so a big shoulder swing can need it to keep the hands on their real path.
  poses: { top: Pose; mid?: Pose; bottom: Pose }
  tempo: { lower: number; bottom: number; lift: number; top: number } // seconds
  breath: Record<Phase, Breath>
  cues: Partial<Record<Phase, string>> // English; wrapped in t() at render
  primary: string[]; secondary: string[] // MUSCLES ids
  mistakes: [string, string, string]
  // Wrist targets (world metres, same frame as EQUIPMENT_ANCHORS) in the top and bottom poses; tests check them.
  hands?: Partial<Record<'top' | 'bottom', { L?: [number, number, number]; R?: [number, number, number] }>>
  camera?: 'front' | 'side' | 'top' | 'angle' // angle: a raised three-quarter view, default-only (no chip)
  clipOffset?: number // 0-1: how far into a rep the exercise's clip starts, when not at the top (FormCoachViewer.tsx)
}
