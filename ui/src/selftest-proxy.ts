/** Copias ligeras (proxies) dentro de la aplicación: se hacen solas, el visor las lee y al exportar manda el original. */
import { fullAssets } from './importing'
import { PRESETS } from './model/export'
import { platform } from './platform'
import { sleep, state, until } from './selftest-shared'
import { addTitle, adopt, appendMedia, createProject, exportVideo, player, useStore } from './store'

export async function proxyEditing(): Promise<object> {
  const checks: Record<string, boolean | string> = {}
  const video = state().clips[0].mediaId
  const info = () => state().media[video].info
  const seen = () => state().media[video].asset?.media.height ?? 0
  const original = info()
  await createProject('Proxies')
  await adopt(original)
  appendMedia(video)
  await until(() => state().clips.some((c) => c.mediaId === video), 'el video en el timeline', 20_000)
  const tall = info().height
  checks.big = tall > 1080 || `el video de prueba mide ${tall}: hace falta más de 1080p`
  checks.original = (!info().light && seen() === tall) || `al empezar se ve a ${seen()}`

  const started = Date.now()
  platform.proxyMode('auto')
  await until(() => info().light === true && seen() <= 540, 'la copia ligera en el visor', 120_000)
  const seconds = Math.round((Date.now() - started) / 1000)
  checks.keepsSize = info().height === tall || `la medida pasó a ${info().height}`
  checks.fullKept = Boolean(info().fullUrl) || 'no ofrece el video a su tamaño'
  useStore.setState({ section: 'media', selection: [] })
  await sleep(600)
  const bolt = document.querySelector<HTMLButtonElement>('.media-shot .tile-actions button[aria-pressed="true"]')
  bolt?.focus()
  await sleep(400)
  const shot = bolt?.closest('.media-shot')?.getBoundingClientRect()
  const buttons = [...(bolt?.parentElement?.querySelectorAll('button') ?? [])].map((b) => b.getBoundingClientRect())
  checks.buttonsFit = Boolean(shot && buttons.every((b) => b.left >= shot.left - 1 && b.right <= shot.right + 1 && b.bottom <= shot.bottom + 1)) || 'los botones se salen de la miniatura'
  await platform.snap('proxy-medios')
  bolt?.blur()
  const full = await fullAssets()
  checks.fullAssets = full.get(video)?.media.height === tall || `al exportar se abriría a ${full.get(video)?.media.height}`

  // Con tres textos encima, los cuadros los compone la interfaz: tienen que salir del original.
  for (const at of [0.5, 1.5, 2.5]) {
    player.seek(at)
    await sleep(300)
    addTitle()
    await sleep(300)
  }
  const made = await exportVideo({ ...PRESETS.find((p) => p.id === 'youtube')!.settings, width: 0, height: 0, name: 'proxy' })
  checks.exported = Boolean(made) || `aviso: ${state().notice}`

  platform.proxyMedia(video, false)
  await until(() => !info().light && seen() === tall, 'la vuelta al original', 30_000)
  checks.removed = true
  platform.proxyMedia(video, true)
  await until(() => info().light === true && seen() <= 540, 'la copia otra vez', 30_000)
  checks.again = true
  platform.proxyMode('off')

  const failed = Object.entries(checks).filter(([, value]) => value !== true)
  return { checks, seconds, file: made?.path, detail: made?.detail, ...(failed.length ? { error: failed.map(([name, value]) => `${name}: ${value}`).join(' | ') } : {}) }
}
