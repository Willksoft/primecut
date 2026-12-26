/** Las pruebas de rendimiento, cola, voz, inicio y la vista previa de un guion. Parte de la autoprueba de la aplicación (selftest.ts, que las llama). */
import { isBlank } from './model/background'
import { audioStats } from './media/readers'
import { pictureTrack, soundTracks, type Placed } from './model/connected'
import { newClip, type Clip } from './model/timeline'
import { platform } from './platform'
import type {} from './model/connected'
import { isBase } from './model/gaps'
import {
  addImported,
  addMarker,
  addTitle,
  exportVideo,
  goHome,
  player,
  queueExport,
  runQueue,
  transcribe,
  subtitles,
  useStore } from './store'
import { commands } from './commands'

import { sleep, state, until } from './selftest-shared'
import { describe } from './selftest-editing'

/** Un video largo: cuánto tarda cortar y exportar de las tres formas. */
export async function perf() {
  const checks: Record<string, boolean | string> = {}
  const total = state().media[state().order[0]].info.duration
  // Veinte cortes repartidos: se quitan 20 s de cada medio minuto.
  let slowest = 0
  const cut = (run: () => void) => {
    const before = performance.now()
    run()
    slowest = Math.max(slowest, performance.now() - before)
  }
  for (let n = 19; n >= 0; n--) {
    const at = (total / 20) * n + 5
    player.seek(at)
    await sleep(40)
    cut(commands.split)
    player.seek(at + total / 60)
    await sleep(40)
    cut(commands.split)
    const doomed = state().clips.find((_, i) => Math.abs(state().clips.slice(0, i).reduce((s, c) => s + c.to - c.from, 0) - at) < 0.2)
    if (doomed) {
      useStore.setState({ selection: [doomed.id] })
      cut(commands.deleteSelection)
    }
  }
  const kept = state().clips.reduce((sum, c) => sum + c.to - c.from, 0)

  player.seek(0)
  await sleep(800)
  const before = { ...player.stats }
  commands.togglePlay()
  await sleep(6000)
  commands.togglePlay()
  const playback = {
    drawn: player.stats.drawn - before.drawn,
    dropped: player.stats.dropped - before.dropped,
    stalls: player.stats.stalls - before.stalls,
  }

  const times: Record<string, number | string> = {}
  for (const mode of ['instant', 'smart', 'full'] as const) {
    useStore.setState({ notice: null })
    const began = performance.now()
    await exportVideo({ ...state().settings, mode, format: 'mp4', codec: 'h264', quality: 'high', width: 0, height: 0, fps: 0, range: false })
    times[mode] = String(state().notice).includes('exportado') ? Math.round((performance.now() - began) / 100) / 10 : String(state().notice)
    checks[`exportar ${mode}`] = typeof times[mode] === 'number' || String(times[mode])
  }
  return { checks, original: total, kept, clips: state().clips.length, slowestCutMs: Math.round(slowest), playback, seconds: times }
}

/** Deja dos trabajos en la cola y se cierra. */
export async function queueSave() {
  const checks: Record<string, boolean | string> = {}
  await until(() => state().clips.length === 1, 'que entre al timeline')
  const a = state().order[0]
  useStore.setState({ clips: [newClip(a, 3)], items: [] })
  await sleep(300)
  player.seek(1)
  await sleep(300)
  addMarker()
  addTitle()
  await sleep(500)
  const options = { ...state().settings, mode: 'full' as const, width: 0, height: 0, range: false }
  await queueExport({ ...options, format: 'mkv', codec: 'h264', name: 'uno' })
  useStore.setState({ clips: [newClip(a, 2)], items: [] })
  await sleep(300)
  await queueExport({ ...options, format: 'webm', codec: 'vp9', name: 'dos' })
  const saved = localStorage.getItem('queue') ?? ''
  checks['dos trabajos guardados'] = state().queue.length === 2 || `${state().queue.length}: ${state().notice}`
  checks['se guardan con la ruta del archivo'] = saved.includes('a.mp4') && !/"media":"m\d/.test(saved)
  checks['sin imágenes dentro'] = saved.length < 20_000 || `${saved.length}`
  return { checks }
}

