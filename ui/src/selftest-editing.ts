/** Las pruebas de edición: teclado, pistas, herramientas, fotogramas, texto y montaje. Parte de la autoprueba de la aplicación (selftest.ts, que las llama). */
import { isBlank } from './model/background'
import { newClip, type Clip } from './model/timeline'
import type {} from './model/connected'
import { isBase } from './model/gaps'
import {
  addTitle,
  appendMedia,
  setMarks,
  commit,
  connectMedia,
  currentSound,
  exportVideo,
  newProject,
  openProject,
  player,
  relocate,
  saveProject,
  saveSubtitles,
  setSubtitles,
  subtitles,
  useStore } from './store'
import { commands } from './commands'
import { valueAt } from './model/audio'
import { timelineView } from './timelineView'
import { parseSrt } from './model/srt'

import { sleep, state, until } from './selftest-shared'
import { play } from './selftest-rest'

export const describe = (clips: Clip[]) =>
  clips.map((c) => {
    const index = state().order.indexOf(c.mediaId)
    const volume = c.muted ? 0 : c.volume
    return `${index}:${+c.from.toFixed(4)}-${+c.to.toFixed(4)}${volume === 1 ? '' : `@${volume}`}`
  })

export async function editByKeyboard() {
  const checks: Record<string, boolean | string> = {}
  const press = async (key: string, modifiers: { ctrl?: boolean; shift?: boolean } = {}, times = 1) => {
    for (let i = 0; i < times; i++) {
      window.dispatchEvent(
        new KeyboardEvent('keydown', { key, ctrlKey: modifiers.ctrl, shiftKey: modifiers.shift, bubbles: true }),
      )
      await sleep(30)
    }
  }
  const forwardSeconds = (n: number) => press('ArrowRight', { shift: true }, n * 3)
  const expectClips = (name: string, ...clips: string[]) => {
    const got = describe(state().clips).join(' ')
    checks[name] = got === clips.join(' ') || `esperado [${clips.join(' ')}] obtenido [${got}]`
  }

  await until(() => state().clips.length === state().order.length, 'que entren al timeline')
  expectClips('importar en orden', '0:0-40', '1:0-40')
  await press('Home')

  await forwardSeconds(2)
  await press('s')
  await forwardSeconds(2)
  await press('s')
  expectClips('dividir (S)', '0:0-2', '0:2-4', '0:4-40', '1:0-40')

  await press('ArrowUp')
  checks['corte anterior (↑)'] = Math.abs(player.time - 2) < 0.01 || `cursor en ${player.time}`
  await press('Delete')
  expectClips('borrar cerrando hueco (Supr)', '0:0-2', '0:4-40', '1:0-40')

  await forwardSeconds(1)
  await press('q')
  expectClips('recortar inicio (Q)', '0:0-2', '0:5-40', '1:0-40')
  await forwardSeconds(3)
  await press('w')
  expectClips('recortar final (W)', '0:0-2', '0:5-8', '1:0-40')

  await forwardSeconds(5)
  await press('i')
  await press('End')
  await press('o')
  await press('Delete')
  expectClips('marcas I / O y borrar', '0:0-2', '0:5-8', '1:0-5')

  await press('z', { ctrl: true })
  expectClips('deshacer', '0:0-2', '0:5-8', '1:0-40')
  await press('Z', { ctrl: true, shift: true })
  expectClips('rehacer', '0:0-2', '0:5-8', '1:0-5')

  await press('Escape')
  await press('Home')
  await press('d', { ctrl: true })
  expectClips('duplicar', '0:0-2', '0:0-2', '0:5-8', '1:0-5')
  await press('z', { ctrl: true })

  await press('Escape')
  await press('Home')
  await press('c', { ctrl: true })
  await press('End')
  await press('v', { ctrl: true })
  expectClips('copiar y pegar', '0:0-2', '0:5-8', '1:0-5', '0:0-2')
  await press('m')
  expectClips('silenciar (M)', '0:0-2', '0:5-8', '1:0-5', '0:0-2@0')

  await press('Home')
  await press('ArrowRight')
  checks['un cuadro adelante'] = Math.abs(player.time - 1 / 30) < 0.002 || `cursor en ${player.time}`
  await press('ArrowLeft')
  checks['un cuadro atrás'] = player.time < 0.002 || `cursor en ${player.time}`

  await press('l')
  await until(() => player.playing, 'reproducir con L', 5000)
  await sleep(700)
  checks['L reproduce'] = player.time > 0.3 || `cursor en ${player.time}`
  await press('l')
  await until(() => player.playing && player.rate === 2, 'doble velocidad', 5000)
  checks['L dos veces va a 2x'] = true
  await press('k')
  checks['K para'] = !player.playing
  await press('End')
  await sleep(300)
  await press('j')
  await sleep(1200)
  checks['J retrocede'] = (player.rate < 0 && player.time < player.duration - 0.5) || `cursor en ${player.time}`
  await press('k')

  await until(() => state().order.every((id) => state().media[id].peaks), 'las formas de onda')
  checks['forma de onda'] = true

  // Proyecto: guardar y volver a abrir lo mismo.
  const hadVideo = state().clips.some((c) => !isBase(c))
  const before = describe(state().clips)
  await saveProject()
  await newProject()
  checks['proyecto nuevo vacía'] = isBlank(state().clips, state().items) && state().order.length === 0
  await openProject()
  await until(() => state().clips.length === before.length && (!hadVideo || state().clips.some((c) => !isBase(c))) && state().order.every((id) => state().media[id].peaks), 'abrir el proyecto')
  checks['guardar y abrir proyecto'] = describe(state().clips).join(' ') === before.join(' ') || describe(state().clips).join(' ')

  useStore.setState({ notice: null })
  await press('e', { ctrl: true })
  await until(() => document.querySelector('.sheet') !== null, 'el diálogo de exportar', 5000)
  checks['Ctrl+E abre exportar'] = true
  document.querySelector<HTMLButtonElement>('.sheet button[type=submit]')!.click()
  await until(() => state().progress === null && state().notice !== null, 'exportar', 180_000)
  checks['exportar'] = state().notice!.includes('exportado') || state().notice!

  // Quitar silencios: el material tiene un pitido de 20 ms por segundo y el resto es silencio.
  const total = () => state().clips.reduce((sum, c) => sum + c.to - c.from, 0)
  const long = total()
  await press('x')
  await until(() => document.querySelector('.sheet button[type=submit]') !== null, 'el diálogo de silencios', 5000)
  document.querySelector<HTMLButtonElement>('.sheet button[type=submit]')!.click()
  await sleep(300)
  checks['quitar silencios'] = total() < long * 0.5 || `quedan ${total()} de ${long}`
  const cut = describe(state().clips)
  await press('z', { ctrl: true })
  checks['deshacer silencios'] = Math.abs(total() - long) < 0.001 || `quedan ${total()}`
  checks['clips tras quitar silencios'] = cut.length > 3

  return { checks, clips: describe(state().clips), notice: state().notice }
}

