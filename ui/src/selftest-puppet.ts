/** Marioneta dentro de la aplicación: deforma el visor, sale en el archivo exportado y se puede quitar. */
import { commands } from './commands'
import { PRESETS } from './model/export'
import { sleep, state, until } from './selftest-shared'
import { adopt, appendMedia, createProject, exportVideo, player, useStore } from './store'

const shot = () => document.querySelector<HTMLCanvasElement>('.stage canvas')!.toDataURL('image/png')

export async function puppetShow(): Promise<object> {
  const checks: Record<string, boolean | string> = {}
  const video = state().clips[0].mediaId
  const info = state().media[video].info
  await createProject('Marioneta')
  await adopt(info)
  appendMedia(video)
  await until(() => state().clips.some((c) => c.mediaId === video), 'el video en el timeline', 20_000)
  // Dos segundos bastan.
  player.seek(2)
  await sleep(400)
  commands.split()
  await sleep(300)
  commands.setPuppet(state().clips[0].id, undefined)
  player.seek(1.5)
  await sleep(1200)
  const flat = shot()

  const anchors = [
    { x: 0.1, y: 0.1 },
    { x: 0.1, y: 0.9 },
    { x: 0.9, y: 0.9 },
  ]
  // El centro baja y se va a un lado entre el segundo 0 y el 1.
  commands.setPuppet(state().clips[0].id, { pins: [...anchors, { x: 0.5, y: 0.5, keys: [[0, 0.5, 0.5], [1, 0.75, 0.7]] }] })
  await sleep(1200)
  const bent = shot()
  checks.viewer = bent !== flat || 'el visor no cambió'
  player.seek(0.02)
  await sleep(1200)
  checks.animated = shot() !== bent || 'no se mueve con el tiempo'

  // Solo el primer tramo, para que exportar sea corto.
  useStore.setState({ selection: [state().clips[1].id] })
  commands.deleteSelection()
  await sleep(500)
  const made = await exportVideo({ ...PRESETS.find((p) => p.id === 'youtube')!.settings, width: 0, height: 0, name: 'marioneta' })
  checks.exported = Boolean(made) || `aviso: ${state().notice}`

  commands.setPuppet(state().clips[0].id, undefined)
  checks.removed = !state().clips[0].puppet || 'sigue puesta'
  const failed = Object.entries(checks).filter(([, value]) => value !== true)
  return { checks, file: made?.path, detail: made?.detail, ...(failed.length ? { error: failed.map(([name, value]) => `${name}: ${value}`).join(' | ') } : {}) }
}
