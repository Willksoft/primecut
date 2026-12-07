/** La prueba del panel derecho (inspector) y sus pestañas. Parte de la autoprueba de la aplicación (selftest.ts, que las llama). */
import { projectLibrary } from './model/library'
import { PROPS } from './model/props'
import { applyMaterial } from './media/material'
import { platform } from './platform'
import { loadReady, READY } from './model/ready'
import type {} from './model/connected'
import { currentComposition, enterCompound, leaveCompound, wholeTimeline } from './store'
import {
  addTitle,
  player,
  queueExport,
  useStore,
  addGraphic,
  openReady,
  undo,
  unqueue } from './store'
import { commands } from './commands'
import { drawTitle } from './media/titles'
import { fxAt, titleAt } from './model/fxanim'
import { dropFx } from './commands'
import { materialOf } from './model/material'
import { paint as paintPlan } from './components/ProjectGallery'
import { serialize } from './model/project'
import { useEditor } from './textStudio'
import { viewerWriting } from './selftest-writing'
import { arranging } from './selftest-arrange'
import { PRESETS } from './model/export'
import { timelineView } from './timelineView'

import { graphicTitle } from './model/graphics'
import { chooseOption, sleep, state, until, cardTitles, openCards } from './selftest-shared'

/** El panel derecho: qué tarjetas salen con cada cosa y que nada se salga ni se pierda. No exporta. */
export async function rightPanel(): Promise<object> {
  await loadReady()
  const checks: Record<string, boolean | string> = {}
  await until(() => state().clips.length === 1, 'que entre al timeline')
  const panel = () => document.querySelector<HTMLElement>('aside.inspector')!
  const seen = (text: string) => [...panel().querySelectorAll<HTMLElement>('summary, h3, .section-title, label, label span, .field span, button')].some((el) => el.offsetParent && el.textContent!.trim().startsWith(text))
  const spilled = () => {
    const box = panel().getBoundingClientRect()
    return [...panel().querySelectorAll<HTMLElement>(':is(button, select, textarea, input, label, h2, h3, summary)')]
      .filter((el) => el.offsetParent && el.getBoundingClientRect().width > 0 && el.getBoundingClientRect().right > box.right + 1)
      .map((el) => `${el.tagName} «${el.textContent?.trim().slice(0, 24)}»`)
  }
  /** Están las tarjetas esperadas y, con todas abiertas, nada se sale del panel. */
  const walk = async (what: string, expected: string[]) => {
    const missing = expected.filter((title) => !cardTitles().includes(title))
    checks[`${what}: tarjetas`] = missing.length === 0 || `faltan ${missing.join()}; hay ${cardTitles().join()}`
    await openCards()
    const bad = spilled()
    await platform.snap(`${what}-tarjetas`)
    checks[`${what}: nada se sale`] = bad.length === 0 || bad.slice(0, 6).join(' | ')
  }
  // El panel de texto se prueba en «Avanzado», que es donde está todo.
  useEditor.getState().setMode('advanced')
  // Cada prueba parte de las tarjetas como vienen: sin recordar cuáles se dejaron abiertas.
  for (const key of Object.keys(localStorage)) if (key.startsWith('inspector-')) localStorage.removeItem(key)
  await platform.device(1366, 760, 1)
  await sleep(700)

  // Se suelta y se vuelve a elegir para que las tarjetas se monten sin lo recordado.
  useStore.setState({ selection: [] })
  await sleep(200)
  useStore.setState({ selection: [state().clips[0].id], inspectorTab: 'video' })
  await sleep(600)
  const closed = (card: string) => Boolean(panel().querySelector(`.section[data-card="${card}"] .section-title[aria-expanded="false"]`))
  checks['video: lo común a la vista'] = (seen('Transformar') && seen('Sonido') && seen('Velocidad') && closed('chroma')) || cardTitles().join()
  await walk('video', ['Transformar', 'Sonido', 'Velocidad', 'Máscara', 'Color', 'Animar', 'Información'])
  await openCards('Curva')
  checks['video: lo avanzado en sus tarjetas'] = (seen('Croma') && seen('Máscara') && Boolean(panel().querySelector('.curve'))) || cardTitles().join()
  // «Velocidad…» del menú del timeline baja hasta su tarjeta.
  panel().querySelector('.inspector-body')!.scrollTop = 0
  useStore.setState({ inspectorTab: 'speed' })
  await sleep(400)
  const speed = panel().querySelector('.section[data-ask~="speed"]')!.getBoundingClientRect()
  const view = panel().querySelector('.inspector-body')!.getBoundingClientRect()
  checks['velocidad lleva a su tarjeta'] = (speed.top >= view.top - 4 && speed.top < view.bottom - 40) || `${speed.top} en ${view.top}–${view.bottom}`

  await addGraphic(graphicTitle('prod-card'), 0)
  await sleep(1200)
  useStore.setState({ inspectorTab: 'text' })
  await sleep(400)
  checks['pieza: el contenido es lo primero'] = cardTitles()[0] === 'Contenido' || cardTitles().join()
  await walk('pieza', ['Contenido', 'Aspecto de la pieza', 'Movimiento de la pieza', 'Perspectiva', 'Mezcla y opacidad'])
  const first = panel().querySelector<HTMLTextAreaElement>('.inspector-body textarea')!
  checks['pieza: hay dónde escribir'] = Boolean(first)
  const before = state().items.find((i) => i.id === state().selection[0])!.title!.text
  Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(first, 'Otro nombre')
  first.dispatchEvent(new Event('input', { bubbles: true }))
  await sleep(400)
  checks['pieza: escribir cambia la pieza'] = (state().items.find((i) => i.id === state().selection[0])!.title!.text === 'Otro nombre' && before !== 'Otro nombre') || before
  checks['pieza: colores y posición'] = (Boolean(panel().querySelector('.swatches')) && seen('Posición y tamaño')) || cardTitles().join()
  checks['pieza: entrada, salida y sonido'] = (seen('Entrada') && seen('Salida') && seen('Mientras dura') && seen('Sonido')) || cardTitles().join()
  checks['pieza: lo avanzado'] = (seen('Perspectiva') && seen('Mezcla y opacidad')) || cardTitles().join()

  const count = state().items.length
  panel().querySelector<HTMLButtonElement>('[aria-label="Más acciones"]')!.click()
  await sleep(300)
  await platform.snap('menu-tres-puntos')
  const entries = [...panel().querySelectorAll('[role=menuitem]')].map((e) => e.textContent)
  checks['menú de tres puntos'] = (entries.includes('Guardar como elemento') && entries.includes('Duplicar')) || entries.join()
  ;[...panel().querySelectorAll<HTMLButtonElement>('[role=menuitem]')].find((e) => e.textContent === 'Duplicar')!.click()
  await sleep(600)
  checks['duplicar desde el menú'] = state().items.length > count && !panel().querySelector('[role=menu]')

  addTitle()
  await sleep(900)
  useStore.setState({ inspectorTab: 'text' })
  await sleep(300)
  await walk('texto', ['Texto', 'Posición y espaciado', 'Efectos de capa', 'Animar', 'Mezcla y opacidad'])

  await viewerWriting(checks)

  // Propiedades añadidas: cada una cambia lo que se dibuja y se quita sin dejar rastro.
  const chosen = () => state().items.find((i) => i.id === state().selection[0])!
  await openCards()
  const add = async (id: string) => {
    const select = panel().querySelector<HTMLSelectElement>('[aria-label="Añadir propiedad"]')!
    Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!.call(select, id)
    select.dispatchEvent(new Event('change', { bubbles: true }))
    await sleep(500)
  }
  const drawn = () => {
    const canvas = drawTitle(chosen().title!, { width: 320, height: 180 })
    const data = canvas.getContext('2d')!.getImageData(0, 0, 320, 180).data
    let sum = 0
    for (let i = 0; i < data.length; i += 4) sum += data[i] + 3 * data[i + 1] + 7 * data[i + 2] + 11 * data[i + 3]
    return sum
  }
  const same: string[] = []
  for (const id of ['glow', 'shadow', 'blur', 'brightness', 'contrast', 'saturation', 'hue']) {
    // Con color, para que la saturación y el tono tengan algo que cambiar.
    commands.setTitle(new Set([chosen().id]), { color: '#ff8030' })
    const before = drawn()
    await add(id)
    if (drawn() === before) same.push(id)
  }
  checks['cada propiedad cambia el dibujo'] = same.length === 0 || same.join()
  checks['las siete quedan puestas'] = Object.keys(chosen().title!.fx ?? {}).length === 7 || JSON.stringify(chosen().title!.fx)
  panel().querySelector('.layer-fx')!.scrollIntoView({ block: 'start' })
  await sleep(300)
  await platform.snap('propiedades')
  checks['propiedades: nada se sale'] = spilled().join(' | ') || true
  for (const button of [...panel().querySelectorAll<HTMLButtonElement>('.layer-fx .effect-head button')]) {
    button.click()
    await sleep(150)
    panel().querySelector<HTMLButtonElement>('.layer-fx .effect-head button')?.click()
    await sleep(150)
  }
  await sleep(300)
  checks['y se quitan'] = !chosen().title!.fx || JSON.stringify(chosen().title!.fx)

  // Animar propiedades: se ve en el visor, sobrevive al dividir y el planificador lo tiene en cuenta (sin exportar).
  const text = chosen().id
  const layer = () => state().items.find((i) => i.id === text)!
  commands.setTitle(new Set([text]), { color: '#ff8030', fx: undefined, fxKeys: undefined })
  await add('blur')
  const choose = async (label: string, value: string) => {
    const select = panel().querySelector<HTMLSelectElement>(`[aria-label="${label}"]`)!
    Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!.call(select, value)
    select.dispatchEvent(new Event('change', { bubbles: true }))
    await sleep(500)
  }
  player.seek(layer().at + 0.05)
  await sleep(600)
  commands.setTitle(new Set([text]), { fx: { blur: 0.03 } })
  await sleep(300)
  await choose('Animación de Desenfoque', 'fall')
  const blurTrack = () => layer().title!.fxKeys?.blur
  checks['animación de un clic'] = (blurTrack()?.keys.length === 2 && blurTrack()!.keys[0][1] === 0.03 && blurTrack()!.keys[1][1] === 0) || JSON.stringify(blurTrack())
  const stage = () => {
    const canvas = document.querySelector<HTMLCanvasElement>('.stage canvas')!
    const copy = new OffscreenCanvas(160, 90)
    const g = copy.getContext('2d')!
    g.drawImage(canvas, 0, 0, 160, 90)
    return g.getImageData(0, 0, 160, 90).data.join()
  }
  player.seek(layer().at + 0.02)
  await sleep(900)
  const blurred = stage()
  await platform.snap('animada-inicio')
  player.seek(layer().at + 1.6)
  await sleep(900)
  checks['el visor cambia con el tiempo'] = stage() !== blurred
  await platform.snap('animada-despues')

  // Una clave a mano con el rombo y su valor desde el deslizador.
  await openCards()
  const diamond = () => panel().querySelector<HTMLButtonElement>('.key-toggle')!
  diamond().click()
  await sleep(500)
  checks['el rombo pone una clave en el cursor'] = blurTrack()!.keys.length === 3 || JSON.stringify(blurTrack())
  const range = panel().querySelector<HTMLInputElement>('#fx-blur')!
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(range, '20')
  range.dispatchEvent(new Event('input', { bubbles: true }))
  range.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }))
  await sleep(500)
  checks['el deslizador escribe en esa clave'] = (blurTrack()!.keys.length === 3 && Math.abs(blurTrack()!.keys[2][1] - 0.02) < 0.001) || JSON.stringify(blurTrack())
  checks['las claves se listan'] = panel().querySelectorAll('.key-times button').length === 3
  panel().querySelector('.layer-fx')!.scrollIntoView({ block: 'start' })
  await sleep(300)
  await platform.snap('animar-panel')
  checks['animación: nada se sale'] = spilled().join(' | ') || true
  diamond().click()
  await sleep(400)
  checks['el mismo rombo la quita'] = blurTrack()!.keys.length === 2

  // Dividida, la segunda parte sigue donde iba la animación.
  const cut = layer().at + 0.4
  const wanted = fxAt(layer().title!.fx, layer().title!.fxKeys, layer().from + 0.4)!.blur!
  player.seek(cut)
  await sleep(400)
  commands.splitAt(player.time, text)
  await sleep(600)
  const second = state().items.find((i) => i.id !== text && i.title?.fxKeys && Math.abs(i.at - cut) < 0.1)
  const composed = second && currentComposition().tracks.flat().find((l) => l.clipId === second.id)?.title
  const got = composed && fxAt(composed.fx, composed.fxKeys, (composed.fxShift ?? 0))!.blur!
  checks['al dividir sigue la animación'] = (got !== undefined && Math.abs(got - wanted) < 0.003) || `${got} frente a ${wanted}`

  // Un corte pasado el final de la animación: ese tramo ya no cambia.
  player.seek(second!.at + 1.4)
  await sleep(400)
  commands.splitAt(player.time, second!.id)
  await sleep(600)

  // Lo que se prepararía al exportar: cuadro a cuadro mientras cambia y una sola imagen cuando ya no.
  useStore.setState({ queue: [] })
  await queueExport({ ...PRESETS.find((x) => x.settings.mode === 'full')!.settings, name: 'animada', folder: '' })
  const shots = state().queue[0]?.job.titles ?? []
  const moving = shots.filter((x) => x.motion && x.title.fxKeys?.blur)
  const still = shots.filter((x) => !x.motion && x.title.color === '#ff8030')
  checks['al exportar va cuadro a cuadro mientras cambia'] = moving.length > 0 || JSON.stringify(shots.map((x) => [x.title.text, Boolean(x.motion)]))
  checks['y quieta con su último valor después'] = still.some((x) => !x.title.fxKeys && !x.title.fx?.blur) || still.length + ' quietas'
  useStore.setState({ queue: [] })

  // Colores que cambian: la capa pasa de uno a otro y la luz también.
  addTitle()
  await sleep(900)
  const painted = state().selection[0]
  const word = () => state().items.find((i) => i.id === painted)!
  useStore.setState({ inspectorTab: 'style' })
  await sleep(400)
  player.seek(word().at + 0.05)
  await sleep(600)
  await add('color:color')
  await openCards()
  const swatch = () => panel().querySelector<HTMLInputElement>('input[type=color][aria-label="Color en el cursor"]')!
  const paintWith = async (input: HTMLInputElement, color: string) => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, color)
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await sleep(500)
  }
  await paintWith(swatch(), '#ff0000')
  player.seek(word().at + 2)
  await sleep(600)
  await paintWith(swatch(), '#0000ff')
  const tints = () => word().title!.colorKeys?.color
  checks['dos claves de color'] = (tints()?.keys.length === 2 && tints()!.keys[0][1] === '#ff0000' && tints()!.keys[1][1] === '#0000ff') || JSON.stringify(tints())
  const middle = titleAt(word().title!, (tints()!.keys[0][0] + tints()!.keys[1][0]) / 2).color
  checks['a medio camino, mezclado'] = /^#[6-9a][0-9a-f]00[6-9a][0-9a-f]$/.test(middle) || middle
  player.seek(word().at + 0.05)
  await sleep(900)
  const red = stage()
  player.seek(word().at + 2)
  await sleep(900)
  checks['el visor cambia de color'] = stage() !== red
  await add('glow')
  const glowDiamond = () => panel().querySelector<HTMLButtonElement>('[aria-label="Poner clave: Color de la luz"]')
  glowDiamond()?.click()
  await sleep(500)
  checks['la luz también tiene claves de color'] = word().title!.colorKeys?.['glow.color']?.keys.length === 1 || JSON.stringify(word().title!.colorKeys)
  await platform.snap('colores-animados')
  checks['colores: nada se sale'] = spilled().join(' | ') || true

  // Propiedades en un video: se ven, se animan y se preparan para exportar (sin exportar).
  const video = () => state().clips[0]
  useStore.setState({ selection: [video().id], inspectorTab: 'color' })
  player.seek(0.05)
  await sleep(900)
  const clean = stage()
  // En un video, las propiedades están en la tarjeta «Color», pestaña «Efectos de capa».
  await openCards('Efectos de capa')
  const offered = [...panel().querySelectorAll<HTMLOptionElement>('[aria-label="Añadir propiedad"] option')].map((o) => o.value).filter(Boolean)
  checks['en video se ofrecen las de luz, color y desenfoque'] = offered.join() === 'blur,brightness,contrast,saturation,hue' || offered.join()
  const changed: string[] = []
  for (const id of offered) {
    commands.setClipFx(new Set([video().id]), undefined, undefined)
    await sleep(500)
    const before = stage()
    await add(id)
    await sleep(600)
    if (stage() === before) changed.push(id)
  }
  checks['cada una cambia el video en el visor'] = changed.length === 0 || changed.join()
  commands.setClipFx(new Set([video().id]), { blur: 0.04 }, undefined)
  await sleep(500)
  await choose('Animación de Desenfoque', 'fall')
  checks['el desenfoque del video queda animado'] = video().fxKeys?.blur?.keys.length === 2 || JSON.stringify(video().fxKeys)
  player.seek(0.02)
  await sleep(900)
  const soft = stage()
  player.seek(2)
  await sleep(900)
  const sharp = stage()
  checks['el video se enfoca con el tiempo'] = soft !== sharp
  await platform.snap('video-propiedades')
  checks['video: nada se sale'] = spilled().join(' | ') || true
  useStore.setState({ queue: [] })
  await queueExport({ ...PRESETS.find((x) => x.settings.mode === 'full')!.settings, name: 'con-video', folder: '' })
  const animatedLayers = (state().queue[0]?.job.picture ?? []).flatMap((c) => c.layers ?? []).filter((l) => l.motion)
  checks['al exportar el video lleva sus números por cuadro'] = animatedLayers.length > 0 || 'ninguna'
  useStore.setState({ queue: [] })
  commands.setClipFx(new Set([video().id]), undefined, undefined)
  await sleep(500)
  player.seek(0.05)
  await sleep(900)
  checks['quitadas, el video vuelve a como era'] = stage() === clean

  // Efectos: una sola forma de ponerlos.
  useStore.setState({ section: 'effects', selection: [] })
  await sleep(900)
  const library = () => document.querySelector<HTMLElement>('.library')!
  checks['ya no hay dos botones de dónde ponerlo'] = !library().textContent!.includes('Como capa')
  const tile = (name: string) => [...library().querySelectorAll<HTMLElement>('button')].find((b) => b.textContent!.trim() === name || b.getAttribute('aria-label') === name)!
  const layers = () => state().items.filter((i) => i.mediaId === 'adjustment')
  player.seek(0.5)
  await sleep(300)
  const dim = stage()
  tile('Brillo').click()
  await sleep(900)
  checks['y la capa se ve en la imagen'] = stage() !== dim
  checks['sin nada elegido crea una capa de ajuste'] = (layers().length === 1 && layers()[0].fx?.brightness !== undefined) || JSON.stringify(layers().map((l) => l.fx))
  useStore.setState({ selection: [painted] })
  await sleep(300)
  commands.setTitle(new Set([painted]), { fx: undefined, fxKeys: undefined, colorKeys: undefined })
  tile('Glow').click()
  await sleep(700)
  checks['en un texto, el glow es suyo'] = (word().title!.fx?.glow !== undefined && layers().length === 1) || JSON.stringify(word().title!.fx)
  useStore.setState({ selection: [video().id], inspectorTab: 'video' })
  await sleep(300)
  player.seek(2)
  await sleep(700)
  tile('Glow').click()
  await sleep(900)
  const glowing = () => video().effects?.find((e) => e.id === 'glow')
  checks['en un video, glow en el clip'] = Boolean(glowing()) || JSON.stringify(video().effects)
  checks['y sin movimiento'] = video().effects?.every((e) => !e.id.startsWith('a-')) || JSON.stringify(video().effects)
  const soft1 = stage()
  commands.tuneEffect(new Set([video().id]), 'glow', {}, ['size', 3])
  await sleep(900)
  const soft2 = stage()
  checks['el tamaño del glow cambia la imagen'] = soft1 !== soft2
  commands.tuneEffect(new Set([video().id]), 'glow', { tint: '#ff2000' })
  await sleep(900)
  checks['y su color'] = stage() !== soft2
  await platform.snap('efectos-glow')
  // Soltado sobre una pieza, solo a ella; en un hueco, capa de ajuste.
  const piece = state().items.find((i) => i.title?.graphic?.kind === 'prod-card')!
  dropFx('effect', 'vignette', piece.at + 0.2, piece.lane)
  await sleep(700)
  const worn = () => state().items.find((i) => i.id === piece.id)!.effects ?? []
  checks['arrastrado sobre una pieza, solo a ella'] = (worn().length > 0 && layers().length === 1) || `${worn().length} efectos, ${layers().length} capas`
  dropFx('effect', 'negative', 1, 20)
  await sleep(700)
  checks['en un hueco, capa de ajuste'] = layers().length === 2 || `${layers().length}`

  // Las fotos de una pieza: se ven las que enseña y se cambian ahí mismo.
  useStore.setState({ section: 'media', selection: [piece.id], inspectorTab: 'text' })
  await sleep(1500)
  const mine = () => state().items.find((i) => i.id === piece.id)!.title!.graphic!
  const shown = () => [...panel().querySelectorAll<HTMLButtonElement>('.photo-grid.numbered button')]
  checks['se ven las fotos de ejemplo'] = shown().length > 0 || 'ninguna'
  shown()[0]?.click()
  await sleep(600)
  await platform.snap('fotos-pieza')
  const options = [...panel().querySelectorAll<HTMLButtonElement>('[aria-label="Ejemplos"] button')]
  const other = options.find((b) => b.getAttribute('aria-label') === 'ramo-flores') ?? options[1]
  other?.click()
  await sleep(900)
  checks['se cambia desde el panel'] = mine().images?.[0] === 'muestra:ramo-flores' || JSON.stringify(mine().images)
  const saved = serialize(state().order, state().clips, state().items, (id) => state().media[id]?.info.path || undefined)
  checks['la de ejemplo se guarda con el proyecto'] = JSON.stringify(saved).includes('muestra:ramo-flores') || 'no está'
  checks['fotos: nada se sale'] = spilled().join(' | ') || true
  await addGraphic(graphicTitle('nt-stack'), 0)
  await sleep(1200)
  useStore.setState({ inspectorTab: 'text' })
  await sleep(500)
  checks['la aplicación del aviso se elige con su icono'] = panel().querySelectorAll('.icon-grid canvas').length > 8 || `${panel().querySelectorAll('.icon-grid canvas').length}`
  await platform.snap('iconos-pieza')

  // La barra del timeline: acercando aparece recorrido y arrastrarla mueve la vista.
  const track = () => document.querySelector<HTMLElement>('.timeline-scroll-track')!
  const thumb = () => document.querySelector<HTMLElement>('.timeline-scroll-thumb')!
  checks['hay barra horizontal'] = Boolean(track())
  timelineView.fit()
  await sleep(300)
  const whole = thumb().getBoundingClientRect().width
  timelineView.zoom(6)
  await sleep(300)
  checks['al acercar el asa se acorta'] = thumb().getBoundingClientRect().width < whole * 0.6 || `${thumb().getBoundingClientRect().width} de ${whole}`
  timelineView.scrollTo(0)
  await sleep(200)
  const box = track().getBoundingClientRect()
  await platform.mouse('mousePressed', box.right - 6, box.top + 5)
  await platform.mouse('mouseReleased', box.right - 6, box.top + 5)
  await sleep(400)
  checks['un clic al final lleva la vista allí'] = timelineView.scroll > 1 || `${timelineView.scroll}`
  const at = timelineView.scroll
  const handle = thumb().getBoundingClientRect()
  await platform.mouse('mousePressed', handle.left + handle.width / 2, handle.top + 4)
  await platform.mouse('mouseMoved', handle.left + handle.width / 2 - 160, handle.top + 4)
  await platform.mouse('mouseReleased', handle.left + handle.width / 2 - 160, handle.top + 4)
  await sleep(400)
  checks['arrastrar el asa desplaza'] = timelineView.scroll < at - 0.2 || `${at} → ${timelineView.scroll}`
  await platform.snap('barra-timeline')

  await addGraphic(graphicTitle('bg-waves'), 0)
  await sleep(1200)
  checks['fondo: sin tarjeta vacía'] = !cardTitles().includes('Contenido') || cardTitles().join()

  // El anuncio de música en capas: las fotos son formas y se cambian en «Contenido».
  const music = READY.find((r) => r.id === 'music')!
  const planned = music.plan([])
  await openReady(music.name, music.plan)
  await sleep(2500)
  const layered = () => state().items.filter((i) => i.title)
  checks['anuncio de música: todas sus capas'] = layered().length === planned.items.length || `${layered().length} de ${planned.items.length}`
  checks['en 4:5'] = state().format === '4:5' || state().format
  const cover = layered().find((i) => i.name === 'Portada A: delante')!
  player.seek(cover.at + 0.6)
  useStore.setState({ section: 'media', selection: [cover.id], inspectorTab: 'text' })
  await sleep(1500)
  await openCards()
  checks['la foto de una forma sale en «Contenido»'] = Boolean(panel().querySelector('.photo-grid.numbered canvas')) || cardTitles().join()
  const choice = [...panel().querySelectorAll<HTMLButtonElement>('[aria-label="Ejemplos"] button')].find((b) => b.getAttribute('aria-label') === 'ramo-flores')
  choice?.click()
  await sleep(900)
  const photos = layered().filter((i) => i.name?.startsWith('Portada A')).map((i) => i.title!.shape!.photo)
  checks['y se cambia en todas las capas que la llevan'] = photos.every((x) => x === 'muestra:ramo-flores') || photos.join()
  checks['foto de forma: nada se sale'] = spilled().join(' | ') || true
  await platform.snap('musica-panel')
  const kept = serialize(state().order, state().clips, state().items, (id) => state().media[id]?.info.path || undefined)
  checks['y se guarda'] = JSON.stringify(kept).includes('muestra:ramo-flores') || 'no está'
  useStore.setState({ selection: [] })
  for (const at of [0.2, 1.4, 5.6, 10.4]) {
    player.seek(at)
    await sleep(900)
    await platform.snap(`musica-${Math.round(at * 10)}`)
  }
  // Hoja de cuadros, para compararla con la referencia.
  const sheet = document.createElement('div')
  sheet.style.cssText = 'position:fixed;inset:0;z-index:9999;background:#333;display:grid;grid-template-columns:repeat(6,216px);grid-auto-rows:270px;gap:4px;padding:4px'
  document.body.append(sheet)
  for (const times of [[0.1, 1.4, 1.8, 2.4, 2.63, 3.7], [4.5, 5.6, 6.6, 7.05, 7.8, 8.6], [9.2, 9.8, 10.5, 11.0, 11.2, 11.65]]) {
    for (const at of times) {
      const frame = document.createElement('canvas')
      frame.width = 432
      frame.height = 540
      frame.style.cssText = 'width:216px;height:270px'
      paintPlan(frame, planned, at)
      sheet.append(frame)
    }
    await sleep(1200)
    ;[...sheet.querySelectorAll('canvas')].forEach((frame, i) => paintPlan(frame, planned, times[i]))
    await sleep(300)
    await platform.snap(`hoja-musica-${Math.round(times[0] * 10)}`)
    sheet.replaceChildren()
  }
  sheet.remove()

  // Materiales: se eligen en «Estilo», cambian la imagen y se guardan.
  const line = layered().find((i) => i.name === 'Frase: línea 1')!
  player.seek(1.4)
  useStore.setState({ selection: [line.id], inspectorTab: 'style' })
  await sleep(1200)
  await openCards()
  checks['el material se elige en «Estilo»'] = Boolean(panel().querySelector('[aria-label="Material"] select')) || cardTitles().join()
  const plain = stage()
  commands.setTitle(new Set([line.id]), { material: materialOf('metal') })
  await sleep(1200)
  checks['el metal cambia la imagen'] = stage() !== plain
  checks['sale la fila de metales'] = panel().querySelectorAll('[aria-label="Metales"] button').length === 6 || 'no'
  checks['material: nada se sale'] = spilled().join(' | ') || true
  await platform.snap('material-panel')
  const metal = stage()
  commands.setTitle(new Set([line.id]), { material: materialOf('liquid') })
  await sleep(1200)
  checks['el cristal líquido también'] = stage() !== metal && stage() !== plain
  const withGlass = serialize(state().order, state().clips, state().items, (id) => state().media[id]?.info.path || undefined)
  checks['el material se guarda'] = JSON.stringify(withGlass).includes('"kind":"liquid"') || 'no está'
  // Un material sin nada que pintar (un texto que aún no aparece) tiene que poder guardarse al exportar.
  const nothing = new OffscreenCanvas(64, 64)
  nothing.getContext('2d')
  checks['un material vacío se exporta'] = await applyMaterial(nothing, materialOf('metal'))
    .convertToBlob()
    .then((blob) => blob.size > 0)
    .catch((e: Error) => e.message)

  // El rombo del material: una clave en el cursor.
  commands.setTitle(new Set([line.id]), { material: materialOf('metal') })
  await sleep(600)
  await openCards()
  panel().querySelector<HTMLButtonElement>('[aria-label="Poner clave: Relieve"]')?.click()
  await sleep(500)
  const keyed = state().items.find((i) => i.id === line.id)!.title!
  checks['el material se anima con su rombo'] = Boolean(keyed.materialKeys?.depth?.keys.length) || JSON.stringify(keyed.materialKeys)

  // Una pieza nueva con diseño: se elige en «Estilo» y entra con su sonido y su letra.
  await addGraphic(graphicTitle('ui-button'), 0)
  await sleep(1500)
  useStore.setState({ inspectorTab: 'style' })
  await sleep(700)
  await openCards()
  const lit = state().items.find((i) => i.title?.graphic?.kind === 'ui-button')!
  checks['la pieza nueva trae su letra'] = lit.title!.graphic!.font?.includes('inter') || lit.title!.graphic!.font || 'sin letra'
  checks['y deja elegir el diseño'] = [...panel().querySelectorAll('option')].some((o) => o.textContent === 'Oro') || 'no'
  checks['pieza nueva: nada se sale'] = spilled().join(' | ') || true
  await platform.snap('pieza-luz')
  useStore.setState({ section: 'graphics', selection: [] })
  await sleep(3500)
  await platform.snap('galeria-todo')
  await chooseOption('Luz y cristal')
  await sleep(5000)
  await platform.snap('galeria-luz')

  // Enlazar capas y la curva entre claves, desde el panel.
  const two = state().items.filter((i) => i.title?.shape && i.lane > 0).slice(0, 2)
  const [guide, child] = two
  player.seek(child.at + 0.1)
  useStore.setState({ section: 'media', selection: [child.id], inspectorTab: 'more' })
  await sleep(1000)
  await openCards()
  const rowOf = (label: string) => [...panel().querySelectorAll<HTMLElement>('.link-controls label')].find((l) => l.textContent!.startsWith(label))
  checks['salen «Seguir a» y «Recortar con»'] = Boolean(rowOf('Seguir a') && rowOf('Recortar con')) || cardTitles().join()
  commands.setFollow(child.id, guide.id)
  commands.setMatte(child.id, guide.id, true)
  await sleep(700)
  const linked = state().items.find((i) => i.id === child.id)!
  checks['queda enlazada y recortada'] = Boolean(linked.follow && linked.matte?.invert) || JSON.stringify([linked.follow, linked.matte])
  checks['enlaces: nada se sale'] = spilled().join(' | ') || true
  const savedLinks = JSON.stringify(serialize(state().order, state().clips, state().items, (id) => state().media[id]?.info.path || undefined))
  checks['los enlaces se guardan'] = savedLinks.includes('"follow":{') && savedLinks.includes('"matte":{')
  commands.setFollow(child.id, null)
  commands.setMatte(child.id, null)
  useStore.setState({ items: state().items.map((i) => (i.id === child.id ? { ...i, keys: [{ at: 0, x: 0, y: 0, zoom: 1, rotate: 0, opacity: 1 }, { at: Math.max(0.1, i.to - i.from), x: 0.2, y: 0, zoom: 1, rotate: 0, opacity: 1 }] } : i)), inspectorTab: 'motion' })
  await sleep(1000)
  await openCards()
  checks['sale la curva entre claves'] = Boolean(panel().querySelector('.key-curve svg')) || cardTitles().join()
  ;[...panel().querySelectorAll<HTMLButtonElement>('.key-curve .chip')].find((c) => c.textContent === 'Golpe seco')?.click()
  await sleep(600)
  checks['la curva elegida queda en la clave'] = state().items.find((i) => i.id === child.id)!.keys![0].curve?.[0] === 0.87 || 'no'
  panel().querySelector('.key-curve')?.scrollIntoView({ block: 'center' })
  await sleep(400)
  checks['curva: nada se sale'] = spilled().join(' | ') || true
  await platform.snap('curva')

  // Cualquier propiedad, desde «Propiedades»: elegirla, animarla y darle su curva.
  await openCards()
  const propBox = () => panel().querySelector<HTMLElement>('.properties')
  const propPick = () => propBox()?.querySelector('select')
  checks['sale la sección de propiedades'] = Boolean(propPick()) || cardTitles().join()
  const edited = () => state().items.find((i) => i.id === child.id)!
  const propSelect = propPick()!
  Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!.call(propSelect, 'shape.width')
  propSelect.dispatchEvent(new Event('change', { bubbles: true }))
  await sleep(500)
  const pressIn = (text: string) => [...propBox()!.querySelectorAll('button')].find((b) => b.textContent!.trim() === text)?.click()
  player.seek(child.at + 0.05)
  await sleep(400)
  pressIn('Animar')
  await sleep(500)
  checks['«Animar» pone la primera clave'] = edited().title!.propKeys?.['shape.width']?.keys.length === 1 || JSON.stringify(edited().title!.propKeys)
  player.seek(child.at + Math.min(1, (child.to - child.from) / 2))
  await sleep(400)
  commands.setProp(child.id, PROPS.find((p) => p.id === 'shape.width')!, 0.9)
  await sleep(600)
  checks['cambiar el valor después deja otra clave'] = edited().title!.propKeys?.['shape.width']?.keys.length === 2 || 'no'
  player.seek(child.at + Math.min(0.4, (child.to - child.from) / 4))
  await sleep(600)
  ;[...propBox()!.querySelectorAll<HTMLButtonElement>('.key-curve .chip')].find((c) => c.textContent === 'Se pasa y vuelve')?.click()
  await sleep(600)
  checks['la propiedad tiene su propia curva'] = edited().title!.propKeys?.['shape.width']?.keys[0][2]?.[1] === 1.56 || JSON.stringify(edited().title!.propKeys)
  const savedProps = JSON.stringify(serialize(state().order, state().clips, state().items, (id) => state().media[id]?.info.path || undefined))
  checks['las propiedades animadas se guardan'] = savedProps.includes('"propKeys":{"shape.width"') || 'no'
  propBox()?.scrollIntoView({ block: 'start' })
  await sleep(500)
  checks['propiedades: nada se sale'] = spilled().join(' | ') || true
  await platform.snap('propiedades-propias')

  // El recorrido curvo: sus botones en «Animar» y los tiradores sobre el visor.
  useStore.setState({ items: state().items.map((i) => (i.id === child.id ? { ...i, channels: undefined, keys: [{ at: 0, x: -0.2, y: 0, zoom: 1, rotate: 0, opacity: 1 }, { at: Math.max(0.2, i.to - i.from), x: 0.2, y: 0, zoom: 1, rotate: 0, opacity: 1 }] } : i)) })
  player.seek(child.at + Math.min(0.3, (child.to - child.from) / 3))
  await sleep(900)
  await openCards()
  const routes = () => [...panel().querySelectorAll<HTMLButtonElement>('.key-path .chip')]
  checks['salen las formas del recorrido'] = routes().length >= 4 || String(routes().length)
  routes().find((c) => c.textContent === 'Curva a un lado')?.click()
  await sleep(700)
  checks['el recorrido queda curvo'] = Boolean(edited().keys?.[0].path) || JSON.stringify(edited().keys)
  const grips = () => document.querySelectorAll<HTMLButtonElement>('.path-handles button')
  checks['el recorrido se ve en el visor con dos tiradores'] = (grips().length === 2 && Boolean(document.querySelector('.path-handles .route'))) || String(grips().length)
  const bent = JSON.stringify(edited().keys![0].path)
  grips()[0]?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', shiftKey: true, bubbles: true }))
  await sleep(600)
  checks['mover un tirador cambia la curva'] = JSON.stringify(edited().keys![0].path) !== bent || bent
  commands.setOrient(child.id, true)
  commands.setKeyBlur(child.id, true)
  await sleep(500)
  const routed = JSON.stringify(serialize(state().order, state().clips, state().items, (id) => state().media[id]?.info.path || undefined))
  checks['recorrido, giro y desenfoque se guardan'] = (routed.includes('"path":[') && routed.includes('"orient":true') && routed.includes('"motionBlur":true')) || 'no'
  panel().querySelector('.key-path')?.scrollIntoView({ block: 'center' })
  await sleep(500)
  checks['recorrido: nada se sale'] = spilled().join(' | ') || true
  await platform.snap('recorrido')

  // El cristal en «Estilo» y la pluma: convertir, editar puntos sobre el visor y animar la figura.
  useStore.setState({ items: state().items.map((i) => (i.id === child.id ? { ...i, keys: undefined, orient: undefined, motionBlur: undefined, look: undefined, title: { ...i.title!, x: 0.5, y: 0.5, propKeys: undefined, shape: { kind: 'rect', width: 0.4, height: 0.3 } } } : i)), inspectorTab: 'style', penEdit: null })
  player.seek(child.at + 0.05)
  await sleep(900)
  await openCards()
  checks['sale el control de cristal en Estilo'] = [...panel().querySelectorAll('label')].some((l) => l.textContent!.startsWith('Cristal: desenfocar')) || cardTitles().join()
  const penButton = (text: string) => [...panel().querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent!.trim() === text)
  penButton('Convertir a puntos')?.click()
  await sleep(600)
  checks['el rectángulo pasa a figura de pluma'] = edited().title!.shape!.kind === 'free' || edited().title!.shape!.kind
  penButton('Editar puntos')?.click()
  await sleep(700)
  const dots = () => document.querySelectorAll<HTMLButtonElement>('.pen-handles .point')
  checks['salen los cuatro puntos en el visor'] = dots().length === 4 || String(dots().length)
  const penTitle = edited().title!
  const penArea = document.querySelector('.stage canvas')!.getBoundingClientRect()
  const penWanted = [penTitle.x - (penTitle.shape!.width * 0.5 * penArea.height) / penArea.width, penTitle.y - penTitle.shape!.height * 0.5]
  const penDot = dots()[0].getBoundingClientRect()
  const penFound = [(penDot.left + penDot.width / 2 - penArea.left) / penArea.width, (penDot.top + penDot.height / 2 - penArea.top) / penArea.height]
  checks['los puntos caen sobre las esquinas de la figura'] = (Math.abs(penFound[0] - penWanted[0]) < 0.02 && Math.abs(penFound[1] - penWanted[1]) < 0.02) || JSON.stringify([penFound, penWanted])
  const firstPoint = JSON.stringify(edited().title!.shape!.points![0])
  dots()[0]?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', shiftKey: true, bubbles: true }))
  await sleep(600)
  checks['mover un punto cambia la figura'] = JSON.stringify(edited().title!.shape!.points![0]) !== firstPoint || firstPoint
  penButton('Punto curvo')?.click()
  await sleep(600)
  checks['un punto curvo trae dos tiradores'] = document.querySelectorAll('.pen-handles .grip').length === 2 || String(document.querySelectorAll('.pen-handles .grip').length)
  penButton('Animar la figura')?.click()
  await sleep(600)
  player.seek(child.at + Math.min(0.5, (child.to - child.from) / 2))
  await sleep(500)
  dots()[1]?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', shiftKey: true, bubbles: true }))
  await sleep(600)
  checks['animar la figura deja dos claves'] = edited().title!.pathKeys?.length === 2 || JSON.stringify(edited().title!.pathKeys?.length)
  checks['pluma: nada se sale'] = spilled().join(' | ') || true
  await platform.snap('pluma')
  useStore.setState({ penEdit: null })

  // Los módulos «Materiales» y «Animaciones».
  const shelf = () => document.querySelector<HTMLElement>('.library')!
  const card = (name: string) => [...shelf().querySelectorAll<HTMLButtonElement>('button.fx-tile')].find((b) => b.querySelector('span')?.textContent === name)
  /** Como la lista llega por tramos, se busca la ficha antes de pulsarla y se deja el buscador limpio. */
  const findCard = async (name: string) => {
    const input = shelf().querySelector<HTMLInputElement>('.module-head input[type="search"]')
    const setter = input ? Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set! : null
    if (input && setter) {
      setter.call(input, name)
      input.dispatchEvent(new Event('input', { bubbles: true }))
      await sleep(400)
    }
    card(name)?.click()
    if (input && setter) {
      setter.call(input, '')
      input.dispatchEvent(new Event('input', { bubbles: true }))
      await sleep(200)
    }
  }
  const openModule = (name: string) => document.querySelector<HTMLButtonElement>(`nav.sections button:is([title="${name}"], [aria-label="${name}"])`)?.click()
  useStore.setState({ selection: [child.id], inspectorTab: 'style' })
  openModule('Materiales')
  await sleep(2500)
  checks['Materiales abre en «Todo» con sus fichas'] = (shelf().querySelectorAll('button.fx-tile').length >= 20 && Boolean(shelf().querySelector('.module-head .filter-button'))) || String(shelf().querySelectorAll('button.fx-tile').length)
  await platform.snap('materiales')
  await findCard('Oro')
  await sleep(700)
  checks['el material se aplica a la forma elegida'] = edited().title!.material?.kind === 'metal' || JSON.stringify(edited().title!.material)
  const layersBefore = state().items.length
  useStore.setState({ selection: [] })
  await sleep(500)
  await findCard('Iridiscente')
  await sleep(1200)
  checks['sin nada elegido, crea una forma con el material'] = (state().items.length === layersBefore + 1 && state().items.some((i) => i.title?.material?.kind === 'iridescent')) || String(state().items.length - layersBefore)
  useStore.setState({ selection: [child.id] })
  openModule('Animaciones')
  await sleep(2500)
  checks['Animaciones abre en «Todo»'] = (Boolean(shelf().querySelector('.module-head .filter-button')) && shelf().querySelectorAll('button.fx-tile').length > 0) || String(shelf().querySelectorAll('button.fx-tile').length)
  await platform.snap('animaciones')
  await findCard('Entra desde la izquierda')
  await sleep(700)
  checks['un recorrido deja sus claves'] = (edited().keys?.[0].x ?? 0) < -0.5 || JSON.stringify(edited().keys)
  useStore.setState({ selection: [] })
  await sleep(500)
  const textsBefore = state().items.length
  await findCard('Suben')
  await sleep(1200)
  const lettered = state().items.find((i) => i.title?.animators?.length)
  checks['una animación letra a letra crea su texto'] = (state().items.length === textsBefore + 1 && Boolean(lettered?.title?.propKeys?.['anim.0.offset'])) || String(state().items.length - textsBefore)
  if (lettered) {
    player.seek(lettered.at + 0.3)
    useStore.setState({ selection: [lettered.id], inspectorTab: 'motion' })
    await sleep(1200)
    await openCards()
    checks['el texto enseña sus animadores'] = Boolean(panel().querySelector('.text-animators details.animator')) || cardTitles().join()
    const add = panel().querySelector<HTMLSelectElement>('.text-animators select')!
    Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!.call(add, 'an-wave-color')
    add.dispatchEvent(new Event('change', { bubbles: true }))
    await sleep(800)
    checks['se suma un segundo animador'] = state().items.find((i) => i.id === lettered.id)!.title!.animators!.length === 2 || 'no'
    panel().querySelector('.text-animators')?.scrollIntoView({ block: 'start' })
    await sleep(500)
    checks['animadores: nada se sale'] = spilled().join(' | ') || true
    await platform.snap('letras')
  }

  // Entrar en un compuesto, cambiar algo dentro, guardar y volver.
  const nestPair = state().items.filter((i) => i.lane > 0 && i.title && !i.title.graphic).slice(-2)
  useStore.setState({ selection: nestPair.map((i) => i.id) })
  commands.compound()
  await sleep(600)
  const nestBox = state().items.find((i) => i.inner)
  const nestOutside = state().items.length
  const nestWritten = () => JSON.stringify(wholeTimeline())
  const nestBefore = nestWritten()
  if (nestBox) {
    await enterCompound(nestBox.id)
    await sleep(1500)
    checks['se entra en un compuesto y se ven sus capas'] = (state().nest.length === 1 && state().items.length === nestPair.length && Boolean(document.querySelector('.compound-bar'))) || `${state().nest.length} · ${state().items.length}`
    checks['dentro, el proyecto sigue entero'] = wholeTimeline().items.length === nestOutside || String(wholeTimeline().items.length)
    const nestFirst = state().items[0]
    commands.setTitle(new Set([nestFirst.id]), { color: '#ff00aa' })
    await sleep(500)
    checks['lo cambiado dentro ya está en lo que se guarda'] = (nestWritten().includes('#ff00aa') && !nestBefore.includes('#ff00aa')) || 'no está'
    await platform.snap('compuesto')
    const nestLayers = () => currentComposition().tracks.flat().length
    const nestAlone = nestLayers()
    useStore.setState({ nestContext: true })
    await sleep(900)
    checks['dentro se puede ver con lo de fuera'] = nestLayers() > nestAlone || `${nestAlone} → ${nestLayers()}`
    useStore.setState({ nestContext: false })
    // Preparar una exportación desde dentro toma el proyecto entero y no saca de donde se está.
    const nestQueued = state().queue.length
    await queueExport({ ...state().settings, mode: 'full', format: 'mp4', codec: 'h264', range: false, name: 'desde-dentro' })
    await sleep(600)
    const nestJob = state().queue.at(-1)
    checks['exportar desde dentro lleva el proyecto entero'] =
      (state().queue.length === nestQueued + 1 && state().nest.length === 1 && state().items.length === nestPair.length && (nestJob?.job.titles.length ?? 0) > nestPair.length) ||
      `cola ${state().queue.length - nestQueued} · niveles ${state().nest.length} · títulos ${nestJob?.job.titles.length}`
    if (nestJob && state().queue.length === nestQueued + 1) unqueue(nestJob.id)
    leaveCompound()
    await sleep(900)
    const nestBack = state().items.find((i) => i.id === nestBox.id)
    checks['al volver, el compuesto lleva el cambio'] = (state().nest.length === 0 && state().items.length === nestOutside && JSON.stringify(nestBack?.inner).includes('#ff00aa')) || 'no'
    undo()
    await sleep(500)
    checks['deshacer quita lo de dentro de una vez'] = !JSON.stringify(state().items.find((i) => i.id === nestBox.id)?.inner).includes('#ff00aa') || 'sigue'
  } else checks['se crea el compuesto'] = `elegidas ${nestPair.length}`

  // Arrastrar un material: en el visor viste lo que hay debajo; en un hueco crea una capa.
  useStore.setState({ selection: [] })
  player.seek(0.6)
  commands.dropMaterial('metal-oro', null, 0.2, 0)
  await sleep(900)
  const dragTarget = state().items.find((i) => i.title?.material?.kind === 'metal' && i.at <= 0.6 && i.id === state().selection[0]) ?? state().items.at(-1)!
  const dragStage = document.querySelector<HTMLCanvasElement>('.stage canvas')!
  const dragBox = dragStage.getBoundingClientRect()
  const dragData = new DataTransfer()
  dragData.setData('application/x-primecut-material', 'orbe-plata')
  useStore.setState({ selection: [] })
  dragStage.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dragData, clientX: dragBox.left + dragBox.width / 2, clientY: dragBox.top + dragBox.height / 2 }))
  await sleep(900)
  const dragged = state().items.find((i) => i.id === dragTarget.id)
  checks['un material soltado en el visor viste lo que hay debajo'] = dragged?.title?.material?.design === 'orbe-plata' || JSON.stringify(dragged?.title?.material ?? 'sin material')
  const dragCount = state().items.length
  commands.dropMaterial('orbe-veteado', null, 0.2, 0)
  await sleep(700)
  const orbLayer = state().items.find((i) => i.title?.material?.design === 'orbe-veteado')
  checks['soltado en un hueco, un orbe crea un círculo'] = (state().items.length === dragCount + 1 && orbLayer?.title?.shape?.kind === 'circle') || `${state().items.length - dragCount} · ${orbLayer?.title?.shape?.kind}`
  await platform.snap('orbes')

  // La biblioteca de los proyectos: se abre y un elemento entra con sus capas.
  useStore.setState({ selection: [] })
  openModule('Gráficos')
  await sleep(900)
  await chooseOption('De plantillas')
  await sleep(3500)
  const projectTiles = [...document.querySelectorAll<HTMLButtonElement>('.library button.fx-tile')]
  checks['«De plantillas» enseña sus elementos'] = projectTiles.length > 20 || String(projectTiles.length)
  const beforeElement = state().items.length
  // Un elemento con varias capas (la ficha dice «nombre · proyecto»).
  const wide = new Set(projectLibrary().elements.filter((e) => e.items.length > 3).map((e) => `${e.name} · ${e.project}`))
  projectTiles.find((b) => wide.has(b.textContent?.trim() ?? ''))?.click()
  await sleep(1800)
  checks['un elemento de un proyecto entra con todas sus capas'] = state().items.length - beforeElement > 3 || String(state().items.length - beforeElement)
  await platform.snap('de-proyectos')
  await arranging(checks)

  useStore.setState({ penEdit: null })
  return { checks }
}