export async function tracks() {
  const checks: Record<string, boolean | string> = {}
  const press = async (key: string, modifiers: { shift?: boolean } = {}, times = 1) => {
    for (let i = 0; i < times; i++) {
      window.dispatchEvent(new KeyboardEvent('keydown', { key, shiftKey: modifiers.shift, bubbles: true }))
      await sleep(30)
    }
  }
  const forward = async (frames: number) => {
    await press('ArrowRight', { shift: true }, Math.floor(frames / 10))
    await press('ArrowRight', {}, frames % 10)
  }
  /** Elegir en la biblioteca es hacer clic en su casilla. */
  const choose = async (name: string) => {
    const tile = [...document.querySelectorAll<HTMLElement>('.library li')].find((li) => li.title.startsWith(name))!
    tile.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
    await sleep(50)
    const chosen = state().activeMedia
    if (!chosen || !state().media[chosen].info.name.startsWith(name)) throw new Error(`No quedó elegido ${name}`)
  }
  const items = () =>
    state().items.map((i) => `${state().media[i.mediaId].info.name.split('.')[0]} ${+i.from.toFixed(3)}-${+i.to.toFixed(2)} en ${+i.at.toFixed(3)} pista ${i.lane}`)

  checks['el audio no entra solo'] = state().clips.length === 2 || describe(state().clips).join(' ')
  await press('End')
  await press('ArrowUp')
  await press('Delete')
  await press('Home')
  await forward(60)
  await press('q')
  await forward(300)
  await press('w')
  checks['principal 2-12'] = describe(state().clips).join(' ') === '0:2-12' || describe(state().clips).join(' ')

  await press('Escape')
  await press('Home')
  await forward(75)
  await choose('other')
  await press('c')
  await forward(75)
  await press('w')
  checks['pista 1 con C y W'] = items().join(', ') === 'other 0-2.5 en 2.5 pista 1' || items().join(', ')

  await press('Escape')
  await press('Home')
  await forward(165)
  await choose('music')
  await press('c')
  const music = state().items.find((i) => i.lane < 0)
  checks['música con C'] = (music?.lane === -1 && Math.abs(music.at - 5.5) < 0.001) || items().join(', ')
  await until(() => state().order.every((id) => state().media[id].peaks), 'las formas de onda')

  await press('Escape')
  await press('Home')
  const preview = await play(() => {})

  useStore.setState({ notice: null })
  await exportVideo({ ...state().settings, mode: 'smart', format: 'mp4' })
  checks['exportar sin recodificar'] = state().notice!.includes('exportado') || state().notice!
  useStore.setState({ notice: null })
  await exportVideo({ ...state().settings, mode: 'full', format: 'mkv', codec: 'h264', width: 0, height: 0 })
  checks['exportar recodificando'] = state().notice!.includes('exportado') || state().notice!

  return { checks, items: items(), preview }
}

