// The 3D form coach (components/form-coach/): full screen over the sheets. One rep of the exercise
// on a mannequin you can turn with a finger, the muscles that work lit up, the breath as a ring and
// the cue of the moment as a caption. Loaded on first open (FormCoachButton.tsx), three.js with it.
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import type { Breath, FormSpec, Phase } from '../../lib/form-coach/types.ts'
import { phaseAt, poseAt, repLength } from '../../lib/form-coach/timeline.ts'
import { MUSCLE_NAME } from '../../lib/muscles.ts'
import { t } from '../../lib/i18n.js'
import { reducedMotion } from '../../lib/seasonal.js'
import Icon from '../Icon.jsx'
import { applyPose, buildMannequin, setGlow, themeColor, SEGMENTS } from './mannequin.ts'
import { buildEquipment, EQUIPMENT_ANCHORS } from './equipment.ts'
import './form-coach.css'

type View = 'front' | 'side' | 'top'
const SPEEDS = [0.25, 0.5, 1]
// Where each preset looks from, before scaling to fit: the mannequin faces +z, its left is +x.
const VIEW_DIR: Record<View, [number, number, number]> = { front: [0, 0.12, 1], side: [1, 0.12, 0], top: [0, 1, 0.02] }
// The breathing ring's size: it fills on the way in and empties on the way out.
const ringScale = (b: Breath, phase: Phase, p: number) =>
  b === 'inhale' ? 0.6 + 0.4 * p : b === 'exhale' ? 1 - 0.4 * p : phase === 'lower' || phase === 'bottom' ? 1 : 0.6

