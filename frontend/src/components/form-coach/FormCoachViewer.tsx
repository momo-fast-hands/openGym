// The form coach (components/form-coach/): full screen over the sheets. The exercise's own clip, with
// the breath as a ring and the cue of the moment as a caption timed to it (one loop of the clip is one
// rep), the muscles on the body map, and a 360° switch to a mannequin you can turn with a finger.
// Loaded on first open (FormCoachButton.tsx), three.js with it.
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import type { Breath, EquipmentKind, FormSpec, Phase } from '../../lib/form-coach/types.ts'
import { phaseAt, poseAt, repLength } from '../../lib/form-coach/timeline.ts'
import { MUSCLE_NAME } from '../../lib/muscles.ts'
import { figureOf, isVideoSrc } from '../../lib/exercises.ts'
import { useStore } from '../../store/useStore.js'
import { useAnimSources } from '../Animations.jsx'
import { autoplayMuted, useClipInMemory } from '../Media.jsx'
import BodyMapJs from '../BodyMap.jsx'
import { t } from '../../lib/i18n.js'
import { reducedMotion } from '../../lib/seasonal.js'
import { trapTab, canTakeFocusBack } from '../../lib/focus-trap.js'
import Icon from '../Icon.jsx'
import { applyPose, buildMannequin, setGlow, SEGMENTS } from './mannequin.ts'
import { bodyNow, loadBody } from './body.ts'
import { renderOf } from './renders.ts'
import { buildEquipment, EQUIPMENT_ANCHORS, LEVER_PIVOT } from './equipment.ts'
import './form-coach.css'

type View = 'front' | 'side' | 'top' | 'angle' | 'rear'
const SPEEDS = [0.25, 0.5, 1]
// BodyMap.jsx is untyped JS whose inferred props all look required; these are the ones it needs here.
const BodyMap = BodyMapJs as unknown as (p: { className: string; body: string; hits: string[]; load: Record<string, number> }) => ReturnType<typeof BodyMapJs>
// Where each preset looks from, before scaling to fit: the mannequin faces +z, its left is +x.
// angle and rear: a default only, whose chip is "3/4". rear: raised three-quarter from behind, for the back's muscles.
const VIEW_DIR: Record<View, [number, number, number]> = { front: [0, 0.12, 1], side: [1, 0.12, 0], top: [0, 1, 0.02], angle: [1, 0.45, 0.8], rear: [0.6, 0.8, -1] }
// A lift that trains the back of the body opens on it, so its muscles show without turning the figure.
const BACK = new Set(['lats', 'upper-back', 'rear-delts', 'hamstring', 'gluteal'])
// An authored Side wins: a row or a curl reads best from the side (rear sees a pulldown as behind the neck).
export const startView = (spec: FormSpec): View => spec.camera === 'side' ? 'side' : spec.primary.some(id => BACK.has(id)) ? 'rear' : spec.camera ?? 'front'
// Some kits' Side view looks from a little off the side. A cable bar across the body is end-on from the exact side:
// turn 28 degrees toward the front. The leg press: from higher and nearer the feet, so the front of the thighs faces the lens.
const yaw28: [number, number, number] = [Math.cos(0.49), 0.12, Math.sin(0.49)]
const SIDE_DIR: Partial<Record<EquipmentKind, [number, number, number]>> = { 'cable-stack-high': yaw28, 'cable-stack-low': yaw28, 'leg-press-45': [1, 0.3, 0.15] }
// The 0241 pushdown uses a V-bar (equipment.ts); 0201 shares the kit with a straight bar.
const V_BAR = new Set(['0241'])
// The breathing ring's size: it fills on the way in and empties on the way out.
// Clip position (0-1 of one loop) to rep time and back. A clip's loop is taken to start where the rep
// does (the top); spec.clipOffset moves the cues for a clip that starts elsewhere.
const clipToRep = (spec: FormSpec, f: number) => (((f + (spec.clipOffset ?? 0)) % 1 + 1) % 1) * repLength(spec)
const repToClip = (spec: FormSpec, t: number) => ((t / repLength(spec) - (spec.clipOffset ?? 0)) % 1 + 1) % 1
// The 360° figure, rendered in Blender (scripts/form-coach-render/): one rep, seen from TURNS angles 45 degrees
// apart, tiled 4 across and 2 down in one video so a turn is instant and every angle shares the clock.
const TURNS = 8, TURN_PX = 36 // a drag of this many pixels turns the lifter one step
const TURN_OF: Record<View, number> = { front: 0, angle: 1, top: 1, side: 2, rear: 3 } // view to tile: 45 degrees a step from the front, toward the lifter's left
export const startTurn = (spec: FormSpec): number => TURN_OF[startView(spec)]
const ringScale = (b: Breath, phase: Phase, p: number) =>
  b === 'inhale' ? 0.6 + 0.4 * p : b === 'exhale' ? 1 - 0.4 * p : phase === 'lower' || phase === 'bottom' ? 1 : 0.6

