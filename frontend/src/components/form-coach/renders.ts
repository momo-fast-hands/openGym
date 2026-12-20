// The exercises with a Blender-rendered 360° video in public/form-coach/<id>.mp4 (scripts/form-coach-render/).
// One without one shows the live three.js figure.
const RENDERED = new Set<string>(['0085', '0150', '0178', '0188', '0194', '0201', '0241', '0313', '0314', '0318', '0447', '0577', '0585', '0586', '0602', '0603', '0605', '0739', '0743', '0861', '0868', '2188', '9698'])

export const renderOf = (id: string): string | null => RENDERED.has(id) ? `form-coach/${id}.mp4` : null