export async function tools() {
  const checks: Record<string, boolean | string> = {}
  const press = async (key: string, modifiers: { shift?: boolean } = {}, times = 1) => {
    for (let i = 0; i < times; i++) {
      window.dispatchEvent(new KeyboardEvent('keydown', { key, shiftKey: modifiers.shift, bubbles: true }))
      await sleep(30)
    }
  }
  const layout = () => state().clips.map((c) => (c.mediaId ? `${+c.from.toFixed(2)}-${+c.to.toFixed(2)}` : `hueco ${+(c.to - c.from).toFixed(2)}`)).join(' ')
  const canvas = () => document.querySelector<HTMLCanvasElement>('.stage canvas')!
  const pixel = (x: number, y: number) => canvas().getContext('2d')!.getImageData(x, y, 1, 1).data
  const barcode = () => {
    const scale = canvas().width / 1920
    let value = 0
    for (let bit = 0; bit < 12; bit++)
      if (pixel(Math.round((80 + bit * 100) * scale), Math.round(80 * scale))[0] > 128) value |= 1 << bit
    return value
  }

  await until(() => state().clips.length === 1, 'que entre al timeline')
  await press('Home')
  await press('ArrowRight', { shift: true }, 6)
  await press('s')
  await press('ArrowRight', { shift: true }, 6)
  await press('s')
  await press('p')
  checks['P apaga el imán'] = !state().magnet
  await press('Home')
  await press('ArrowDown')
  await press('Delete')
  checks['borrar sin imán deja hueco'] = layout() === '0-2 hueco 2 4-40' || layout()

  player.seek(3)
  await sleep(500)
  checks['en el hueco se ve negro'] = pixel(canvas().width / 2, canvas().height / 2)[0] < 8 || 'hay imagen'
  player.seek(4.5001)
  await sleep(700)
  checks['después del hueco, el cuadro correcto'] = barcode() === 135 || `se lee ${barcode()}`
  player.seek(1.5)
  await sleep(400)
  await player.play()
  await sleep(3500)
  player.pause()
  checks['reproduce a través del hueco'] = (player.time > 4.2 && barcode() > 120) || `cursor ${player.time}, cuadro ${barcode()}`

  await press('Home')
  await press('d')
  const [audio] = state().items
  checks['D separa el audio'] =
    (state().clips[0].muted && audio?.lane === -1 && audio.at === 0 && audio.to === 2) || JSON.stringify(state().items)

  player.seek(1.0001)
  await sleep(500)
  useStore.setState({ toasts: [], notice: null })
  await press('g')
  await until(() => state().notice !== null, 'guardar el fotograma', 20_000)
  checks['G guarda el fotograma'] = state().notice!.startsWith('Fotograma guardado') || state().notice!
  checks['aparece como toast'] = document.querySelector('.toasts:popover-open .toast') !== null

  useStore.setState({ notice: null })
  await exportVideo({ ...state().settings, mode: 'full', format: 'mp4', codec: 'h264', width: 0, height: 0 })
  checks['exportar con hueco'] = state().notice!.includes('exportado') || state().notice!

  await press('p')
  checks['P enciende el imán y cierra los huecos'] = (state().magnet && layout() === '0-2 4-40') || layout()
  return { checks, clips: layout() }
}

