/** Las pruebas de sonido, acabado y ajustes varios. Parte de la autoprueba de la aplicación (selftest.ts, que las llama). */
import { newClip } from './model/timeline'
import { platform } from './platform'
import type {} from './model/connected'
import { resetKeys, useKeys } from './shortcuts'
import { setTheme } from './theme'
import {
  addMarker,
  addTitle,
  renameMarker,
  startVoiceover,
  stopVoiceover,
  connectMedia,
  exportVideo,
  player,
  queueExport,
  runQueue,
  useStore } from './store'
import { commands } from './commands'
import { timelineView } from './timelineView'

import { sleep, state, until, openCards } from './selftest-shared'

/** quiet.mp4 y loud.mp4 (tono flojo y fuerte, 8 s) y ruido.wav (tono con soplido). */
export async function sound() {
  const checks: Record<string, boolean | string> = {}
  const button = async (label: string) => {
    const found = [...document.querySelectorAll<HTMLButtonElement>('.inspector button')].find((e) => e.textContent!.includes(label))
    if (!found) throw new Error(`no está el botón «${label}»`)
    found.click()
    await sleep(300)
  }
  await until(() => state().clips.length >= 2, 'que entren al timeline')
  await sleep(800)
  const [quiet, loud, noisy] = state().order
  const first = newClip(quiet, 8)
  const second = newClip(loud, 8)
  useStore.setState({ clips: [first, second], items: [], selection: [first.id, second.id], past: [], future: [] })
  await sleep(300)

  // Las ondas de la biblioteca: 85 barras con su duración, y la segunda vez desde la caché.
  const library = (await platform.soundLibrary()).sounds
  const probe = library.slice(0, 3).map((sound) => sound.path)
  const firstStart = performance.now()
  const firstPeaks = await platform.soundPeaks(probe)
  const firstMs = performance.now() - firstStart
  checks['las ondas de la biblioteca son 85 barras con su duración'] =
    (probe.length > 0 &&
      firstPeaks.length === probe.length &&
      firstPeaks.every((peak) => atob(peak.peaks).length === 85 && peak.seconds > 0)) ||
    `${firstPeaks.length}/${probe.length}`
  const secondStart = performance.now()
  const secondPeaks = await platform.soundPeaks(probe)
  const secondMs = performance.now() - secondStart
  checks['la segunda petición de ondas sale de la caché'] =
    (secondPeaks.length === probe.length && (firstMs < 40 || secondMs * 4 < firstMs)) ||
    `primera ${Math.round(firstMs)} ms, segunda ${Math.round(secondMs)} ms`

  useStore.setState({ notice: null })
  await openCards('Mejorar')
  await button('Igualar volumen')
  await until(() => state().notice?.startsWith('Volumen igualado') === true, 'medir', 60_000)
  const [a, b] = state().clips
  checks['iguala: sube el flojo y baja el fuerte'] = (a.volume > 1.3 && b.volume < 0.8) || `${a.volume} ${b.volume}`

  useStore.setState({ selection: [first.id] })
  player.seek(2)
  await sleep(400)
  await openCards('Volumen')
  await button('Punto de volumen')
  const timeline = document.querySelector<HTMLCanvasElement>('.timeline canvas')!
  const box = timeline.getBoundingClientRect()
  const row = document.querySelector('[aria-label="Silenciar Principal"]')!.parentElement!.getBoundingClientRect()
  const send = (type: string, time: number, y: number) =>
    timeline.dispatchEvent(
      new PointerEvent(type, { clientX: box.left + timelineView.x(time), clientY: y, button: 0, pointerId: 1, altKey: true, bubbles: true }),
    )
  timelineView.fit()
  await sleep(300)
  send('pointerdown', 4, row.bottom - 3)
  send('pointerup', 4, row.bottom - 3)
  await sleep(300)
  const points = state().clips[0].points ?? []
  checks['puntos de volumen con el botón y con Alt+clic'] =
    (points.length === 2 && Math.abs(points[0][0] - 2) < 0.1 && Math.abs(points[1][0] - 4) < 0.1 && points[1][1] < 0.1) ||
    JSON.stringify(points)

  player.seek(9)
  await sleep(400)
  await player.play()
  await sleep(1200)
  const samples = new Float32Array(1024)
  player.meter!.getFloatTimeDomainData(samples)
  const peak = samples.reduce((max, v) => Math.max(max, Math.abs(v)), 0)
  const meter = document.querySelector<HTMLCanvasElement>('.viewer .meter')!
  const painted = meter.getContext('2d')!.getImageData(3, meter.height - 3, 1, 1).data[3] > 0
  player.pause()
  checks['el medidor muestra lo que suena'] = (peak > 0.02 && painted) || `pico ${peak}, pintado ${painted}`

  // "Micrófono" de mentira: un tono de 1000 Hz.
  player.seek(10)
  await sleep(300)
  const context = new AudioContext()
  const oscillator = new OscillatorNode(context, { frequency: 1000 })
  const destination = context.createMediaStreamDestination()
  oscillator.connect(new GainNode(context, { gain: 0.3 })).connect(destination)
  oscillator.start()
  await context.resume()
  useStore.setState({ notice: null })
  await startVoiceover(async () => destination.stream)
  await sleep(2500)
  checks['mientras graba se ve el video'] = state().recording && player.playing
  stopVoiceover()
  await until(() => state().items.length === 1, 'guardar la voz', 30_000)
  const [voice] = state().items
  checks['la voz en off queda en el cursor'] =
    (voice.lane === -1 && Math.abs(voice.at - 10) < 0.1 && voice.to > 1.5 && !voice.duck) || JSON.stringify(voice)

  useStore.setState({ notice: null })
  await exportVideo({ ...state().settings, mode: 'full', format: 'mp4', codec: 'h264', width: 0, height: 0 })
  checks['exportar'] = state().notice?.includes('exportado') || String(state().notice)

  const hiss = { ...newClip(quiet, 4) }
  useStore.setState({ clips: [hiss], items: [], selection: [] })
  connectMedia(noisy, 0)
  await sleep(300)
  useStore.setState({ selection: [state().items[0].id], notice: null })
  await sleep(300)
  await openCards('Mejorar')
  await button('Reducir ruido')
  await until(() => state().notice?.startsWith('Ruido reducido') === true, 'reducir el ruido', 60_000)
  checks['reducir ruido cambia el clip por la copia limpia'] = state().items[0].mediaId !== noisy
  return { checks, volumes: [a.volume, b.volume] }
}