export default function FormCoachViewer({ spec, title, onClose }: { spec: FormSpec; title: string; onClose: () => void }) {
  const len = repLength(spec)
  const stage = useRef<HTMLDivElement>(null)
  const slider = useRef<HTMLInputElement>(null)
  const ring = useRef<HTMLSpanElement>(null)
  const closeBtn = useRef<HTMLButtonElement>(null)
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
  const show = (at: number) => {
    const ph = phaseAt(spec, at)
    if (ring.current) ring.current.style.transform = `scale(${ringScale(ph.breath, ph.phase, ph.p)})`
    if (ph.phase !== live.current.phase) { live.current.phase = ph.phase; setInfo(ph) }
    return ph
  }

  useEffect(() => {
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
    const held = (['held', 'heldL', 'heldR'] as const).map(n => [n, kit.getObjectByName(n)] as const).filter(([, o]) => o)
    const pulleys = (EQUIPMENT_ANCHORS[spec.equipment].pulleys ?? []).map(p => new THREE.Vector3(...p))
    const cables = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: '#b0b0b5' }))
    cables.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pulleys.length * 6), 3))
    scene.add(cables)

    const palmL = new THREE.Vector3(), palmR = new THREE.Vector3(), q = new THREE.Quaternion()
    const TURN = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2) // equipment.ts: dumbbell handle along z
    const pose = (at: number) => {
      applyPose(m, poseAt(spec, at))
      setGlow(m, spec.primary, spec.secondary, phaseAt(spec, at).effort)
      m.root.updateMatrixWorld(true)
      m.joints.wristL.localToWorld(palmL.set(0, -SEGMENTS.hand, 0))
      m.joints.wristR.localToWorld(palmR.set(0, -SEGMENTS.hand, 0))
      // Held kit follows the hands (the kit group sits at the origin, so world = its local frame).
      for (const [name, o] of held) {
        if (name === 'held') { o!.position.copy(palmL).add(palmR).multiplyScalar(0.5); continue }
        const side = name === 'heldL' ? 'L' : 'R'
        o!.position.copy(side === 'L' ? palmL : palmR)
        o!.quaternion.copy(m.joints[`wrist${side}`].getWorldQuaternion(q)).multiply(TURN)
      }
      const pos = cables.geometry.getAttribute('position') as THREE.BufferAttribute
      pulleys.forEach((p, i) => {
        const hand = pulleys.length > 1 ? (p.x > 0 ? palmL : palmR) : palmL.clone().add(palmR).multiplyScalar(0.5)
        pos.setXYZ(2 * i, p.x, p.y, p.z)
        pos.setXYZ(2 * i + 1, hand.x, hand.y, hand.z)
      })
      pos.needsUpdate = true
    }

    // Frame the whole rep: the body at both ends of it, and the equipment.
    const box = new THREE.Box3()
    for (const at of [0, spec.tempo.lower]) { pose(at); box.expandByObject(m.root) }
    box.expandByObject(kit)
    const sphere = box.getBoundingSphere(new THREE.Sphere())
    const camera = new THREE.PerspectiveCamera(35, 1, 0.05, 60)
    const controls = new OrbitControls(camera, renderer.domElement)
    Object.assign(controls, { enableDamping: true, enablePan: false, minDistance: sphere.radius * 0.8, maxDistance: sphere.radius * 6 })
    controls.target.copy(sphere.center)
    // Fit the box's height and its widest floor extent, not the bounding sphere: a standing body is
    // tall and thin, and a sphere around it left it small on a phone held upright.
    const size = box.getSize(new THREE.Vector3())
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
    window.addEventListener('resize', resize)

    let raf = 0, last = performance.now()
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      const dt = Math.min((now - last) / 1000, 0.1)
      last = now
      if (live.current.playing) {
        time.current = (time.current + dt * live.current.speed) % len
        if (slider.current) slider.current.value = String(time.current)
      }
      pose(time.current)
      show(time.current)
      controls.update()
      renderer.render(scene, camera)
    }
    raf = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      controls.dispose()
      // The mannequin's geometries are shared by every build (mannequin.ts); its materials are its own.
      m.root.traverse(o => { if (o instanceof THREE.Mesh) (o.material as THREE.Material).dispose() })
      for (const o of [kit, floor, cables]) {
        o.traverse(c => {
          if (c instanceof THREE.Mesh || c instanceof THREE.LineSegments) { c.geometry.dispose(); (c.material as THREE.Material).dispose() }
        })
      }
      renderer.dispose()
      renderer.domElement.remove()
    }
  }, [spec]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    closeBtn.current?.focus()
    // Ahead of the sheet under us (Modals.jsx): Escape closes only this, and Tab is not pulled back
    // into the sheet's focus trap.
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Tab') e.stopImmediatePropagation()
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); onClose() }
    }
    window.addEventListener('keydown', key, true)
    return () => window.removeEventListener('keydown', key, true)
  }, [onClose])

  const breath = { inhale: t('Inhale'), exhale: t('Exhale'), hold: t('Hold'), brace: t('Brace') }[info.breath]
  const views: [View, string][] = [['front', t('Front')], ['side', t('Side')], ['top', t('Top')]]
  return createPortal(<div className="fc" role="dialog" aria-modal="true" aria-label={title}>
    <div className="fc-top">
      <h2 className="fc-title">{title}</h2>
      <button ref={closeBtn} type="button" className="iconbtn" aria-label={t('Close')} onClick={onClose}><Icon name="xmark" /></button>
    </div>
    <div className="fc-stage" ref={stage}>
      {failed ? <p className="fc-fail">{t("3D view isn't available on this device")}</p> : <>
        <div className="seg fc-views">
          {views.map(([v, label]) => <button key={v} type="button" className={view === v ? 'on' : ''} aria-pressed={view === v}
            onClick={() => { setView(v); live.current.look(v) }}>{label}</button>)}
        </div>
        <div className={'fc-breath ' + info.breath} aria-live="polite">
          <span className="fc-ring"><span ref={ring} /></span>
          <b>{breath}</b>
        </div>
        {info.cue && <p className="fc-cue">{t(info.cue)}</p>}
      </>}
    </div>
    {!failed && <div className="fc-panel">
      <div className="fc-play">
        <button type="button" className="iconbtn" aria-label={playing ? t('Pause') : t('Play')} onClick={() => setPlaying(p => !p)}>
          <Icon name={playing ? 'pause' : 'play'} />
        </button>
        <input ref={slider} type="range" min={0} max={len} step={0.01} defaultValue={0} aria-label={t('Rep position')}
          onChange={e => { time.current = Number(e.currentTarget.value); setPlaying(false); show(time.current) }} />
      </div>
      <div className="chips fit fc-speeds" role="group" aria-label={t('Speed')}>
        {SPEEDS.map(s => <button key={s} type="button" className={'chip' + (speed === s ? ' on' : '')} aria-pressed={speed === s} onClick={() => setSpeed(s)}>{s}×</button>)}
      </div>
      <h3 className="fc-h">{t('Muscles')}</h3>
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