/** Voz (300 Hz) en 2-4, 6-8 y 10-12 s del video; música de 1000 Hz, 30 s. */
export async function extras() {
  const checks: Record<string, boolean | string> = {}
  const press = async (key: string, modifiers: { ctrl?: boolean } = {}) => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key, ctrlKey: modifiers.ctrl, bubbles: true }))
    await sleep(80)
  }
  const click = async (label: string) => {
    document.querySelector<HTMLElement>(`[aria-label="${label}"]`)!.click()
    await sleep(120)
  }
  /** Abre una pestaña del panel derecho como lo haría una persona. */
  const tab = async (label: string) => {
    document.querySelector<HTMLButtonElement>(`.inspector [role=tab][aria-label="${label}"]`)!.click()
    await sleep(250)
  }
  const setSlider = async (id: string, value: number) => {
    const input = document.querySelector<HTMLInputElement>(`#${id}`)!
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, String(value))
    input.dispatchEvent(new Event('input', { bubbles: true }))
    input.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }))
    await sleep(120)
  }

  await until(() => state().clips.length === 1, 'que entre al timeline')
  connectMedia(state().order[1], 0)
  await sleep(400)
  const [music] = state().items
  checks['la música larga entra en audio y baja sola'] =
    (music?.lane === -1 && music.duck === true) || JSON.stringify(state().items)
  const envelope = () => currentSound().extra[0]?.envelope ?? []
  const at = (time: number) => valueAt(envelope(), time)
  checks['la curva baja solo donde hay voz'] =
    (at(1) > 0.95 && at(3) < 0.3 && at(5) > 0.95 && at(7) < 0.3) ||
    [1, 3, 5, 7].map((t) => at(t).toFixed(2)).join(' ')

  // Lo que de verdad suena: solo la banda de la música.
  const context = player.audioContext
  const filters = [0, 1].map(() => new BiquadFilterNode(context, { type: 'bandpass', frequency: 1000, Q: 10 }))
  const meter = new AnalyserNode(context, { fftSize: 2048 })
  filters[0].connect(filters[1]).connect(meter).connect(context.destination)
  player.output = filters[0]
  const samples = new Float32Array(meter.fftSize)
  const level = () => {
    meter.getFloatTimeDomainData(samples)
    return Math.sqrt(samples.reduce((sum, v) => sum + v * v, 0) / samples.length)
  }
  const heard: Record<string, number> = {}
  player.seek(0.6)
  await sleep(500)
  await player.play()
  for (const point of [1.4, 3.2, 5.3]) {
    await until(() => player.time >= point, `llegar a ${point} s`, 15_000)
    heard[point] = level()
  }
  player.pause()
  checks['en la vista previa la música baja con la voz'] =
    (heard[3.2] < heard[1.4] * 0.45 && heard[5.3] > heard[1.4] * 0.7) || JSON.stringify(heard)

  useStore.setState({ selection: [music.id] })
  await sleep(200)
  await tab('Audio')
  checks['el panel ofrece bajar con la voz'] =
    document.querySelector<HTMLInputElement>('.inspector input[role=switch]')?.checked === true
  await setSlider('fadeIn', 1)
  checks['fundido de entrada desde el panel'] = (state().items[0].fadeIn === 1 && at(0.5) < 0.6) || String(at(0.5))
  useStore.setState({ selection: [state().clips[0].id] })
  await sleep(200)
  await tab('Audio')
  await setSlider('fadeOut', 2)
  checks['fundido de salida en la principal'] = state().clips[0].fadeOut === 2

  useStore.setState({ notice: null })
  await exportVideo({ ...state().settings, mode: 'smart', format: 'mp4' })
  checks['exportar con fundidos'] = state().notice?.includes('exportado') || String(state().notice)

  // Copiar, pegar y duplicar la música.
  useStore.setState({ selection: [music.id] })
  await press('c', { ctrl: true })
  player.seek(6.0001)
  await sleep(300)
  await press('v', { ctrl: true })
  const copy = state().items[1]
  checks['pegar música en otra pista libre'] =
    (state().items.length === 2 && copy.lane === -2 && Math.abs(copy.at - 6) < 0.05 && copy.duck === true) ||
    JSON.stringify(state().items)
  await press('z', { ctrl: true })
  useStore.setState({ selection: [music.id] })
  await press('d', { ctrl: true })
  checks['duplicar música'] =
    (state().items.length === 2 && Math.abs(state().items[1].at - state().items[0].to) < 0.001) || JSON.stringify(state().items)
  await press('z', { ctrl: true })

  await click('Silenciar Audio 1')
  checks['silenciar la pista de audio'] = currentSound().extra.length === 0
  await click('Silenciar Audio 1')
  await click('Silenciar Principal')
  checks['silenciar la principal'] = currentSound().main.every((p) => p.volume === 0)
  await click('Silenciar Principal')

  await click('Bloquear Principal')
  player.seek(5.0001)
  await sleep(300)
  useStore.setState({ selection: [], notice: null })
  await press('s')
  checks['la principal bloqueada no se corta'] =
    (state().clips.length === 1 && String(state().notice).includes('bloqueada')) || JSON.stringify(state().clips)
  await click('Bloquear Principal')

  await click('Bloquear Audio 1')
  await press('a', { ctrl: true })
  await press('Delete')
  checks['la pista bloqueada no se borra'] = state().items.length === 1 || JSON.stringify(state().items)
  checks['lo demás sí se borra'] = state().clips.every(isBase) || JSON.stringify(state().clips)
  return { checks }
}

