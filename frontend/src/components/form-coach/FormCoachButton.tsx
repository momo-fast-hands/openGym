// "3D form" in an exercise's sheet, for exercises that have a form spec (registry.ts). It sits in
// the main bundle, so it holds no three.js: the viewer and the spec load on the first tap.
import { Suspense, lazy, useState } from 'react'
import type { FormSpec } from '../../lib/form-coach/types.ts'
import { t, exerciseNameFor } from '../../lib/i18n.js'
import Icon from '../Icon.jsx'
import { hasFormSpec, loadFormSpec } from './registry.ts'

const FormCoachViewer = lazy(() => import('./FormCoachViewer.tsx'))

export default function FormCoachButton({ ex }: { ex: { id: string } }) {
  const [spec, setSpec] = useState<FormSpec | null>(null)
  if (!hasFormSpec(ex.id)) return null
  return <>
    <button type="button" className="btn sm tinted" style={{ marginTop: 10 }} onClick={() => { loadFormSpec(ex.id).then(setSpec, () => {}) }}>
      <Icon name="figureStrength" />{t('3D form')}
    </button>
    {spec && <Suspense fallback={null}>
      <FormCoachViewer spec={spec} title={exerciseNameFor(ex)} onClose={() => setSpec(null)} />
    </Suspense>}
  </>
}
