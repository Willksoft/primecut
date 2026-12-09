/** Cámara lenta fluida dentro de la aplicación: se calcula la copia, cuadran los tiempos y se puede quitar. */
import { applyFluid } from './clipTools'
import { commands } from './commands'
import { length } from './model/timeline'
import { sleep, state, until } from './selftest-shared'
import { adopt, appendMedia, createProject, player, useStore } from './store'

export async function fluidSlow(): Promise<object> {
  const checks: Record<string, boolean | string> = {}
  const video = state().clips[0].mediaId
  const info = state().media[video].info
  await createProject('Cámara lenta')
  await adopt(info)
  appendMedia(video)
  await until(() => state().clips.some((c) => c.mediaId === video), 'el video en el timeline', 20_000)
  // Un tramo corto de en medio, para que se calcule rápido.
  for (const at of [3, 4]) {
    player.seek(at)
    await sleep(300)
    commands.split()
    await sleep(200)
  }
  const piece = () => state().clips[1]
  commands.setSpeed(new Set([piece().id]), 0.5)
  useStore.setState({ selection: [piece().id] })
  await sleep(300)
  const { from, to } = piece()
  const long = length(piece())

  const started = Date.now()
  checks.made = (await applyFluid('motion')) || `aviso: ${state().notice}`
  const seconds = Math.round((Date.now() - started) / 1000)
  const copy = state().media[piece().mediaId]
  checks.newFile = piece().mediaId !== video || 'sigue el original'
  checks.remembers = piece().fluid?.dry === video || 'no recuerda el original'
  checks.sameTimes = (piece().from === from && piece().to === to && Math.abs(length(piece()) - long) < 0.001) || `${piece().from}-${piece().to}`
  checks.sameRate = Math.abs((copy?.info.fps ?? 0) - info.fps) < 0.01 || `la copia dice ${copy?.info.fps} fps; el original ${info.fps}`
  checks.copyLongEnough = (copy?.info.duration ?? 0) >= to - 0.05 || `la copia dura ${copy?.info.duration}`
  checks.viewer = await until(() => state().media[piece().mediaId]?.asset !== undefined, 'la copia en el visor', 60_000).then(
    () => true,
    (e: Error) => e.message,
  )

  useStore.setState({ selection: [piece().id] })
  checks.removed = (await applyFluid(null)) || `aviso: ${state().notice}`
  await sleep(300)
  checks.back = (piece().mediaId === video && !piece().fluid) || 'no volvió'

  const failed = Object.entries(checks).filter(([, value]) => value !== true)
  return { checks, seconds, ...(failed.length ? { error: failed.map(([name, value]) => `${name}: ${value}`).join(' | ') } : {}) }
}
