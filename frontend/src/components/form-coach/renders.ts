// The exercises with a Blender-rendered 360° video in public/form-coach/<id>.mp4 (scripts/form-coach-render/).
// One without one shows the live three.js figure.
const RENDERED = new Set<string>([])

export const renderOf = (id: string): string | null => RENDERED.has(id) ? `form-coach/${id}.mp4` : null