/** a.mp4: 5 s rojo y 5 s verde; b.mp4: azul; logo.png: amarillo con borde transparente; foto.jpg: girada. */
export async function frame() {
  const checks: Record<string, boolean | string> = {}
  const canvas = () => document.querySelector<HTMLCanvasElement>('.stage canvas')!
  /** Color en un punto del visor, en fracciones. */
  const color = (x: number, y: number) => {
    const c = canvas()
    const [r, g, b] = c.getContext('2d')!.getImageData(Math.floor(c.width * x), Math.floor(c.height * y), 1, 1).data
    const high = (v: number) => v > 150
    if (r < 40 && g < 40 && b < 40) return 'negro'
    if (high(r) && high(g)) return 'amarillo'
    return high(r) ? 'rojo' : high(g) ? 'verde' : high(b) ? 'azul' : `${r},${g},${b}`
  }
  const see = async (time: number) => {
    player.seek(time)
    await sleep(700)
  }
  const expect = (name: string, ...points: [number, number, string][]) => {
    const got = points.map(([x, y]) => color(x, y))
    checks[name] = got.every((c, i) => c === points[i][2]) || got.join(' ')
  }
  const id = (clip: { id: number }) => new Set([clip.id])

  await until(() => state().clips.length >= 1, 'que entren al timeline')
  await sleep(1500)
  const [a, b, logo, photo, turned] = state().order
  const info = (m: string) => state().media[m].info
  checks['las fotos se importan como fotos'] = Boolean(info(logo).image && info(photo).image && !info(logo).audioOnly)
  checks['la foto de móvil sale derecha'] =
    (info(photo).width === 200 && info(photo).height === 400) || `${info(photo).width}x${info(photo).height}`

  const clip = newClip(a, 10)
  useStore.setState({ clips: [clip], items: [], selection: [clip.id], past: [], future: [] })
  commands.setSpeed(id(clip), 2)
  await sleep(300)
  checks['a 2x dura la mitad'] = Math.abs(player.duration - 5) < 0.01 || String(player.duration)
  await see(1)
  expect('a 2x, en el segundo 1 se ve el 2 del original', [0.5, 0.5, 'rojo'])
  await see(3)
  expect('a 2x, en el segundo 3 se ve el 6 del original', [0.5, 0.5, 'verde'])

  commands.setFormat('9:16')
  await see(1)
  checks['el visor toma forma vertical'] = Math.abs(canvas().width / canvas().height - 9 / 16) < 0.01
  expect('ajustado deja franjas', [0.5, 0.5, 'rojo'], [0.5, 0.05, 'negro'])
  commands.replaceLook(id(clip), { fill: true })
  await see(1.1)
  expect('rellenar llena el cuadro vertical', [0.5, 0.05, 'rojo'], [0.5, 0.95, 'rojo'])
  commands.replaceLook(id(clip), undefined)
  commands.setFormat('auto')

  // Imagen sobre imagen: video pequeño abajo a la derecha y logo arriba a la izquierda.
  connectMedia(b, 0)
  await sleep(300)
  const over = state().items[0]
  commands.replaceLook(id(over), { zoom: 0.35, x: 0.3, y: 0.3 })
  connectMedia(logo, 0)
  await sleep(300)
  const badge = state().items[1]
  commands.replaceLook(id(badge), { zoom: 0.45, x: -0.3, y: -0.25 })
  await see(1)
  expect('imagen sobre imagen y logo', [0.5, 0.5, 'rojo'], [0.8, 0.8, 'azul'], [0.2, 0.25, 'amarillo'])
  // El borde transparente del logo deja ver el video de debajo.
  expect('el logo respeta la transparencia', [0.085, 0.25, 'rojo'])
  await see(0.2)
  await player.play()
  await sleep(2500)
  player.pause()
  checks['reproduce con tres capas'] = player.time > 1.8 || String(player.time)

  useStore.setState({ selection: [over.id] })
  await sleep(300)
  checks['el panel ofrece encuadre'] = document.querySelector('#zoom') !== null && document.querySelector('.corners') !== null

  useStore.setState({ notice: null })
  await exportVideo({ ...state().settings, mode: 'full', format: 'mp4', codec: 'h264', width: 0, height: 0 })
  checks['exportar con capas y velocidad'] = state().notice?.includes('exportado') || String(state().notice)

  useStore.setState({ items: [] })
  commands.setFormat('9:16')
  await sleep(400)
  useStore.setState({ notice: null })
  await exportVideo({ ...state().settings, mode: 'full', format: 'mkv', codec: 'h264', width: 0, height: 0 })
  checks['exportar en vertical'] = state().notice?.includes('exportado') || String(state().notice)
  commands.setFormat('auto')

  commands.setSpeed(id(clip), 1)
  await see(2)
  await commands.freeze()
  await sleep(800)
  const [, still] = state().clips
  // El fondo por defecto puede añadir su cola al final: se mira lo que es de verdad del montaje.
  const parts = state().clips.filter((clip) => !isBase(clip))
  const seconds = parts.reduce((sum, clip) => sum + clip.to - clip.from, 0)
  checks['congelar inserta una foto de 2 s'] =
    (parts.length === 3 && info(still.mediaId).image && Math.abs(seconds - 12) < 0.05) || `${parts.length} clips, ${seconds} s`
  await see(3)
  expect('la foto congelada se ve', [0.5, 0.5, 'rojo'])

  const whole = newClip(a, 10)
  commit([whole], { items: [], selection: [whole.id] })
  await commands.reverse()
  await sleep(1500)
  checks['invertir crea el video al revés'] = state().clips[0].mediaId !== a || String(state().notice)
  await see(1)
  expect('al revés empieza por el final', [0.5, 0.5, 'verde'])

  // Video de móvil girado (se ve azul arriba y rojo abajo): el recorte va sobre lo que se ve.
  const phone = newClip(turned, 5)
  commit([phone], { items: [], selection: [phone.id] })
  await see(1)
  expect('el video girado se ve derecho', [0.5, 0.2, 'azul'], [0.5, 0.8, 'rojo'])
  commands.replaceLook(id(phone), { crop: [0, 0.45, 0, 0] })
  await see(1.1)
  expect('recortar por arriba deja lo de abajo', [0.5, 0.5, 'rojo'])
  commands.replaceLook(id(phone), { crop: [0, 0, 0, 0.45] })
  await see(1.2)
  expect('recortar por abajo deja lo de arriba', [0.5, 0.5, 'azul'])
  commands.replaceLook(id(phone), { crop: [0, 0.45, 0, 0] })
  useStore.setState({ notice: null })
  await exportVideo({ ...state().settings, mode: 'full', format: 'mov', codec: 'h264', width: 0, height: 0 })
  checks['exportar el girado recortado'] = state().notice?.includes('exportado') || String(state().notice)

  // Un proyecto con un video que ya no está.
  useStore.setState({ notice: null })
  await openProject()
  await sleep(1000)
  const gone = state().order.find((m) => info(m).missing)
  checks['el archivo que falta queda como ausente'] = Boolean(gone) && state().clips.length === 2
  useStore.setState({ notice: null })
  await exportVideo(state().settings)
  checks['no deja exportar si falta un archivo'] = String(state().notice).startsWith('Falta') || String(state().notice)
  await saveProject()
  await sleep(300)
  await relocate(gone!)
  await sleep(1000)
  checks['localizar vuelve a enlazar los clips'] =
    (!state().order.some((m) => info(m).missing) && state().clips.length === 2 && state().clips.every((c) => c.mediaId === a)) ||
    JSON.stringify(state().clips)
  return { checks }
}

