// The realistic body: MakeHuman's CC0 mesh, baked onto the coach's skeleton by scripts/form-coach-body.py.
// Loaded once per session; the mannequin falls back to its built-in figure when it is missing.
import * as THREE from 'three'
// @ts-expect-error Vite's ?url import (the project keeps vite/client types out of tsconfig): a string URL
import bodyUrl from './body.bin?url'

/** body.bin (layout in the bake script) as a geometry: position, skinIndex, skinWeight, color. */
export function parseBody(buf: ArrayBuffer): THREE.BufferGeometry {
  const [n, ni] = new Uint32Array(buf, 0, 2) as unknown as [number, number]
  let at = 8
  const take = <T>(make: (o: number) => T, bytes: number) => { const v = make(at); at += bytes; return v }
  const pos = take(o => new Float32Array(buf, o, n * 3), n * 12)
  const joint = take(o => new Uint8Array(buf, o, n * 4), n * 4)
  const weight = take(o => new Uint8Array(buf, o, n * 4), n * 4)
  const rgb = take(o => new Uint8Array(buf, o, n * 3), n * 3)
  at += (4 - ((n * 3) % 4)) % 4
  const index = new Uint16Array(buf, at, ni)
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(joint, 4))
  g.setAttribute('skinWeight', new THREE.BufferAttribute(weight, 4, true))
  const col = new Float32Array(n * 3), c = new THREE.Color()
  for (let i = 0; i < n; i++) c.setRGB(rgb[i * 3]! / 255, rgb[i * 3 + 1]! / 255, rgb[i * 3 + 2]! / 255, THREE.SRGBColorSpace).toArray(col, i * 3)
  g.setAttribute('color', new THREE.BufferAttribute(col, 3))
  g.setIndex(new THREE.BufferAttribute(index, 1))
  g.computeVertexNormals()
  return g
}

let cached: THREE.BufferGeometry | null | undefined
let loading: Promise<THREE.BufferGeometry | null> | undefined
/** The body if it has loaded (null: it failed, use the built-in figure), undefined while it is still loading. */
export const bodyNow = (): THREE.BufferGeometry | null | undefined => cached
export function loadBody(): Promise<THREE.BufferGeometry | null> {
  return loading ??= fetch(bodyUrl)
    .then(r => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer() })
    .then(parseBody)
    .catch(() => null)
    .then(g => (cached = g))
}
