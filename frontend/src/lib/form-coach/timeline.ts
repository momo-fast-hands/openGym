import type { Breath, FormSpec, Joint, Phase, Pose } from './types.ts'

const ORDER: Phase[] = ['lower', 'bottom', 'lift', 'top']
const smooth = (x: number) => x * x * (3 - 2 * x)
const mix = (a: number, b: number, w: number) => a + (b - a) * w

export function repLength(spec: FormSpec): number {
  const t = spec.tempo
  return t.lower + t.bottom + t.lift + t.top
}

export function phaseAt(spec: FormSpec, t: number): { phase: Phase; p: number; breath: Breath; cue?: string; effort: number } {
  const len = repLength(spec)
  let r = len > 0 ? ((t % len) + len) % len : 0
  let phase: Phase = 'top'
  let p = 0
  for (const ph of ORDER) {
    const d = spec.tempo[ph]
    if (r < d || ph === 'top') { phase = ph; p = d > 0 ? Math.min(r / d, 1) : 0; break }
    r -= d
  }
  return { phase, p, breath: spec.breath[phase], cue: spec.cues[phase], effort: phase === 'lift' ? Math.sin(Math.PI * p) : 0 }
}

export function poseAt(spec: FormSpec, t: number): Pose {
  const { phase, p } = phaseAt(spec, t)
  const w = phase === 'lower' ? smooth(p) : phase === 'bottom' ? 1 : phase === 'lift' ? 1 - smooth(p) : 0
  const { top, bottom } = spec.poses
  if (!spec.poses.mid) return blend(top, bottom, w)
  // A joint the mid pose leaves out sits halfway, so it moves straight through instead of snapping.
  const mid = { ...blend(top, bottom, 0.5), ...spec.poses.mid }
  return w <= 0.5 ? blend(top, mid, 2 * w) : blend(mid, bottom, 2 * w - 1)
}

function blend(top: Pose, bottom: Pose, w: number): Pose {
  const out: Pose = {}
  for (const j of new Set([...Object.keys(top), ...Object.keys(bottom)]) as Set<Joint | 'root'>) {
    if (j === 'root') {
      const a = top.root, b = bottom.root
      out.root = a && b ? { y: mix(a.y, b.y, w), z: mix(a.z, b.z, w), pitch: mix(a.pitch, b.pitch, w) } : (a ?? b)
      continue
    }
    const a = top[j], b = bottom[j]
    out[j] = a && b ? [mix(a[0], b[0], w), mix(a[1], b[1], w), mix(a[2], b[2], w)] : (a ?? b)
  }
  return out
}