/** Sobre a.mp4 (5 s rojo, 5 s verde). */
export async function text() {
  const checks: Record<string, boolean | string> = {}
  const canvas = () => document.querySelector<HTMLCanvasElement>('.stage canvas')!
  /** Proporción de píxeles claros y oscuros en una zona (fracciones del cuadro). */
  const zone = (x: number, y: number, w: number, h: number) => {
    const c = canvas()
    const { data } = c.getContext('2d')!.getImageData(c.width * x, c.height * y, c.width * w, c.height * h)
    let white = 0
    let dark = 0
    for (let i = 0; i < data.length; i += 4) {
      if (data[i] > 200 && data[i + 1] > 200 && data[i + 2] > 200) white++
      else if (data[i] < 120 && data[i + 1] < 60 && data[i + 2] < 60) dark++
    }
    return { white: (white * 4) / data.length, dark: (dark * 4) / data.length }
  }
  const see = async (time: number) => {
    player.seek(time)
    await sleep(700)
  }
  const type = async (selector: string, value: string) => {
    const input = document.querySelector<HTMLTextAreaElement>(selector)!
    input.focus()
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(input, value)
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await sleep(150)
    input.blur()
  }

  await until(() => state().clips.length === 1, 'que entre al timeline')
  await see(1)
  addTitle('lower')
  await sleep(500)
  // El editor sencillo abre por la animación; para escribir el texto se usa «Avanzado», que tiene su campo.
  ;[...document.querySelectorAll<HTMLButtonElement>('.editor-switch button')].find((b) => b.textContent === 'Avanzado')!.click()
  await sleep(300)
  const title = () => state().items.find((i) => i.title && !i.title.subtitle)!
  checks['el título entra en el cursor'] = (title()?.at === 1 && title().lane === 1) || JSON.stringify(state().items)
  await type('#title-text', 'PRIME CUT PRO')
  checks['se escribe desde el panel'] = title().title!.text === 'PRIME CUT PRO'
  await see(1.5)
  const box = zone(0.05, 0.72, 0.45, 0.16)
  checks['el rótulo se ve con su caja'] = (box.white > 0.03 && box.dark > 0.2) || JSON.stringify(box)
  const far = zone(0.6, 0.1, 0.3, 0.3)
  checks['el resto del video no cambia'] = (far.white === 0 && far.dark === 0) || JSON.stringify(far)
  await see(4.5)
  checks['después de 3 s desaparece'] = zone(0.05, 0.72, 0.45, 0.16).white === 0

  const added = setSubtitles(parseSrt('1\n00:00:05,000 --> 00:00:07,000\nHola, mundo\n\n2\n00:00:07,500 --> 00:00:09,000\nSegunda frase\n'))
  checks['importar SRT'] = added === 2 && subtitles().length === 2
  await see(6)
  checks['el subtítulo se ve abajo'] = zone(0.3, 0.8, 0.4, 0.16).white > 0.02 || JSON.stringify(zone(0.3, 0.8, 0.4, 0.16))
  await see(7.2)
  checks['entre frases no hay texto'] = zone(0.3, 0.8, 0.4, 0.16).white === 0

  await see(0.2)
  await player.play()
  await sleep(2200)
  player.pause()
  checks['reproduce con textos'] = player.time > 1.7 || String(player.time)

  useStore.setState({ notice: null })
  await saveSubtitles()
  checks['guardar SRT'] = String(state().notice).startsWith('Subtítulos guardados') || String(state().notice)

  useStore.setState({ notice: null })
  await exportVideo({ ...state().settings, mode: 'full', format: 'mp4', codec: 'h264', width: 0, height: 0 })
  checks['exportar con textos'] = state().notice?.includes('exportado') || String(state().notice)

  // El proyecto recuerda los textos.
  await saveProject()
  await sleep(300)
  await openProject()
  await sleep(1500)
  checks['abrir recupera los textos'] =
    (state().items.filter((i) => i.title).length === 3 && title().title!.text === 'PRIME CUT PRO') || JSON.stringify(state().items)

  return { checks, subtitles: subtitles() }
}

