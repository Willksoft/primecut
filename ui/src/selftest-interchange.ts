/** Ida y vuelta con otros editores dentro de la aplicación: guardar XML y EDL y volver a abrirlos. */
import { commands } from './commands'
import { buildInterchange, exportInterchange, importInterchange } from './interchangeFiles'
import { length } from './model/timeline'
import { sleep, state, until } from './selftest-shared'
import { addMarker, adopt, appendMedia, createProject, player } from './store'

export async function interchange(): Promise<object> {
  const checks: Record<string, boolean | string> = {}
  const video = state().clips[0].mediaId
  const info = state().media[video].info
  const path = info.path
  await createProject('Ida y vuelta')
  await adopt(info)
  appendMedia(video)
  await until(() => state().clips.some((c) => c.mediaId === video), 'el video en el timeline', 20_000)
  for (const at of [5, 12, 20]) {
    player.seek(at)
    await sleep(300)
    commands.split()
    await sleep(200)
  }
  const second = state().clips[1]
  commands.setSpeed(new Set([second.id]), 2)
  player.seek(3)
  addMarker()
  await sleep(400)
  const shape = () => state().clips.filter((c) => c.mediaId === video).map((c) => [+c.from.toFixed(2), +c.to.toFixed(2), +length(c).toFixed(2)].join('-'))
  const before = shape()
  const markers = state().markers.length
  checks.cuts = before.length === 4 || `cortes: ${before.join(' ')}`

  await exportInterchange('xml')
  checks.saved = state().toasts.some((t) => t.kind === 'success' && t.text.startsWith('Guardado')) || `aviso: ${state().notice}`
  const xml = buildInterchange('xml')!
  const edl = buildInterchange('edl')!

  for (const [kind, built] of [['xml', xml], ['edl', edl]] as const) {
    const done = await importInterchange({ name: `Vuelta ${kind}.${kind}`, text: async () => built.text })
    await sleep(600)
    const after = shape()
    checks[`${kind}Opens`] = done || `aviso: ${state().notice}`
    checks[`${kind}SameCuts`] = after.join(' ') === before.join(' ') || `antes ${before.join(' ')} · después ${after.join(' ')}`
    checks[`${kind}SameFile`] = state().media[state().clips[0]?.mediaId]?.info.path === path || 'otro archivo'
    checks[`${kind}Name`] = state().project === `Vuelta ${kind}` || `proyecto: ${state().project}`
    if (kind === 'xml') checks.xmlMarkers = state().markers.length === markers || `marcadores ${state().markers.length} de ${markers}`
  }
  const failed = Object.entries(checks).filter(([, value]) => value !== true)
  return { checks, ...(failed.length ? { error: failed.map(([name, value]) => `${name}: ${value}`).join(' | ') } : {}) }
}
