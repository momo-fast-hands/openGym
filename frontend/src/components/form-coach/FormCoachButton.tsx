// "Form coach" in an exercise's sheet, for exercises that have a form spec (registry.ts). It sits in
// the main bundle, so it holds no three.js: the viewer and the spec load on the first tap.
import { Component, Suspense, lazy, useEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { createRoot } from 'react-dom/client'
import type { FormSpec } from '../../lib/form-coach/types.ts'
import { t, exerciseNameFor } from '../../lib/i18n.js'
import Icon from '../Icon.jsx'
import { hasFormSpec, loadFormSpec } from './registry.ts'

type Props = { title: string; onClose: () => void }

// What shows when the viewer can't: its chunk or spec failed to load (likely a stale chunk after a
// deploy, so a reload fixes it) or it threw. Modals render outside the page's ErrorBoundary, so an
// error here would otherwise unmount the whole app.
function Unavailable({ title, onClose }: Props) {
  return createPortal(<div className="fc" role="dialog" aria-modal="true" aria-label={title}>
    <div className="fc-top">
      <h2 className="fc-title">{title}</h2>
      <button type="button" className="iconbtn" aria-label={t('Close')} onClick={onClose} autoFocus><Icon name="xmark" /></button>
    </div>
    <div className="fc-stage">
      <p className="fc-fail">{t("3D view isn't available on this device")}<br /><br />
        <button type="button" className="btn sm tinted" onClick={() => location.reload()}>{t('Reload openGym')}</button>
      </p>
    </div>
  </div>, document.body)
}

class Guard extends Component<Props & { children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() { return this.state.failed ? <Unavailable title={this.props.title} onClose={this.props.onClose} /> : this.props.children }
}

const FormCoachViewer = lazy(() => import('./FormCoachViewer.tsx').catch(() => ({ default: Unavailable })))

type Ex = { id: string; gif?: string }

function FormCoach({ ex, onClose }: { ex: Ex; onClose: () => void }) {
  const [spec, setSpec] = useState<FormSpec | 'failed' | null>(null)
  useEffect(() => { loadFormSpec(ex.id).then(setSpec, () => setSpec('failed')) }, [ex.id])
  const title = exerciseNameFor(ex)
  return spec === 'failed' ? <Unavailable title={title} onClose={onClose} /> : spec && <Guard title={title} onClose={onClose}>
    <Suspense fallback={null}><FormCoachViewer spec={spec} ex={ex} title={title} onClose={onClose} /></Suspense>
  </Guard>
}

// Opens the coach over whatever is on screen, from any button (the exercise sheet, a workout's
// exercise menu, a routine's row): its own root, gone again on Close.
export function openFormCoach(ex: Ex) {
  const el = document.body.appendChild(document.createElement('div'))
  const root = createRoot(el)
  root.render(<FormCoach ex={ex} onClose={() => { root.unmount(); el.remove() }} />)
}

export default function FormCoachButton({ ex }: { ex: Ex }) {
  if (!hasFormSpec(ex.id)) return null
  return <button type="button" className="btn sm tinted" style={{ marginTop: 10 }} onClick={() => openFormCoach(ex)}>
    <Icon name="figureStrength" />{t('Form coach')}
  </button>
}
