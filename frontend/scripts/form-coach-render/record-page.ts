// Dev-only recorder for the Blender renders: steps window.__formCoach through one rep and exports glb + meta.
import * as THREE from 'three'
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'
type FC = { scene: THREE.Scene; pose: (t: number, e: number) => void; len: number; spec: any; root: THREE.Object3D; kit: THREE.Object3D; levers: THREE.Object3D; cables: THREE.LineSegments; phaseAt: (s: any, t: number) => any }
;(window as any).__record = async (fps = 30) => {
  const fc = (window as any).__formCoach as FC
  const { pose, len, spec, root, kit, levers, cables, phaseAt } = fc
  const rig = new THREE.Group(); rig.name = 'rig'
  for (const g of [root, kit, levers]) rig.add(g)
  const objs: THREE.Object3D[] = []
  rig.traverse(o => { if (o !== rig) { objs.push(o); if (!o.name) o.name = 'o' + o.id } })
  const names = new Map<string, number>(); objs.forEach(o => { const k = o.name; const c = names.get(k) ?? 0; names.set(k, c + 1); if (c) o.name = `${k}_${c}` })
  const n = Math.round(len * fps)
  const rec = objs.map(() => ({ p: [] as number[], q: [] as number[], s: [] as number[] }))
  const meta: any = { fps, frames: n, len, id: spec.id, primary: spec.primary, secondary: spec.secondary, effort: [], cables: [], breath: [], cue: [], palms: [] }
  const pL = new THREE.Vector3(), pR = new THREE.Vector3()
  for (let i = 0; i <= n; i++) {
    const t = (i / fps) % len, ph = phaseAt(spec, t)
    pose(t, ph.effort)
    rig.updateMatrixWorld(true)
    objs.forEach((o, k) => { rec[k]!.p.push(...o.position.toArray()); rec[k]!.q.push(...o.quaternion.toArray()); rec[k]!.s.push(...o.scale.toArray()) })
    meta.effort.push(ph.effort); meta.breath.push(ph.breath); meta.cue.push(ph.cue ?? '')
    meta.cables.push(Array.from((cables.geometry.getAttribute('position')?.array ?? []) as ArrayLike<number>))
    const j = (root as any).getObjectByName
    root.getObjectByName('wristL')!.localToWorld(pL.set(0, -0.08, 0)); root.getObjectByName('wristR')!.localToWorld(pR.set(0, -0.08, 0))
    meta.palms.push([...pL.toArray(), ...pR.toArray()])
  }
  const times = Array.from({ length: n + 1 }, (_, i) => i / fps)
  const tracks: THREE.KeyframeTrack[] = []
  const moving = (a: number[], w: number) => a.some((v, i) => Math.abs(v - a[i % w]!) > 1e-6)
  objs.forEach((o, k) => {
    const r = rec[k]!
    if (moving(r.p, 3)) tracks.push(new THREE.VectorKeyframeTrack(`${o.name}.position`, times, r.p))
    if (moving(r.q, 4)) tracks.push(new THREE.QuaternionKeyframeTrack(`${o.name}.quaternion`, times, r.q))
    if (moving(r.s, 3)) tracks.push(new THREE.VectorKeyframeTrack(`${o.name}.scale`, times, r.s))
  })
  pose(0, phaseAt(spec, 0).effort); rig.updateMatrixWorld(true)
  const glb = await new GLTFExporter().parseAsync(rig, { binary: true, animations: [new THREE.AnimationClip('rep', len, tracks)] }) as ArrayBuffer
  let bin = ''; const u = new Uint8Array(glb); for (let i = 0; i < u.length; i += 0x8000) bin += String.fromCharCode(...u.subarray(i, i + 0x8000))
  return { glb: btoa(bin), meta }
}