/** solido.mp4 (azul grisáceo), a.mp4 (rojo y verde) y hdr.mp4 (naranja en HDR). */
export async function finish() {
  const checks: Record<string, boolean | string> = {}
  const pixel = () => {
    const c = document.querySelector<HTMLCanvasElement>('.stage canvas')!
    return [...c.getContext('2d')!.getImageData(c.width / 2, c.height / 2, 1, 1).data.slice(0, 3)]
  }
  const see = async (time: number) => {
    player.seek(time)
    await sleep(800)
  }
  const only = (media: string, seconds: number) =>
    useStore.setState({ clips: [newClip(media, seconds)], items: [], selection: [], markIn: null, markOut: null, past: [], future: [] })
  const done = async (what: string, settings: Partial<ReturnType<typeof state>['settings']>) => {
    useStore.setState({ notice: null })
    await exportVideo({ ...state().settings, mode: 'full', codec: 'h264', width: 0, height: 0, range: false, ...settings })
    checks[what] = state().notice?.includes('exportado') || String(state().notice)
  }

  await until(() => state().clips.length >= 3, 'que entren al timeline')
  await sleep(1000)
  const [solid, a, hdr] = state().order

  only(solid, 4)
  await see(1)
  const before = pixel()
  const id = new Set([state().clips[0].id])
  commands.setColor(id, { exposure: 0.3, contrast: 0.5, saturation: -0.5, temperature: 0.6 })
  await see(1.1)
  const after = pixel()
  checks['el color cambia la vista previa'] = after.some((v, i) => Math.abs(v - before[i]) > 25) || `${before} → ${after}`
  await done('exportar con color', { format: 'mp4' })

  only(a, 10)
  useStore.setState({ markIn: 4, markOut: 7 })
  await done('exportar solo el tramo marcado', { format: 'mov', range: true })

  only(a, 2)
  await sleep(300)
  await queueExport({ ...state().settings, mode: 'full', format: 'mkv', codec: 'h264', width: 0, height: 0, range: false, name: 'uno' })
  only(a, 3)
  await sleep(300)
  await queueExport({ ...state().settings, mode: 'full', format: 'webm', codec: 'vp9', width: 0, height: 0, range: false, name: 'dos' })
  checks['dos trabajos en la cola'] = state().queue.length === 2 || `${state().queue.length}: ${state().notice}`
  useStore.setState({ dialog: 'export' })
  await sleep(400)
  checks['la ventana de exportar enseña la cola'] = document.querySelectorAll('.queue li').length === 2
  useStore.setState({ dialog: null })
  await runQueue()
  checks['la cola se exporta entera'] = (state().queue.length === 0 && state().notice!.startsWith('Cola terminada')) || String(state().notice)

  only(hdr, 4)
  await see(1)
  const shown = pixel()
  // Sin convertir, un naranja HDR se ve apagado y grisáceo.
  checks['el HDR se ve con color'] = (shown[0] - shown[2] > 60 && shown[0] > shown[1]) || String(shown)
  await done('exportar HDR', { format: 'avi', codec: 'mpeg4' })
  return { checks, color: after, hdr: shown }
}