/** a.mp4 rojo/verde, b.mp4 azul, camA amarilla y camB magenta con el mismo sonido 2,5 s después. */
export async function montage() {
  const checks: Record<string, boolean | string> = {}
  const canvas = (selector = '.stage canvas') => document.querySelector<HTMLCanvasElement>(selector)!
  const color = (selector = '.stage canvas') => {
    const c = canvas(selector)
    const [r, g, b] = c.getContext('2d')!.getImageData(c.width / 2, c.height / 2, 1, 1).data
    const high = (v: number) => v > 150
    if (high(r) && high(g)) return 'amarillo'
    if (high(r) && high(b)) return 'magenta'
    return high(r) ? 'rojo' : high(g) ? 'verde' : high(b) ? 'azul' : `${r},${g},${b}`
  }
  const see = async (time: number) => {
    player.seek(time)
    await sleep(700)
  }
  const press = async (key: string, modifiers: { ctrl?: boolean; shift?: boolean } = {}) => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key, ctrlKey: modifiers.ctrl, shiftKey: modifiers.shift, bubbles: true }))
    await sleep(200)
  }
  /** Arrastra con el ratón sobre el timeline, de un segundo a otro, en la principal. */
  const drag = async (from: number, to: number) => {
    const timeline = document.querySelector<HTMLCanvasElement>('.timeline canvas')!
    const box = timeline.getBoundingClientRect()
    const row = document.querySelector('[aria-label="Silenciar Principal"]')!.parentElement!.getBoundingClientRect()
    const send = (type: string, time: number) =>
      timeline.dispatchEvent(
        new PointerEvent(type, {
          clientX: box.left + timelineView.x(time),
          clientY: row.top + row.height / 2,
          button: 0,
          pointerId: 1,
          bubbles: true,
        }),
      )
    send('pointerdown', from)
    send('pointermove', to)
    send('pointerup', to)
    await sleep(300)
  }
  const shape = () => state().clips.map((c) => `${state().order.indexOf(c.mediaId)}:${+c.from.toFixed(1)}-${+c.to.toFixed(1)}`).join(' ')
  const only = (...clips: Clip[]) => useStore.setState({ clips, items: [], markers: [], selection: [], past: [], future: [] })

  await until(() => state().clips.length >= 4, 'que entren al timeline')
  await sleep(1000)
  const [a, b, camA, camB] = state().order

  setMarks(a, [6, 8])
  only(newClip(a, 5))
  appendMedia(a)
  checks['lo marcado en la biblioteca es lo que se añade'] = shape() === '0:0-5 0:6-8' || shape()

  commands.review(a)
  await sleep(1500)
  checks['revisar abre el archivo en el punto marcado'] = color('.source-view') === 'verde' || color('.source-view')
  document.querySelector<HTMLDialogElement>('dialog.source')!.close()
  await sleep(200)

  useStore.setState({ selection: [state().clips[1].id], activeMedia: b })
  await press('r')
  checks['R reemplaza sin cambiar la duración'] = shape() === '0:0-5 1:0-2' || shape()

  setMarks(a, undefined)
  only(newClip(a, 5), { ...newClip(a, 10), from: 5 })
  timelineView.fit()
  await sleep(300)
  await press('t')
  await drag(5, 4)
  checks['rodar mueve el corte sin cambiar el total'] = (shape() === '0:0-4 0:4-10' && Math.abs(player.duration - 10) < 0.01) || shape()
  await drag(2, 1)
  checks['deslizar cambia el contenido sin moverlo'] = (shape() === '0:1-5 0:4-10' && Math.abs(player.duration - 10) < 0.01) || shape()
  await press('a')

  await see(6)
  await press('m', { ctrl: true })
  const [marker] = state().markers
  checks['Ctrl+M pone un marcador'] = Math.abs((marker?.at ?? 0) - 6) < 0.1 || JSON.stringify(state().markers)
  useStore.setState({ selection: [state().clips[0].id] })
  await press('Delete')
  checks['el marcador sigue a su momento'] = Math.abs(state().markers[0].at - 2) < 0.1 || String(state().markers[0]?.at)

  only(newClip(a, 3), newClip(a, 3), newClip(a, 3))
  useStore.setState({ selection: [state().clips[0].id, state().clips[2].id] })
  await press('g', { ctrl: true })
  checks['agrupar'] = state().clips[0].group === state().clips[2].group && Boolean(state().clips[0].group)
  useStore.setState({ selection: [] })
  await sleep(200)
  await drag(1, 1)
  checks['al elegir uno se eligen los de su grupo'] = state().selection.length === 2 || JSON.stringify(state().selection)

  const reference = newClip(camA, 20)
  only(reference)
  useStore.setState({ selection: [reference.id], activeMedia: camB, notice: null })
  await sleep(300)
  const button = [...document.querySelectorAll<HTMLButtonElement>('.inspector button')].find((e) => e.textContent!.startsWith('Sincronizar'))
  checks['el panel ofrece sincronizar'] = Boolean(button)
  button?.click()
  await sleep(500)
  const [angle] = state().items
  checks['la otra cámara queda alineada por el sonido'] =
    (Math.abs(angle?.at - 2.5) < 0.04 && angle.angle === 2 && angle.hidden === true && angle.muted) ||
    `${JSON.stringify(state().items)} ${state().notice}`
  await see(5)
  await press('2')
  await see(8)
  await press('1')
  const seen: string[] = []
  for (const time of [4, 6, 9]) {
    await see(time)
    seen.push(color())
  }
  checks['teclas 1 y 2 cambian de cámara'] = seen.join() === 'amarillo,magenta,amarillo' || seen.join()

  await see(2)
  await press('m', { ctrl: true })
  useStore.setState({ notice: null })
  await exportVideo({ ...state().settings, mode: 'full', format: 'mp4', codec: 'h264', width: 0, height: 0 })
  checks['exportar la multicámara'] = state().notice?.includes('exportado') || String(state().notice)

  setMarks(a, [1, 2])
  await saveProject()
  await sleep(300)
  await openProject()
  await sleep(2000)
  const again = state()
  checks['el proyecto recuerda marcas, marcadores y cámaras'] =
    (again.markers.length === 1 && again.items.some((i) => i.angle === 2) && Boolean(Object.values(again.media).find((m) => m.marks))) ||
    JSON.stringify([again.markers, again.items])
  return { checks }
}