/** Otra sesión: la cola sigue ahí aunque el video ya no esté importado. */
export async function queueRun() {
  const checks: Record<string, boolean | string> = {}
  checks['la cola sigue al volver a abrir'] = state().queue.length === 2 || `${state().queue.length}`
  useStore.setState({ notice: null })
  await runQueue()
  checks['se exporta entera'] = (state().queue.length === 0 && String(state().notice).startsWith('Cola terminada')) || String(state().notice)
  checks['y deja de estar guardada'] = localStorage.getItem('queue') === null
  return { checks }
}

/** charla.mp4: tres frases en español separadas por silencios. */
export async function speech() {
  const checks: Record<string, boolean | string> = {}
  await until(() => state().clips.length === 1, 'que entre al timeline')
  useStore.setState({ dialog: 'subtitles' })
  await sleep(1200)
  const start = document.querySelector<HTMLButtonElement>('.sheet button[type=submit]')
  checks['con el modelo, la ventana deja escribirlos'] = start?.disabled === false
  useStore.setState({ dialog: null, notice: null })
  const began = performance.now()
  await transcribe('es')
  const seconds = Math.round((performance.now() - began) / 100) / 10
  checks['salen subtítulos'] = subtitles().length >= 3 || String(state().notice)
  return { checks, seconds, duration: player.duration, subtitles: subtitles() }
}

export async function home() {
  const checks: Record<string, boolean | string> = {}
  // La pantalla de inicio se carga aparte: se espera a que el botón esté antes de pulsarlo.
  const click = async (selector: string) => {
    await until(() => document.querySelector(selector) !== null, `«${selector}» en la pantalla «${state().screen}»`, 10_000)
    document.querySelector<HTMLElement>(selector)!.click()
  }
  const names = () => [...document.querySelectorAll('.project strong')].map((e) => e.textContent)
  const submit = async (name: string) => {
    await until(() => document.querySelector('#project-name') !== null, 'el diálogo del nombre', 30_000)
    const input = document.querySelector<HTMLInputElement>('#project-name')!
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, name)
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await sleep(100)
    await click('.sheet button[type=submit]')
  }
  // Los proyectos de pruebas anteriores se quitan.
  for (const old of await platform.projects()) await platform.deleteProject(old.id)

  await until(() => state().clips.length === 1, 'que entre al timeline')
  const path = state().media[state().clips[0].mediaId].info
  await goHome()
  checks['inicio sin proyectos'] = state().screen === 'home' && names().length === 0

  await click('.new-project')
  await submit('Mi viaje')
  await until(() => state().screen === 'editor' && state().projectId !== null, 'entrar al proyecto', 10_000)
  // Un proyecto nuevo trae solo su fondo por defecto: está en blanco.
  checks['proyecto nuevo con nombre'] = (state().project === 'Mi viaje' && isBlank(state().clips, state().items)) || `${state().project} · ${describe(state().clips).join()}`

  const found = await platform.resolve([path.path])
  addImported(found[0]!)
  await until(() => state().clips.some((c) => !isBase(c)), 'añadir el video', 60_000)
  player.seek(5.0001)
  await sleep(900)
  await goHome()
  const [saved] = state().projects
  checks['se guarda solo con miniatura y duración'] =
    (saved?.name === 'Mi viaje' && Math.abs(saved.duration - 40) < 0.1 && Boolean(saved.thumbnail)) || JSON.stringify(saved)
  checks['aparece en el inicio'] = names().join() === 'Mi viaje' && document.querySelector('.hero h2')?.textContent === 'Mi viaje'

  // Todo lo de un video está en sus tres puntos.
  const option = async (name: string, label: string) => {
    await click(`[aria-label="Opciones de ${name}"]`)
    const item = [...document.querySelectorAll<HTMLButtonElement>('.menu-list [role="menuitem"]')].find((b) => b.textContent?.trim() === label)
    if (!item) throw new Error(`el menú de «${name}» no tiene «${label}»`)
    item.click()
  }
  await click('[aria-label="Opciones de Mi viaje"]')
  await sleep(200)
  await platform.snap('inicio-menu')
  await click('[aria-label="Opciones de Mi viaje"]')
  await option('Mi viaje', 'Cambiar nombre')
  await submit('Viaje a la costa')
  await until(() => names().includes('Viaje a la costa'), 'renombrar', 10_000)
  checks['renombrar'] = names().join() === 'Viaje a la costa'

  await option('Viaje a la costa', 'Duplicar')
  await until(() => names().length === 2, 'duplicar', 10_000)
  checks['duplicar proyecto'] = names().includes('Viaje a la costa (copia)')

  await click('[aria-label="Abrir Viaje a la costa"]')
  await until(() => state().screen === 'editor' && state().clips.some((c) => !isBase(c)), 'abrir', 90_000)
  checks['abrir recupera los cortes'] = (describe(state().clips).join() === '0:0-40' && state().project === 'Viaje a la costa') || `${state().project} · ${describe(state().clips).join()}`

  await goHome()
  await option('Viaje a la costa (copia)', 'Borrar')
  await until(() => document.querySelector('.confirm .primary.danger') !== null, 'la confirmación', 5000)
  await click('.confirm .primary.danger')
  await until(() => names().length === 1, 'borrar', 10_000)
  checks['borrar con confirmación'] = names().join() === 'Viaje a la costa'
  await sleep(300)
  return { checks }
}