/** a.mp4: tema claro, atajos cambiados, letras de los títulos y capítulos. */
export async function more() {
  const checks: Record<string, boolean | string> = {}
  const press = async (key: string, target: EventTarget = window) => {
    target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
    await sleep(60)
  }
  const find = (label: string) => document.querySelector<HTMLElement>(`[aria-label="${label}"]`)!
  await until(() => state().clips.length === 1, 'que entre al timeline')
  await sleep(800)

  const timeline = document.querySelector<HTMLCanvasElement>('.timeline canvas')!
  const gutter = () => Array.from(timeline.getContext('2d')!.getImageData(4, 4, 1, 1).data.slice(0, 3)).join()
  const background = () => getComputedStyle(document.body).backgroundColor
  setTheme('light')
  await sleep(400)
  checks['tema claro: la página'] = background() === 'rgb(245, 245, 247)' || background()
  checks['tema claro: el timeline'] = gutter() === '255,255,255' || gutter()
  checks['el tema se recuerda'] = localStorage.getItem('theme') === 'light'
  useStore.setState({ selection: [state().clips[0].id] })
  await sleep(500)
  await platform.shot('claro')
  useStore.setState({ selection: [] })
  setTheme('dark')
  await sleep(400)
  checks['vuelta al oscuro'] = (background() === 'rgb(15, 15, 17)' && gutter() === '24,24,27') || `${background()} ${gutter()}`

  // a.mp4 suena a 300 Hz: al doble de velocidad debe seguir sonando a 300.
  const heard = async (speed: number) => {
    commands.setSpeed(new Set([state().clips[0].id]), speed)
    await sleep(500)
    player.seek(0)
    await sleep(500)
    commands.togglePlay()
    await sleep(1800)
    const analyser = player.meter!
    analyser.fftSize = 8192
    await sleep(400)
    const levels = new Float32Array(analyser.frequencyBinCount)
    analyser.getFloatFrequencyData(levels)
    commands.togglePlay()
    analyser.fftSize = 1024
    const best = levels.indexOf(Math.max(...levels))
    return Math.round((best * player.audioContext.sampleRate) / 8192)
  }
  for (const speed of [1, 2, 0.5]) {
    const hertz = await heard(speed)
    checks[`el tono a ${speed}× se conserva`] = Math.abs(hertz - 300) < 12 || `${hertz} Hz`
  }
  commands.setSpeed(new Set([state().clips[0].id]), 1)
  await sleep(400)

  find('Configuración').click()
  await sleep(200)
  const tab = (name: string) => [...document.querySelectorAll<HTMLButtonElement>('.settings nav button')].find((b) => b.textContent === name)!
  tab('Apariencia').click()
  await sleep(300)
  await platform.shot('ajustes')
  setTheme('light')
  await sleep(400)
  await platform.shot('ajustesclaro')
  setTheme('dark')
  await sleep(200)
  tab('Atajos').click()
  await sleep(200)
  find('Cambiar la tecla de: Silenciar').click()
  await sleep(100)
  await press('u', find('Cambiar la tecla de: Silenciar'))
  find('Cambiar la tecla de: Dividir en el cursor').click()
  await sleep(100)
  await press('Escape', find('Cambiar la tecla de: Dividir en el cursor'))
  const dialog = document.querySelector<HTMLDialogElement>('dialog.help')!
  checks['Esc cancela sin cerrar'] = dialog.open && !useKeys.getState().overrides['Dividir en el cursor']
  find('Cambiar la tecla de: Dividir en el cursor').click()
  await sleep(100)
  await press('y', find('Cambiar la tecla de: Dividir en el cursor'))
  dialog.close()
  await sleep(200)
  checks['la barra enseña la tecla nueva'] = document.querySelector('[aria-label="Dividir en el cursor (Y)"]') !== null
  useStore.setState({ selection: [state().clips[0].id] })
  await press('m')
  const before = state().clips[0].muted
  await press('u')
  checks['la tecla nueva funciona y la vieja no'] = (!before && state().clips[0].muted) || `${before} ${state().clips[0].muted}`
  await press('u')
  player.seek(5)
  await sleep(300)
  await press('y')
  checks['dividir con la tecla nueva'] = state().clips.length === 2 || `${state().clips.length}`
  checks['los cambios se guardan'] = (localStorage.getItem('shortcuts') ?? '').includes('Silenciar')
  resetKeys()
  checks['restablecer'] = localStorage.getItem('shortcuts') === null

  player.seek(1)
  await sleep(300)
  addTitle()
  await sleep(500)
  const ids = new Set(state().selection)
  const picture = () => {
    const c = document.querySelector<HTMLCanvasElement>('.stage canvas')!
    const copy = new OffscreenCanvas(c.width, c.height).getContext('2d')!
    copy.drawImage(c, 0, 0)
    return Array.from(copy.getImageData(0, 0, c.width, c.height).data)
  }
  const changed = (a: number[], b: number[]) => a.filter((v, i) => Math.abs(v - b[i]) > 40).length
  commands.setTitle(ids, { text: 'Prime Cut Pro 123', size: 0.14 })
  await sleep(700)
  const plain = picture()
  commands.setTitle(ids, { font: 'georgia' })
  await sleep(700)
  const serif = picture()
  checks['cambiar la letra cambia la imagen'] = changed(plain, serif) > 500 || `${changed(plain, serif)}`
  commands.setTitle(ids, { font: 'inter' })
  await sleep(700)
  checks['volver a Inter'] = changed(plain, picture()) < 500 || `${changed(plain, picture())}`
  useStore.setState({ items: [], selection: [] })

  for (const at of [2, 6]) {
    player.seek(at)
    await sleep(300)
    addMarker()
    await sleep(100)
  }
  renameMarker(state().markers[0].id, 'Intro = parte #1; fin\\')
  useStore.setState({ dialog: 'export' })
  await sleep(400)
  checks['la ventana ofrece capítulos'] = [...document.querySelectorAll('.export-extra label')].some((l) => l.textContent?.includes('capítulos'))
  await platform.shot('exportar')
  setTheme('light')
  await sleep(400)
  await platform.shot('exportarclaro')
  useStore.setState({ dialog: null })
  setTheme('dark')
  await sleep(200)
  useStore.setState({ screen: 'home' })
  await sleep(400)
  await platform.shot('inicio')
  setTheme('light')
  await sleep(400)
  await platform.shot('inicioclaro')
  setTheme('dark')
  useStore.setState({ screen: 'editor' })
  await sleep(400)
  const write = async (what: string, settings: Partial<ReturnType<typeof state>['settings']>) => {
    useStore.setState({ notice: null })
    await exportVideo({ ...state().settings, width: 0, height: 0, range: false, ...settings })
    checks[what] = state().notice?.includes('exportado') || String(state().notice)
  }
  await write('exportar sin recodificar con capítulos', { mode: 'smart', format: 'mp4', codec: 'h264' })
  await write('exportar HEVC con capítulos', { mode: 'full', format: 'mov', codec: 'hevc' })
  return { checks }
}
