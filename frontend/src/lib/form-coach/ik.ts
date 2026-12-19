// Degrees: root = swing of the upper bone from the root->target line; mid = middle-joint bend (0 straight, 180 folded).
export function twoBoneIK(upper: number, lower: number, dist: number): { root: number; mid: number } {
  // 1e-9 floor only avoids 0/0 when upper==lower and dist==0 (fully folded)
  const d = Math.min(Math.max(dist, Math.abs(upper - lower), 1e-9), upper + lower)
  const acos = (x: number) => Math.acos(Math.min(1, Math.max(-1, x)))
  const root = acos((upper * upper + d * d - lower * lower) / (2 * upper * d))
  const interior = acos((upper * upper + lower * lower - d * d) / (2 * upper * lower))
  return { root: (root * 180) / Math.PI, mid: 180 - (interior * 180) / Math.PI }
}