type Ex = { id: string; gif?: string }
export default function FormCoachViewer({ spec, ex, title, onClose }: { spec: FormSpec; ex?: Ex; title: string; onClose: () => void }) {
  const len = repLength(spec)
  // The clip: the same file the exercise sheet plays (in the phone apps, the best downloaded pack first).
  const body = useStore((s: { S: unknown }) => figureOf(s.S as never))
  const anim = useAnimSources(ex, body) as { still: boolean; sources: string[] }
  const [srcAt, setSrcAt] = useState(0)
  const src = ex?.gif && !anim.still ? anim.sources[srcAt] : undefined
  const hasClip = Boolean(src && isVideoSrc(src))
  const clipSrc = useClipInMemory(hasClip ? src : null) as string | null
  const [mode, setMode] = useState<'clip' | '3d'>('3d') // the 360° figure leads; the clip is a tap away
  const clip = mode === 'clip' && hasClip
  const video = useRef<HTMLVideoElement>(null)
  // The next source, or the mannequin when none is left.
  const clipFailed = () => { if (srcAt < anim.sources.length - 1) setSrcAt(srcAt + 1); else setMode('3d') }
  const stage = useRef<HTMLDivElement>(null)
  const slider = useRef<HTMLInputElement>(null)
  const ring = useRef<HTMLSpanElement>(null)
  const closeBtn = useRef<HTMLButtonElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  const time = useRef(0)
  const [playing, setPlaying] = useState(() => !reducedMotion())
  const [speed, setSpeed] = useState(1)
  const [view, setView] = useState<View>(() => startView(spec))
  const [failed, setFailed] = useState(false)
  const renderSrc = renderOf(spec.id)
  const [rendered, setRendered] = useState(Boolean(renderSrc)) // until its video fails to load; then the live figure stands in
  const [turn, setTurn] = useState(() => startTurn(spec))
  const drag = useRef<{ x: number; turn: number } | null>(null)
  const played = clip || (mode === '3d' && rendered) // a video is the clock: the clip or the rendered figure
  const toRep = (f: number) => clip ? clipToRep(spec, f) : f * len
  const fromRep = (r: number) => clip ? repToClip(spec, r) : r / len
  const [info, setInfo] = useState(() => phaseAt(spec, 0))
  const live = useRef({ playing, speed, phase: info.phase, look: (_v: View) => {}, view })
  live.current.playing = playing
  live.current.speed = speed
  live.current.view = view

  // The breath, cue and ring for a moment of the rep; React re-renders only when the phase changes.
  const show = (ph: ReturnType<typeof phaseAt>) => {
    if (ring.current) ring.current.style.transform = `scale(${ringScale(ph.breath, ph.phase, ph.p)})`
    if (ph.phase !== live.current.phase) { live.current.phase = ph.phase; setInfo(ph) }
  }

  useEffect(() => {
    if (clip || rendered) return
    // The realistic body is fetched once; until it arrives the card stays empty, and if it can't load the built-in figure stands in.
    const now = bodyNow()
    if (now !== undefined) return start(now)
    let stop: (() => void) | undefined, dead = false
    void loadBody().then(g => { if (!dead) stop = start(g) })
    return () => { dead = true; stop?.() }

    function start(bodyGeo: THREE.BufferGeometry | null): (() => void) | undefined {
      const host = stage.current!
      let renderer: THREE.WebGLRenderer
      try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }) } catch { setFailed(true); return }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
      renderer.shadowMap.enabled = true
      renderer.shadowMap.type = THREE.PCFSoftShadowMap
      host.prepend(renderer.domElement)

      // A light studio, like the exercise clips: a warm key from the front, a cool fill from the other side,
      // a soft rim from behind, and a pale floor that fades into the background (fog). Light in both themes.
      const bg = '#f2f2f0'
      const scene = new THREE.Scene()
      scene.background = new THREE.Color(bg)
      const fog = scene.fog = new THREE.Fog(bg, 3, 8)
      scene.add(new THREE.HemisphereLight('#ffffff', '#9a9a9e', 1.1))
      const key = new THREE.DirectionalLight('#fff4e6', 2.2)
      key.position.set(1.6, 3.2, 2.4)
      key.castShadow = true
      key.shadow.mapSize.set(1024, 1024)
      key.shadow.bias = -0.0005
      key.shadow.normalBias = 0.02
      const fill = new THREE.DirectionalLight('#dce6ff', 0.7)
      fill.position.set(-2.5, 1.5, 1.5)
      const rim = new THREE.DirectionalLight('#ffffff', 0.8)
      rim.position.set(-1, 2.5, -3)
      scene.add(key, key.target, fill, rim)
      const floor = new THREE.Mesh(new THREE.CircleGeometry(12, 64), new THREE.MeshStandardMaterial({ color: '#e6e6e3', roughness: 1 }))
      floor.rotation.x = -Math.PI / 2
      floor.receiveShadow = true
      const grid = new THREE.GridHelper(24, 48, '#c4c4c0', '#c4c4c0')
      grid.position.y = 0.001
      ;(grid.material as THREE.Material).transparent = true
      ;(grid.material as THREE.Material).opacity = 0.35
      scene.add(floor, grid)
      const m = buildMannequin(bodyGeo)
      const kit = buildEquipment(spec.equipment, V_BAR.has(spec.id))
      kit.traverse(o => { if (o instanceof THREE.Mesh) o.castShadow = o.receiveShadow = true }) // the lifter shades the pads they sit on
      scene.add(m.root, kit)
      const held = (['held', 'heldL', 'heldR', 'heldFeet', 'heldShin'] as const).map(n => [n, kit.getObjectByName(n)] as const).filter(([, o]) => o)
      const pulleys = (EQUIPMENT_ANCHORS[spec.equipment].pulleys ?? []).map(p => new THREE.Vector3(...p))
      const cables = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: '#5a5a60' }))
      // One pulley: the cable goes to the bar between the hands, to the left hand if only it holds kit (single-arm
      // D-handle), or to a rope's knot a little above the hands with a strand on to each hand (heldL and heldR on one pulley).
      const has = (n: string) => held.some(([k]) => k === n)
      const leftOnly = has('heldL') && !has('heldR'), rope = pulleys.length === 1 && has('heldR') && !has('held')
      cables.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array((pulleys.length + (rope ? 2 : 0)) * 6), 3))
      scene.add(cables)
      // Lever arms (pressing machines): one unit box per grip, stretched from the pivot to the grip every frame.
      const pivot = LEVER_PIVOT[spec.equipment]
      const levers = new THREE.Group()
      levers.name = 'levers'
      if (pivot) {
        const geo = new THREE.BoxGeometry(0.045, 1, 0.045), mat = new THREE.MeshStandardMaterial({ color: '#7d828b', roughness: 0.45, metalness: 0.5 })
        for (const s of [1, -1]) {
          const arm = new THREE.Mesh(geo, mat)
          arm.castShadow = true
          arm.userData.pivot = new THREE.Vector3(s * pivot[0], pivot[1], pivot[2])
          arm.userData.grip = kit.getObjectByName(s > 0 ? 'heldL' : 'heldR') // the mannequin's left is +x
          levers.add(arm)
        }
      }
      scene.add(levers)
      const Y = new THREE.Vector3(0, 1, 0), along = new THREE.Vector3()

      const palmL = new THREE.Vector3(), palmR = new THREE.Vector3(), ankleL = new THREE.Vector3(), ankleR = new THREE.Vector3(), q = new THREE.Quaternion()
      const TURN = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2) // equipment.ts: dumbbell handle along z
      const pose = (at: number, effort: number) => {
        applyPose(m, poseAt(spec, at))
        setGlow(m, spec.primary, spec.secondary, effort)
        m.root.updateMatrixWorld(true)
        m.joints.wristL.localToWorld(palmL.set(0, -SEGMENTS.hand, 0))
        m.joints.wristR.localToWorld(palmR.set(0, -SEGMENTS.hand, 0))
        // Held kit follows the hands (the kit group sits at the origin, so world = its local frame).
        for (const [name, o] of held) {
          if (name === 'held') { o!.position.copy(palmL).add(palmR).multiplyScalar(0.5); continue }
          if (name === 'heldFeet' || name === 'heldShin') { // equipment.ts: leg kit follows the ankles' midpoint
            o!.position.copy(m.joints.ankleL.getWorldPosition(ankleL)).add(m.joints.ankleR.getWorldPosition(ankleR)).multiplyScalar(0.5)
            if (name === 'heldShin') m.joints.kneeL.getWorldQuaternion(o!.quaternion)
            continue
          }
          const side = name === 'heldL' ? 'L' : 'R'
          o!.position.copy(side === 'L' ? palmL : palmR)
          o!.quaternion.copy(m.joints[`wrist${side}`].getWorldQuaternion(q)).multiply(TURN)
        }
        const pos = cables.geometry.getAttribute('position') as THREE.BufferAttribute
        pulleys.forEach((p, i) => {
          const hand = pulleys.length > 1 ? (p.x > 0 ? palmL : palmR) : leftOnly ? palmL : palmL.clone().add(palmR).multiplyScalar(0.5)
          if (rope) hand.addScaledVector(p.clone().sub(hand).normalize(), 0.12) // the knot, a short way up the cable
          pos.setXYZ(2 * i, p.x, p.y, p.z)
          pos.setXYZ(2 * i + 1, hand.x, hand.y, hand.z)
          if (rope) [palmL, palmR].forEach((h, k) => { pos.setXYZ(2 + 2 * k, hand.x, hand.y, hand.z); pos.setXYZ(3 + 2 * k, h.x, h.y, h.z) })
        })
        pos.needsUpdate = true
        for (const arm of levers.children) {
          const p = arm.userData.pivot as THREE.Vector3
          along.subVectors((arm.userData.grip as THREE.Object3D).position, p)
          arm.position.copy(p).addScaledVector(along, 0.5)
          arm.scale.y = along.length()
          arm.quaternion.setFromUnitVectors(Y, along.normalize())
        }
      }

      // Dev only: lets scripts/form-coach-render step this exact scene frame by frame for the Blender renders.
      if ((import.meta as { env?: { DEV?: boolean } }).env?.DEV) Object.assign(window, { __formCoach: { scene, pose, len, spec, root: m.root, kit, levers, cables, phaseAt } })
      // Frame the body over the whole rep and the kit in its hands; a tall machine frame may crop, the lifter may not.
      // The points are every visible part's box corners at 8 moments of the rep: tighter than one box round it all.
      const pts: THREE.Vector3[] = [], box = new THREE.Box3()
      const gather = (o: THREE.Object3D) => o.traverseVisible(c => {
        if (!(c instanceof THREE.Mesh)) return
        if (!c.geometry.boundingBox) c.geometry.computeBoundingBox()
        const b = c.geometry.boundingBox!
        for (let i = 0; i < 8; i++) pts.push(new THREE.Vector3(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).applyMatrix4(c.matrixWorld))
      })
      for (let i = 0; i < 8; i++) {
        pose((i / 8) * len, 1)
        kit.updateMatrixWorld(true)
        gather(m.root)
        for (const [n, o] of held) gather(n === 'heldFeet' ? o!.getObjectByName('footPlate') ?? o! : o!) // the leg press: the plate under the feet, not its weight horns
      }
      // A pulley out to the side (crossover, lateral raise) has its stack just beyond it: frame the plates too, floor to pulley.
      for (const p of pulleys) if (Math.abs(p.x) > 0.5) {
        const x = p.x + Math.sign(p.x) * 0.22 // to the far side of the stack's plates, not the whole tower: the lifter stays big
        pts.push(new THREE.Vector3(x, p.y, p.z), new THREE.Vector3(x, 0.05, p.z))
      }
      // A pulley behind the lifter (the overhead rope extension): its column joins the frame, floor to pulley.
      for (const p of pulleys) if (p.z < -0.3) pts.push(p.clone(), new THREE.Vector3(p.x, 0.05, p.z - 0.3))
      const sphere = box.setFromPoints(pts).getBoundingSphere(new THREE.Sphere())
      // The key light's shadow covers the lifter and the floor around them.
      const sc = key.shadow.camera
      Object.assign(sc, { left: -sphere.radius * 1.6, right: sphere.radius * 1.6, top: sphere.radius * 1.6, bottom: -sphere.radius * 1.6, near: 0.1, far: 12 })
      sc.updateProjectionMatrix()
      key.target.position.copy(sphere.center)
      key.position.copy(sphere.center).add(new THREE.Vector3(1.6, 3.2, 2.4))
      const camera = new THREE.PerspectiveCamera(35, 1, 0.05, 60)
      const controls = new OrbitControls(camera, renderer.domElement)
      Object.assign(controls, { enableDamping: true, enablePan: false, minDistance: sphere.radius * 0.8, maxDistance: sphere.radius * 6 })
      // The cue card covers the stage's foot and the view switch its head: the figure gets the band between them.
      const CUE_BAND = 0, TOP_BAND = 0.08 // the cue sits under the view now; the view chips still overlay the top
      const look = (v: View) => {
        const dir = new THREE.Vector3(...(v === 'side' ? SIDE_DIR[spec.equipment] ?? VIEW_DIR.side : VIEW_DIR[v])).normalize()
        const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), dir).normalize()
        const up = new THREE.Vector3().crossVectors(dir, right)
        // Aim at the middle of the figure as this view sees it, then back off until every point is in view:
        // a point p (from the aim) needs |p.up| <= tanV * (d - p.dir), and the same across.
        const span = (axis: THREE.Vector3) => { const d = pts.map(p => p.dot(axis)); return [Math.min(...d), Math.max(...d)] as const }
        const [r0, r1] = span(right), [u0, u1] = span(up), [f0, f1] = span(dir)
        const aim = right.clone().multiplyScalar((r0 + r1) / 2).addScaledVector(up, (u0 + u1) / 2).addScaledVector(dir, (f0 + f1) / 2)
        const tanV = Math.tan((camera.fov * Math.PI) / 360) * (1 - CUE_BAND - TOP_BAND), tanH = Math.tan((camera.fov * Math.PI) / 360) * camera.aspect
        let dist = 0
        for (const p of pts) {
          const c = p.clone().sub(aim)
          dist = Math.max(dist, Math.max(Math.abs(c.dot(up)) * 1.04 / tanV, Math.abs(c.dot(right)) * 1.04 / tanH) + c.dot(dir))
        }
        controls.target.copy(aim)
        camera.position.copy(aim).addScaledVector(dir, dist)
        controls.update()
      }
      live.current.look = look
      const resize = () => {
        const w = host.clientWidth || 1, h = host.clientHeight || 1
        renderer.setSize(w, h)
        camera.aspect = w / h
        camera.setViewOffset(w, h, 0, (h * (CUE_BAND - TOP_BAND)) / 2, w, h) // centre the figure in that band
      }
      resize()
      look(live.current.view) // the chip the user last pressed, so chip and camera agree after Clip -> 360°
      // The stage, not the window: opening "Common mistakes" or turning the phone resizes it.
      const watch = new ResizeObserver(resize)
      watch.observe(host)

      let raf = 0, last = performance.now()
      const frame = (now: number) => {
        raf = requestAnimationFrame(frame)
        const dt = Math.min((now - last) / 1000, 0.1)
        last = now
        if (live.current.playing) {
          time.current = (time.current + dt * live.current.speed) % len
          if (slider.current) slider.current.value = String(time.current)
        }
        const ph = phaseAt(spec, time.current)
        pose(time.current, ph.effort)
        show(ph)
        controls.update()
        // The floor fades out just past the lifter, at any zoom: no disc edge, no horizon line.
        const d = camera.position.distanceTo(controls.target)
        fog.near = d + sphere.radius * 0.5
        fog.far = d + sphere.radius * 3
        renderer.render(scene, camera)
      }
      raf = requestAnimationFrame(frame)
      // The GPU can drop the context (a reset, or iOS reclaiming it in the background): say so, not a blank canvas.
      const lost = (e: Event) => { e.preventDefault(); cancelAnimationFrame(raf); setFailed(true) }
      renderer.domElement.addEventListener('webglcontextlost', lost)

      return () => {
        renderer.domElement.removeEventListener('webglcontextlost', lost) // before our own forceContextLoss below
        cancelAnimationFrame(raf)
        watch.disconnect()
        controls.dispose()
        // The mannequin's geometries are shared by every build (mannequin.ts); its materials are its own.
        m.root.traverse(o => { if (o instanceof THREE.Mesh) { (o.material as THREE.Material).dispose(); if (o.userData.own) o.geometry.dispose() } })
        for (const o of [kit, floor, grid, cables, levers]) {
          o.traverse(c => {
            if (c instanceof THREE.Mesh || c instanceof THREE.LineSegments) { c.geometry.dispose(); (c.material as THREE.Material).dispose() }
          })
        }
        key.shadow.dispose()
        renderer.forceContextLoss() // iOS keeps only a few WebGL contexts alive
        renderer.dispose()
        renderer.domElement.remove()
      }
    }
  }, [spec, clip, rendered]) // eslint-disable-line react-hooks/exhaustive-deps

  // Clip mode: the clip is the clock. Its position drives the slider, the breath and the cue.
  useEffect(() => {
    const v = video.current
    if (!played || !v) return
    let raf = 0
    const frame = () => {
      raf = requestAnimationFrame(frame)
      if (!v.duration) return
      time.current = toRep(v.currentTime / v.duration)
      if (live.current.playing && slider.current) slider.current.value = String(time.current)
      show(phaseAt(spec, time.current))
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [spec, played, clipSrc]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const v = video.current
    if (!played || !v) return
    // A clip that failed before React mounted it (a 404 while the viewer's chunk was still
    // suspending) fired its error with no one listening: catch it here.
    if (v.error) { if (clip) clipFailed(); else setRendered(false); return }
    v.playbackRate = speed
    if (!playing) { v.pause?.(); return }
    // A refused autoplay (iOS Low Power Mode) shows Play, and a tap on it starts the clip.
    const p = autoplayMuted(v) as Promise<void> | undefined
    p?.catch?.((e: Error) => { if (e?.name === 'NotAllowedError') setPlaying(false) })
  }, [played, clipSrc, playing, speed]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const back = document.activeElement as HTMLElement | null
    closeBtn.current?.focus()
    // Ahead of the sheet under us (Modals.jsx): Escape closes only this, and Tab stays in here
    // (lib/focus-trap.js) instead of going to the sheet's own trap.
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Tab') {
        e.stopImmediatePropagation()
        const to = trapTab(box.current, document.activeElement, e.shiftKey) as HTMLElement | null
        if (to) { e.preventDefault(); to.focus() }
      }
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); closeRef.current() }
    }
    window.addEventListener('keydown', key, true)
    return () => {
      window.removeEventListener('keydown', key, true)
      if (canTakeFocusBack(back)) back!.focus() // back to the "3D form" button
    }
  }, [])

  const breath = { inhale: t('Inhale'), exhale: t('Exhale'), hold: t('Hold'), brace: t('Brace') }[info.breath]
  const views: [View, string][] = [['front', t('Front')], ['side', t('Side')], ['top', t('Top')]]
  // The raised three-quarter default (rear or angle) has no chip of its own: this one brings it back.
  const first = startView(spec)
  if (first === 'rear' || first === 'angle') views.unshift([first, t('3/4')])
  return createPortal(<div className="fc" ref={box} role="dialog" aria-modal="true" aria-label={title}>
    <div className="fc-top">
      <h2 className="fc-title">{title}</h2>
      {hasClip && <div className="seg fc-modes">
        {([['clip', t('Clip')], ['3d', t('360°')]] as const).map(([m, label]) => <button key={m} type="button" className={mode === m ? 'on' : ''} aria-pressed={mode === m}
          onClick={() => { setFailed(false); setMode(m) }}>{label}</button>)}
      </div>}
      <button ref={closeBtn} type="button" className="iconbtn" aria-label={t('Close')} onClick={onClose}><Icon name="xmark" /></button>
    </div>
    <div className="fc-stage">
      {clip ? (clipSrc && <video ref={video} key={clipSrc} className="fc-clip" src={clipSrc} muted loop playsInline disablePictureInPicture aria-label={title}
        onLoadedMetadata={e => { e.currentTarget.currentTime = repToClip(spec, time.current) * e.currentTarget.duration }}
        onError={clipFailed} />)
        : rendered ? <div className="fc-view fc-turn">
          <div className="fc-tile" tabIndex={0} role="img" aria-label={title} aria-roledescription={t('360°')}
            onPointerDown={e => { drag.current = { x: e.clientX, turn }; e.currentTarget.setPointerCapture?.(e.pointerId) }}
            onPointerMove={e => { const d = drag.current; if (d) setTurn(((d.turn - Math.round((e.clientX - d.x) / TURN_PX)) % TURNS + TURNS) % TURNS) }}
            onPointerUp={() => { drag.current = null }} onPointerCancel={() => { drag.current = null }}
            onKeyDown={e => { const k = { ArrowLeft: 1, ArrowRight: -1 }[e.key]; if (k) { e.preventDefault(); setTurn(n => (n + k + TURNS) % TURNS) } }}>
            <video ref={video} src={renderSrc!} muted loop playsInline disablePictureInPicture aria-hidden="true"
              style={{ transform: `translate(${-(turn % 4) * 25}%, ${-Math.floor(turn / 4) * 50}%)` }}
              onLoadedMetadata={e => { e.currentTarget.currentTime = fromRep(time.current) * e.currentTarget.duration }}
              onError={() => setRendered(false)} />
          </div>
          <div className="seg fc-views">
            {views.filter(([v]) => v !== 'top').map(([v, label]) => <button key={v} type="button" className={turn === TURN_OF[v] ? 'on' : ''}
              aria-label={v === 'rear' || v === 'angle' ? t('Three-quarter view') : undefined}
              onClick={() => setTurn(TURN_OF[v])}>{label}</button>)}
          </div>
        </div>
        : failed ? <p className="fc-fail">{t("3D view isn't available on this device")}</p>
        : <div className="fc-view" ref={stage}>
          <div className="seg fc-views">
            {views.map(([v, label]) => <button key={v} type="button" className={view === v ? 'on' : ''} aria-pressed={view === v} aria-label={v === 'rear' || v === 'angle' ? t('Three-quarter view') : undefined}
              onClick={() => { setView(v); live.current.look(v) }}>{label}</button>)}
          </div>
        </div>}
      {/* Under the clip or the figure, as one live region for the breath and the cue, quiet while playing (it changes every second). */}
      {(clip || !failed) && <div className="fc-live" aria-live={playing ? 'off' : 'polite'}>
        <div className={'fc-breath ' + info.breath}>
          <span className="fc-ring"><span ref={ring} /></span>
          <b>{breath}</b>
        </div>
        {info.cue && <p className="fc-cue">{t(info.cue)}</p>}
      </div>}
    </div>
    {(clip || !failed) && <div className="fc-panel">
      <div className="fc-play">
        <button type="button" className="iconbtn" aria-label={playing ? t('Pause') : t('Play')} onClick={() => setPlaying(p => !p)}>
          <Icon name={playing ? 'pause' : 'play'} />
        </button>
        <input ref={slider} type="range" min={0} max={len} step={0.01} defaultValue={0} aria-label={t('Rep position')}
          onChange={e => {
            time.current = Number(e.currentTarget.value); setPlaying(false); show(phaseAt(spec, time.current))
            const v = video.current
            if (played && v?.duration) v.currentTime = fromRep(time.current) * v.duration
          }} />
      </div>
      <div className="chips fit fc-speeds" role="group" aria-label={t('Speed')}>
        {SPEEDS.map(s => <button key={s} type="button" className={'chip' + (speed === s ? ' on' : '')} aria-pressed={speed === s} onClick={() => setSpeed(s)}>{s}×</button>)}
      </div>
      <h3 className="fc-h">{t('Muscles')}</h3>
      <BodyMap className="fc-map" body={body} hits={[...spec.primary, ...spec.secondary]}
        load={Object.fromEntries([...spec.secondary.map(id => [id, 1]), ...spec.primary.map(id => [id, 2])])} />
      <div className="fc-muscles">
        {spec.primary.map(id => <span key={id} className="tag acc">{t(MUSCLE_NAME[id] ?? id)}</span>)}
        {spec.secondary.map(id => <span key={id} className="tag dim">{t(MUSCLE_NAME[id] ?? id)}</span>)}
      </div>
      <details className="fc-mistakes">
        <summary>{t('Common mistakes')}</summary>
        <ul>{spec.mistakes.map(s => <li key={s}>{t(s)}</li>)}</ul>
      </details>
    </div>}
  </div>, document.body)
}