/** Escucha lo que suena y lo deja pasar. */
const LISTENER = `
registerProcessor('onsets', class extends AudioWorkletProcessor {
  last = -1e9
  process(inputs) {
    const input = inputs[0][0]
    if (input) for (let i = 0; i < input.length; i++) {
      if (Math.abs(input[i]) < 0.18) continue
      if (currentFrame + i - this.last > sampleRate / 4) this.port.postMessage((currentFrame + i) / sampleRate)
      this.last = currentFrame + i
    }
    return true
  }
})`

export async function preview(script: string) {
  const order = state().order
  const clips: Clip[] = script.split(',').map((part) => {
    const [range, volume] = part.split('@')
    const [index, span] = range.split(':')
    const [from, to] = span.split('-').map(Number)
    return { ...newClip(order[Number(index)], to), from, volume: volume === undefined ? 1 : Number(volume) }
  })
  return play(() => useStore.setState({ clips, items: [], selection: [] }))
}

/** Reproduce el timeline entero comprobando cada cuadro pintado y cada pitido. */
export async function play(prepare: () => void) {
  await sleep(800) // que terminen las cargas de la interfaz
  const context = player.audioContext
  await context.audioWorklet.addModule(URL.createObjectURL(new Blob([LISTENER], { type: 'text/javascript' })))
  const listener = new AudioWorkletNode(context, 'onsets')
  const heard: number[] = []
  listener.port.onmessage = (e) => heard.push(e.data)
  listener.connect(context.destination)
  player.output = listener
  prepare()
  await sleep(500)

  const canvas = document.querySelector<HTMLCanvasElement>('.stage canvas')!
  const g = canvas.getContext('2d')!
  const barcode = () => {
    const scale = canvas.width / 1920
    let value = 0
    for (let bit = 0; bit < 12; bit++) {
      const [r] = g.getImageData(Math.round((80 + bit * 100) * scale), Math.round(80 * scale), 1, 1).data
      if (r > 128) value |= 1 << bit
    }
    return value
  }

  const { clips, items } = state()
  const picture = pictureTrack(clips, items)
  const mixed = soundTracks(clips, items)
  const sound = [...mixed.main, ...mixed.extra]
  const total = picture.reduce((sum, p) => sum + p.to - p.from, 0)
  const fpsOf = (p: Placed) => {
    const { info, asset } = state().media[p.mediaId]
    const { video, duration } = asset!.media
    // Media de todo el archivo: en MKV los tiempos van redondeados a milisegundos.
    return info.name.startsWith('vfr') ? 30 : video.length / duration
  }
  /** Número que debe leerse en un instante del timeline ("other" empieza en 2048). */
  const expected = (at: number) => {
    let i = picture.length - 1
    while (i > 0 && at < picture[i].at - 0.001) i--
    const offset = state().media[picture[i].mediaId].info.name.startsWith('other') ? 2048 : 0
    return offset + Math.round((picture[i].from + at - picture[i].at) * fpsOf(picture[i]))
  }

  const shown = new Set<number>()
  const wrong: { at: number; got: number; want: number }[] = []
  let maxLag = 0
  let drawn = 0
  player.onDraw = (at) => {
    drawn++
    const got = barcode()
    const want = expected(at)
    shown.add(want)
    if (got !== want) wrong.push({ at, got, want })
    if (player.playing) maxLag = Math.max(maxLag, player.time - at)
  }

  const seeks: [number, boolean][] = []
  for (const time of [total * 0.7, total * 0.2, 0]) {
    const fps = fpsOf(picture[0])
    const target = Math.round(time * fps) / fps + 0.0001
    const before = performance.now()
    const count = drawn
    player.seek(target)
    await until(() => drawn > count, `saltar a ${target}`, 10_000)
    seeks.push([Math.round(performance.now() - before), barcode() === expected(target)])
  }
  await sleep(500)
  shown.clear()
  wrong.length = 0
  player.stats = { drawn: 0, dropped: 0, stalls: 0 }

  let ticks = 0
  let longest = 0
  let previousTick = performance.now()
  const count = () => {
    const now = performance.now()
    longest = Math.max(longest, now - previousTick)
    previousTick = now
    ticks++
    if (player.playing || ticks < 30) requestAnimationFrame(count)
  }
  requestAnimationFrame(count)
  const pressed = performance.now()
  await player.play()
  const startMs = Math.round(performance.now() - pressed)
  const playStarted = performance.now()
  // Dónde debe oírse cada pitido, en el reloj de audio.
  const beeps: number[] = []
  for (const p of sound) {
    if (p.volume === 0) continue
    for (let second = Math.ceil(p.from + 0.03); second < p.to - 0.03; second++)
      beeps.push(player.clockAt(p.at + second - p.from))
  }

  // Pitidos que pueden sonar, incluidos los pegados a un borde (se calcula mientras aún reproduce).
  const possible: number[] = []
  for (const p of sound) {
    if (p.volume === 0) continue
    for (let second = Math.ceil(p.from - 0.05); second < p.to + 0.01; second++)
      possible.push(player.clockAt(p.at + second - p.from))
  }

  await until(() => !player.playing, 'terminar de reproducir', total * 3000)
  const wallSeconds = (performance.now() - playStarted) / 1000
  await sleep(200)

  const errors = beeps.map((b) => Math.min(...heard.map((h) => Math.abs(h - b)), 99))
  return {
    lateAudio: { ...audioStats },
    missingBeeps: beeps.flatMap((b, i) => (errors[i] > 0.05 ? [+(b - beeps[0]).toFixed(2)] : [])),
    startMs,
    timelineSeconds: +total.toFixed(2),
    wallSeconds: +wallSeconds.toFixed(2),
    paintsPerSecond: Math.round(ticks / wallSeconds),
    longestPauseMs: Math.round(longest),
    visibility: document.visibilityState,
    framesShown: shown.size,
    wrongFrames: wrong.length,
    wrongSample: wrong.slice(0, 5),
    dropped: player.stats.dropped,
    stalls: player.stats.stalls,
    maxVideoLagMs: Math.round(maxLag * 1000),
    beepsExpected: beeps.length,
    beepsMissing: errors.filter((e) => e > 0.05).length,
    unexpectedSounds: heard.filter((h) => possible.every((b) => Math.abs(h - b) > 0.1)).length,
    seeks,
  }
}
