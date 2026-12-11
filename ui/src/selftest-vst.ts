/** Plugins VST dentro de la aplicación, con el plugin de prueba (src/PrimeCut.Vst/prueba). */
import { FLAT_SOUND } from './model/voice'
import type { VstSlot } from './model/vst'
import { platform } from './platform'
import { openCards, sleep, state, until } from './selftest-shared'
import { adopt, appendMedia, applySound, applyVst, createProject, removeSound, useStore } from './store'

export async function vstPlugins(): Promise<object> {
  const checks: Record<string, boolean | string> = {}
  const video = state().clips[0].mediaId
  const info = state().media[video].info
  await createProject('Plugins VST')
  await adopt(info)
  appendMedia(video)
  await until(() => state().clips.some((c) => c.mediaId === video), 'el video en el timeline', 20_000)
  const clip = () => state().clips[0]
  const peak = async () => (await platform.loudness(clip().mediaId, 0, 3)).peak
  useStore.setState({ selection: [clip().id] })

  const list = await platform.vstList()
  const plugin = list.plugins.find((p) => p.name === 'Prueba de Prime Cut')
  checks.found = Boolean(list.available && plugin) || `disponible ${list.available}, plugins: ${list.plugins.map((p) => p.name).join()}`
  if (!plugin) return { checks, error: 'No está el plugin de prueba: PRIMECUT_VST_DIR.' }
  const slot: VstSlot = { path: plugin.path, id: plugin.id, name: plugin.name }

  const params = await platform.vstParams({ ...slot, params: { 0: 0.5 } })
  checks.params = (params.length === 2 && params[0].title === 'Volumen' && params[0].value === 0.5) || JSON.stringify(params)

  const before = await peak()
  checks.audible = before > 0.01 || `el video de prueba no suena (${before})`
  const started = Date.now()
  checks.applied = (await applyVst([{ ...slot, params: { 0: 0.25 } }])) || `aviso: ${state().notice}`
  const seconds = Math.round((Date.now() - started) / 100) / 10
  checks.copy = (clip().mediaId !== video && clip().vst?.dry === video) || 'no quedó la copia con su original'
  const wet = await peak()
  checks.quieter = Math.abs(wet / before - 0.25) < 0.06 || `pico ${wet.toFixed(3)} de ${before.toFixed(3)}`

  const edited = await platform.vstEdit(slot)
  checks.window = (edited.window && edited.changed['0'] === 0.25 && Boolean(edited.state)) || JSON.stringify(edited)
  checks.state = Boolean(await applyVst([{ ...slot, state: edited.state ?? undefined }])) || 'no se aplicó el estado'
  checks.stateSounds = Math.abs((await peak()) / before - 0.25) < 0.06 || `con el estado de la ventana: ${(await peak()).toFixed(3)}`

  await applySound({ ...FLAT_SOUND, bass: 3 })
  checks.withEq = (clip().sound?.dry === video && clip().vst !== undefined && clip().vst?.dry !== video) || JSON.stringify({ sound: clip().sound?.dry, vst: clip().vst?.dry })
  await removeSound()
  checks.eqGone = (clip().sound === undefined && clip().vst?.dry === video) || JSON.stringify({ sound: clip().sound, vst: clip().vst?.dry })

  const outside = await platform.vstParams({ path: 'C:\\Windows\\otro.vst3', id: '00000000000000000000000000000000', name: 'ajeno' }).then(
    () => 'lo cargó',
    (e: Error) => e.message,
  )
  checks.onlyInstalled = outside.includes('ajeno') || outside

  await applyVst([])
  checks.removed = (clip().mediaId === video && clip().vst === undefined) || 'no volvió al original'

  // El panel: se añade desde la lista, se abren sus ajustes y se aplica con el botón.
  useStore.setState({ selection: [clip().id] })
  await sleep(500)
  await openCards('VST')
  const panel = () => document.querySelector<HTMLElement>('aside.inspector')!
  const select = () => panel().querySelector<HTMLSelectElement>('[aria-label="Añadir plugin"]')
  await until(() => select() !== null, 'la lista de plugins en el panel', 30_000)
  const chosen = select()!
  Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!.call(chosen, `${plugin.path}|${plugin.id}`)
  chosen.dispatchEvent(new Event('change', { bubbles: true }))
  await sleep(300)
  panel().querySelector<HTMLButtonElement>('.vst-slot button[aria-pressed]')?.click()
  await until(() => panel().querySelector('.vst-params input') !== null, 'los ajustes del plugin', 30_000)
  // Los avisos de antes se cierran para que la captura enseñe el panel.
  for (const close of document.querySelectorAll<HTMLButtonElement>('.isla-aviso button[aria-label], .notice button[aria-label], .notices button')) close.click()
  panel().querySelector('.vst')!.closest('.section')!.scrollIntoView({ block: 'start' })
  await sleep(300)
  const box = panel().getBoundingClientRect()
  checks.fits = [...panel().querySelectorAll<HTMLElement>('.vst button, .vst select, .vst input')].every((el) => el.getBoundingClientRect().right <= box.right + 1) || 'algo se sale'
  await platform.snap('vst-panel')
  const apply = [...panel().querySelectorAll<HTMLButtonElement>('.vst button')].find((b) => b.textContent === 'Aplicar')
  apply?.click()
  await until(() => clip().vst !== undefined, 'aplicar desde el panel', 60_000)
  checks.fromPanel = clip().vst?.chain[0]?.name === plugin.name

  const failed = Object.entries(checks).filter(([, value]) => value !== true)
  return { checks, seconds, ...(failed.length ? { error: failed.map(([name, value]) => `${name}: ${value}`).join(' | ') } : {}) }
}
