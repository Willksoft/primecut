/** HDR dentro de la aplicación. El video de la prueba tiene que ser HDR (HEVC de 10 bits). */
import { commands } from './commands'
import { PRESETS } from './model/export'
import { sleep, state, until } from './selftest-shared'
import { adopt, appendMedia, createProject, exportVideo, hdrProblem, hdrReach, player, useStore } from './store'

export async function hdrKeep(): Promise<object> {
  const checks: Record<string, boolean | string> = {}
  const video = state().clips[0].mediaId
  const info = state().media[video].info
  await createProject('HDR')
  await adopt(info)
  appendMedia(video)
  await until(() => state().clips.some((c) => c.mediaId === video), 'el video en el timeline', 20_000)
  checks.detected = info.hdr === true || 'no se reconoce como HDR'
  // Dos cortes, un tramo corto y otro más rápido: lo que sí admite.
  for (const at of [2, 4]) {
    player.seek(at)
    await sleep(300)
    commands.split()
    await sleep(200)
  }
  useStore.setState({ selection: [state().clips[2].id] })
  commands.deleteSelection()
  await sleep(300)
  commands.setSpeed(new Set([state().clips[1].id]), 2)
  await sleep(300)
  checks.allowed = hdrProblem(state()) === null || `dice: ${hdrProblem(state())}`

  const settings = { ...PRESETS.find((p) => p.id === 'youtube')!.settings, mode: 'full' as const, format: 'mp4', codec: 'hevc', width: 0, height: 0, name: 'hdr', hdr: true }
  const made = await exportVideo(settings)
  checks.exported = Boolean(made) || `aviso: ${state().notice}`

  // Con un texto, color y una transición encima sigue en HDR.
  checks.whole = hdrReach(state()) === 'todo' || `alcance: ${hdrReach(state())}`
  player.seek(0.5)
  await sleep(300)
  commands.addTitle()
  await sleep(300)
  useStore.setState((s) => ({ clips: s.clips.map((c, i) => (i ? { ...c, transition: { id: 'fade', duration: 0.6 } } : { ...c, color: { ...c.color, exposure: 0.2 } as typeof c.color })) }))
  await sleep(300)
  checks.layered = hdrReach(state()) === 'todo' || `con texto, color y transición: ${hdrReach(state())}`
  const over = await exportVideo({ ...settings, name: 'hdr-capas' })
  checks.exportedLayers = Boolean(over) || `aviso: ${state().notice}`

  // Con un filtro sobre todos los videos ya no queda nada en HDR.
  useStore.setState((s) => ({ clips: s.clips.map((c) => ({ ...c, transition: undefined, effects: [{ id: 'blur', amount: 1 }] })) }))
  await sleep(300)
  checks.refusesEffects = hdrProblem(state()) !== null || 'deja conservar HDR con efectos en todo'

  const failed = Object.entries(checks).filter(([, value]) => value !== true)
  return { checks, detail: made?.detail, file: made?.path, ...(failed.length ? { error: failed.map(([name, value]) => `${name}: ${value}`).join(' | ') } : {}) }
}
