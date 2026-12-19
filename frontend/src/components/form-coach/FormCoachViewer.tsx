// The form coach (components/form-coach/): full screen over the sheets. The exercise's own clip, with
// the breath as a ring and the cue of the moment as a caption timed to it (one loop of the clip is one
// rep), the muscles on the body map, and a 360° switch to a mannequin you can turn with a finger.
// Loaded on first open (FormCoachButton.tsx), three.js with it.
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import type { Breath, FormSpec, Phase } from '../../lib/form-coach/types.ts'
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
import { applyPose, buildMannequin, setGlow, themeColor, SEGMENTS } from './mannequin.ts'
import { buildEquipment, EQUIPMENT_ANCHORS } from './equipment.ts'
import './form-coach.css'

type View = 'front' | 'side' | 'top' | 'angle'
const SPEEDS = [0.25, 0.5, 1]
// BodyMap.jsx is untyped JS whose inferred props all look required; these are the ones it needs here.
const BodyMap = BodyMapJs as unknown as (p: { className: string; body: string; hits: string[]; load: Record<string, number> }) => ReturnType<typeof BodyMapJs>
// Where each preset looks from, before scaling to fit: the mannequin faces +z, its left is +x.
const VIEW_DIR: Record<View, [number, number, number]> = { front: [0, 0.12, 1], side: [1, 0.12, 0], top: [0, 1, 0.02], angle: [1, 0.45, 0.8] } // angle: a spec's default only, no chip
// The breathing ring's size: it fills on the way in and empties on the way out.
// Clip position (0-1 of one loop) to rep time and back. A clip's loop is taken to start where the rep
// does (the top); spec.clipOffset moves the cues for a clip that starts elsewhere.
const clipToRep = (spec: FormSpec, f: number) => (((f + (spec.clipOffset ?? 0)) % 1 + 1) % 1) * repLength(spec)
const repToClip = (spec: FormSpec, t: number) => ((t / repLength(spec) - (spec.clipOffset ?? 0)) % 1 + 1) % 1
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
  const [mode, setMode] = useState<'clip' | '3d'>(hasClip ? 'clip' : '3d')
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
  const [view, setView] = useState<View>(spec.camera ?? 'front')
  const [failed, setFailed] = useState(false)
  const [info, setInfo] = useState(() => phaseAt(spec, 0))
  const live = useRef({ playing, speed, phase: info.phase, look: (_v: View) => {} })
  live.current.playing = playing
  live.current.speed = speed

  // The breath, cue and ring for a moment of the rep; React re-renders only when the phase changes.
  const show = (ph: ReturnType<typeof phaseAt>) => {
    if (ring.current) ring.current.style.transform = `scale(${ringScale(ph.breath, ph.phase, ph.p)})`
    if (ph.phase !== live.current.phase) { live.current.phase = ph.phase; setInfo(ph) }
  }

  useEffect(() => {
    if (clip) return
    const host = stage.current!
    let renderer: THREE.WebGLRenderer
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }) } catch { setFailed(true); return }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    host.prepend(renderer.domElement)

    const scene = new THREE.Scene()
    scene.add(new THREE.HemisphereLight('#ffffff', '#3a3a40', 1.7))
    const sun = new THREE.DirectionalLight('#ffffff', 1.6)
    sun.position.set(1.5, 3.5, 2.5)
    scene.add(sun)
    const floor = new THREE.Mesh(new THREE.CircleGeometry(1.4, 48), new THREE.MeshStandardMaterial({ color: themeColor('--surface-2', '#2c2c2e'), roughness: 1 }))
    floor.rotation.x = -Math.PI / 2
    scene.add(floor)
    const m = buildMannequin()
    const kit = buildEquipment(spec.equipment)
    scene.add(m.root, kit)
    const held = (['held', 'heldL', 'heldR', 'heldFeet', 'heldShin'] as const).map(n => [n, kit.getObjectByName(n)] as const).filter(([, o]) => o)
    const pulleys = (EQUIPMENT_ANCHORS[spec.equipment].pulleys ?? []).map(p => new THREE.Vector3(...p))
    const cables = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: '#b0b0b5' }))
    // One pulley: the cable goes to the bar between the hands, to the left hand if only it holds kit (single-arm
    // D-handle), or to a rope's knot a little above the hands with a strand on to each hand (heldL and heldR on one pulley).
    const has = (n: string) => held.some(([k]) => k === n)
    const leftOnly = has('heldL') && !has('heldR'), rope = pulleys.length === 1 && has('heldR') && !has('held')
    cables.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array((pulleys.length + (rope ? 2 : 0)) * 6), 3))
    scene.add(cables)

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
    }

    // Frame the whole rep: the body at both ends of it, and the equipment.
    const bounds = new THREE.Box3()
    for (const at of [0, spec.tempo.lower]) { pose(at, 0); bounds.expandByObject(m.root) }
    bounds.expandByObject(kit)
    const sphere = bounds.getBoundingSphere(new THREE.Sphere())
    const camera = new THREE.PerspectiveCamera(35, 1, 0.05, 60)
    const controls = new OrbitControls(camera, renderer.domElement)
    Object.assign(controls, { enableDamping: true, enablePan: false, minDistance: sphere.radius * 0.8, maxDistance: sphere.radius * 6 })
    controls.target.copy(sphere.center)
    // Fit the box's height and its widest floor extent, not the bounding sphere: a standing body is
    // tall and thin, and a sphere around it left it small on a phone held upright.
    const size = bounds.getSize(new THREE.Vector3())
    const fit = () => {
      const tanV = Math.tan((camera.fov * Math.PI) / 360), tanH = tanV * camera.aspect
      const across = Math.max(size.x, size.z)
      return 1.1 * Math.max(size.y / 2 / tanV, across / 2 / tanH) + across / 2
    }
    const look = (v: View) => {
      camera.position.copy(sphere.center).addScaledVector(new THREE.Vector3(...VIEW_DIR[v]).normalize(), fit())
      controls.update()
    }
    live.current.look = look
    const resize = () => {
      const w = host.clientWidth || 1, h = host.clientHeight || 1
      renderer.setSize(w, h)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    }
    resize()
    look(spec.camera ?? 'front')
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
      m.root.traverse(o => { if (o instanceof THREE.Mesh) (o.material as THREE.Material).dispose() })
      for (const o of [kit, floor, cables]) {
        o.traverse(c => {
          if (c instanceof THREE.Mesh || c instanceof THREE.LineSegments) { c.geometry.dispose(); (c.material as THREE.Material).dispose() }
        })
      }
      renderer.forceContextLoss() // iOS keeps only a few WebGL contexts alive
      renderer.dispose()
      renderer.domElement.remove()
    }
  }, [spec, clip]) // eslint-disable-line react-hooks/exhaustive-deps

  // Clip mode: the clip is the clock. Its position drives the slider, the breath and the cue.
  useEffect(() => {
    const v = video.current
    if (!clip || !v) return
    let raf = 0
    const frame = () => {
      raf = requestAnimationFrame(frame)
      if (!v.duration) return
      time.current = clipToRep(spec, v.currentTime / v.duration)
      if (live.current.playing && slider.current) slider.current.value = String(time.current)
      show(phaseAt(spec, time.current))
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [spec, clip, clipSrc]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const v = video.current
    if (!clip || !v) return
    // A clip that failed before React mounted it (a 404 while the viewer's chunk was still
    // suspending) fired its error with no one listening: catch it here.
    if (v.error) { clipFailed(); return }
    v.playbackRate = speed
    if (!playing) { v.pause?.(); return }
    // A refused autoplay (iOS Low Power Mode) shows Play, and a tap on it starts the clip.
    const p = autoplayMuted(v) as Promise<void> | undefined
    p?.catch?.((e: Error) => { if (e?.name === 'NotAllowedError') setPlaying(false) })
  }, [clip, clipSrc, playing, speed]) // eslint-disable-line react-hooks/exhaustive-deps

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
  return createPortal(<div className="fc" ref={box} role="dialog" aria-modal="true" aria-label={title}>
    <div className="fc-top">
      <h2 className="fc-title">{title}</h2>
      {hasClip && <div className="seg fc-modes">
        {([['clip', t('Clip')], ['3d', t('360°')]] as const).map(([m, label]) => <button key={m} type="button" className={mode === m ? 'on' : ''} aria-pressed={mode === m}
          onClick={() => { setFailed(false); setMode(m) }}>{label}</button>)}
      </div>}
      <button ref={closeBtn} type="button" className="iconbtn" aria-label={t('Close')} onClick={onClose}><Icon name="xmark" /></button>
    </div>
    <div className={'fc-stage' + (clip ? ' clip' : '')} ref={stage}>
      {clip ? (clipSrc && <video ref={video} key={clipSrc} className="fc-clip" src={clipSrc} muted loop playsInline disablePictureInPicture aria-label={title}
        onLoadedMetadata={e => { e.currentTarget.currentTime = repToClip(spec, time.current) * e.currentTarget.duration }}
        onError={clipFailed} />)
        : null}
      {failed && !clip ? <p className="fc-fail">{t("3D view isn't available on this device")}</p> : <>
        {!clip && <div className="seg fc-views">
          {views.map(([v, label]) => <button key={v} type="button" className={view === v ? 'on' : ''} aria-pressed={view === v}
            onClick={() => { setView(v); live.current.look(v) }}>{label}</button>)}
        </div>}
        {/* One live region for the breath and the cue, quiet while playing (it changes every second). */}
        <div className="fc-live" aria-live={playing ? 'off' : 'polite'}>
          <div className={'fc-breath ' + info.breath}>
            <span className="fc-ring"><span ref={ring} /></span>
            <b>{breath}</b>
          </div>
          {info.cue && <p className="fc-cue">{t(info.cue)}</p>}
        </div>
      </>}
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
            if (clip && v?.duration) v.currentTime = repToClip(spec, time.current) * v.duration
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
