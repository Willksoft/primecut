/** La prueba de efectos, transiciones y animaciones. Parte de la autoprueba de la aplicación (selftest.ts, que las llama). */
import { newClip, type Clip } from './model/timeline'
import { platform } from './platform'
import { defaultAmount, EFFECTS, TRANSITIONS } from './model/fx'
import type { Item } from './model/connected'
import { BLENDS } from './model/blend'
import { MOTIONS } from './model/anim'
import { familyOf, SYSTEM_FONT } from './model/title'
import { ANIMATED, PARAMS, REST, type ParamName, type Params } from './model/animfx'
import { BULK_EFFECTS } from './model/animfx-bulk'
import { BULK_TRANSITIONS } from './model/ktrans-bulk'
import { ADJUSTMENT } from './model/fx'
import { COMBOS, EASES, ENTRANCES } from './model/motion'
import { FX_DRAG } from './components/Timeline'
import { currentComposition } from './store'
import { duration } from './model/timeline'
import { styled, TITLE, type Title } from './model/title'
import { setScale } from './theme'
import { TEXT_DRAG } from './components/Timeline'
import {
  exportVideo,
  player,
  useStore } from './store'
import { commands } from './commands'
import { timelineView } from './timelineView'

import { markStep, sleep, state, until } from './selftest-shared'

interface LargeEntry {
  id: string
  group: string
}

/** Los números de PARAMS que mueve un efecto de la lista grande en su recorrido. */
function effectOperations(at: (t: number, a: number) => Params): Set<ParamName> {
  const used = new Set<ParamName>()
  for (let t = 0; t <= 5; t += 0.05) {
    for (const [name, value] of Object.entries(at(t, 1)) as [ParamName, number | undefined][]) {
      if (value !== undefined && Math.abs(value - REST[name]) > 1e-6) used.add(name)
    }
  }
  return used
}

/** Los que mueven los dos lados de una transición grande en su recorrido. */
function transitionOperations(at: (p: number) => { a: Params; b: Params }): Set<ParamName> {
  const used = new Set<ParamName>()
  for (let p = 0; p <= 1; p += 0.02) {
    const sides = at(p)
    for (const params of [sides.a, sides.b]) {
      for (const [name, value] of Object.entries(params) as [ParamName, number | undefined][]) {
        if (value !== undefined && Math.abs(value - REST[name]) > 1e-6) used.add(name)
      }
    }
  }
  return used
}

/** Una muestra determinista: la primera de cada grupo y luego las que más operaciones nuevas cubren. */
function sampleLarge<T extends LargeEntry>(entries: T[], operations: Map<string, Set<ParamName>>): T[] {
  const all = new Set<ParamName>()
  for (const set of operations.values()) for (const name of set) all.add(name)
  const chosen = new Map<string, T>()
  for (const entry of entries) if (![...chosen.values()].some((c) => c.group === entry.group)) chosen.set(entry.id, entry)
  const covered = () => {
    const done = new Set<ParamName>()
    for (const entry of chosen.values()) for (const name of operations.get(entry.id) ?? []) done.add(name)
    return done
  }
  for (let missing = [...all].filter((name) => !covered().has(name)); missing.length; missing = [...all].filter((name) => !covered().has(name))) {
    let best: T | undefined
    let fresh = 0
    for (const entry of entries) {
      if (chosen.has(entry.id)) continue
      const count = [...(operations.get(entry.id) ?? [])].filter((name) => missing.includes(name)).length
      if (count > fresh) {
        best = entry
        fresh = count
      }
    }
    if (!best) break
    chosen.set(best.id, best)
  }
  return entries.filter((entry) => chosen.has(entry.id))
}

/** Lo que se queda sin muestrear: operaciones y grupos de una lista grande. */
function uncovered<T extends LargeEntry>(entries: T[], operations: Map<string, Set<ParamName>>, sample: T[]) {
  const all = new Set<ParamName>()
  for (const set of operations.values()) for (const name of set) all.add(name)
  const covered = new Set<ParamName>()
  for (const entry of sample) for (const name of operations.get(entry.id) ?? []) covered.add(name)
  const groups = new Set(sample.map((entry) => entry.group))
  return {
    operations: PARAMS.filter((name) => all.has(name) && !covered.has(name)),
    groups: [...new Set(entries.map((entry) => entry.group))].filter((group) => !groups.has(group)),
  }
}

/** Dos fotos: paneles, zoom y todos los efectos, filtros y transiciones. */
export async function fx() {
  const checks: Record<string, boolean | string> = {}
  await until(() => state().clips.length === 3, 'que entren al timeline')
  await sleep(1000)
  const [a, b, movie] = state().order
  // Las listas grandes se muestrean por operaciones: antes se exportaban cientos de variantes y no cabía.
  const largeEffects = BULK_EFFECTS.map(([group, id, name, at]) => ({ id: `a-x-${id}`, group, name, operations: effectOperations(at) }))
  const effectOperationsById = new Map(largeEffects.map((effect) => [effect.id, effect.operations]))
  const largeEffectSample = sampleLarge(largeEffects, effectOperationsById)
  const largeEffectIds = new Set(largeEffects.map((effect) => effect.id))
  const largeTransitions = BULK_TRANSITIONS.map(({ id, group, name, at }) => ({ id, group, name, operations: transitionOperations(at) }))
  const transitionOperationsById = new Map(largeTransitions.map((transition) => [transition.id, transition.operations]))
  const largeTransitionSample = sampleLarge(largeTransitions, transitionOperationsById)
  const largeTransitionIds = new Set(largeTransitions.map((transition) => transition.id))
  const missingEffects = uncovered(largeEffects, effectOperationsById, largeEffectSample)
  const missingTransitions = uncovered(largeTransitions, transitionOperationsById, largeTransitionSample)
  const missing = [
    ...missingEffects.operations.map((name) => `efecto ${name}`),
    ...missingTransitions.operations.map((name) => `transición ${name}`),
    ...missingEffects.groups.map((group) => `grupo de efectos ${group}`),
    ...missingTransitions.groups.map((group) => `grupo de transiciones ${group}`),
  ]
  checks['las muestras de las listas grandes cubren todas sus operaciones'] = missing.length === 0 || missing.join(', ')
  const still = (media: string, extra: Partial<Clip> = {}): Clip => ({ ...newClip(media, 3600), from: 0, to: 1, ...extra })
  const press = async (selector: string) => {
    document.querySelector<HTMLElement>(selector)!.click()
    await sleep(250)
  }
  /** Escribe en el buscador del módulo, como lo haría una persona, para no depender de la página. */
  const search = async (text: string) => {
    const input = document.querySelector<HTMLInputElement>('.library input[type=search]')!
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, text)
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await sleep(300)
  }
  const tile = async (name: string) => {
    const found = () => [...document.querySelectorAll<HTMLButtonElement>('.library .fx-tile')].find((e) => e.textContent === name)
    if (!found()) await search(name)
    const ready = found()
    if (!ready) throw new Error(`No aparece la ficha «${name}»`)
    return ready
  }
  const section = (name: string) => press(`.sections button[title="${name}"]`)

  // ---- los paneles ponen cosas ----
  useStore.setState({ clips: [still(a), still(b)], items: [], selection: [], past: [], future: [] })
  player.seek(1)
  await sleep(400)
  await section('Transiciones')
  ;(await tile('Círculo abre')).click()
  await sleep(500)
  checks['una transición desde el panel'] = state().clips[1].transition?.id === 'circleopen' || JSON.stringify(state().clips)
  await platform.shot('transiciones')
  await section('Efectos')
  ;(await tile('Viñeta')).click()
  await sleep(300)
  ;(await tile('Grano')).click()
  await sleep(300)
  ;(await tile('Vibración')).click()
  await sleep(500)
  const chosen = () => [...state().clips].find((c) => c.effects?.length)
  // «Viñeta» puede ser el efecto fijo o su versión animada; los tres tienen que quedar puestos igual.
  const combined = chosen()?.effects?.map((e) => e.id).join() ?? ''
  checks['efectos combinados desde el panel'] =
    ['vignette,grain,shake', 'a-vignette,grain,shake'].includes(combined) || JSON.stringify(state().clips.map((c) => c.effects))
  await platform.shot('efectos')
  await section('LUTs')
  ;(await tile('Cine')).click()
  await sleep(500)
  checks['un filtro desde el panel'] = state().clips.some((c) => c.filter?.id === 'cine')
  await platform.shot('filtros')
  commands.undo()
  await sleep(200)
  checks['deshacer quita el filtro'] = !state().clips.some((c) => c.filter)
  setScale(0.85)
  await sleep(600)
  await section('Texto')
  ;(await tile('Neón')).click()
  await sleep(800)
  checks['un estilo de texto desde el panel'] = state().items.some((i) => i.title?.glow)
  await platform.shot('texto')
  const tab = (name: string) => [...document.querySelectorAll<HTMLButtonElement>('.library [role=tab]')].find((e) => e.textContent === name)!
  tab('Animados').click()
  await sleep(600)
  // Las animaciones de texto están en «Movimientos», dentro de la pestaña «Animados».
  ;[...document.querySelectorAll<HTMLButtonElement>('.library button')].find((b) => b.textContent === 'Movimientos')!.click()
  await sleep(600)
  ;(await tile('Máquina de escribir')).click()
  await sleep(2500)
  checks['más de mil animaciones'] = MOTIONS.length >= 1000 || `${MOTIONS.length}`
  checks['una animación desde el panel, en el texto elegido'] =
    (state().items.length === 1 && state().items[0].title?.animIn === 'step|char|forward') || JSON.stringify(state().items.map((i) => i.title))
  checks['se reproduce y se para sola'] = (!player.playing && player.time > state().items[0].at + 0.3) || `${player.playing} ${player.time}`
  await platform.shot('animaciones')
  tab('Estilos').click()
  await sleep(400)
  // Clic y arrastre de verdad en la regla: con la interfaz reducida deben caer donde se apunta.
  const ruler = document.querySelector<HTMLCanvasElement>('.timeline canvas')!.getBoundingClientRect()
  const real = async (kind: 'mousePressed' | 'mouseMoved' | 'mouseReleased', time: number) => {
    await platform.mouse(kind, ruler.left + timelineView.x(time), ruler.top + 8)
    await sleep(150)
  }
  await real('mousePressed', 0.5)
  await real('mouseReleased', 0.5)
  checks['un clic real en la regla cae donde se apunta'] = Math.abs(player.time - 0.5) < 0.05 || `${player.time}`
  await real('mousePressed', 0.5)
  await real('mouseMoved', 1.4)
  await real('mouseReleased', 1.4)
  checks['y arrastrar el cursor también'] = Math.abs(player.time - 1.4) < 0.05 || `${player.time}`
  checks['escala de la interfaz'] = `${window.innerWidth}×${window.innerHeight} de ${screen.width}×${screen.height}`
  // Arrastrar una ficha de texto: qué se lleva y, con un arrastre de verdad, dónde cae.
  const data = new DataTransfer()
  ;(await tile('Amarillo')).dispatchEvent(new DragEvent('dragstart', { bubbles: true, dataTransfer: data }))
  const payload = data.getData(TEXT_DRAG)
  checks['la ficha de texto se puede arrastrar'] = ((await tile('Amarillo')).draggable && payload.includes('#ffd60a')) || payload
  const texts = state().items.length
  for (const kind of ['dragEnter', 'dragOver', 'drop'] as const) {
    await platform.dragAt(kind, ruler.left + timelineView.x(0.4), ruler.top + 40, TEXT_DRAG, payload)
    await sleep(250)
  }
  const dropped = state().items.at(-1)!
  checks['un texto soltado en el timeline cae donde se suelta'] =
    (state().items.length === texts + 1 && dropped.title?.color === '#ffd60a' && Math.abs(dropped.at - 0.4) < 0.05 && dropped.lane > 0) ||
    JSON.stringify(state().items.map((i) => [i.at, i.lane, i.title?.color]))
  commands.undo()
  await sleep(200)
  checks['ancho útil de la ventana'] = window.innerWidth > screen.width * 1.1 || `${window.innerWidth} de ${screen.width}`
  await section('Audio')
  checks['el panel de audio'] = document.querySelector('.library .module-head .menu-button') !== null
  await section('Medios')

  // ---- panel derecho, curvas, color y capas ----
  useStore.setState({ clips: [{ ...newClip(movie, 6) }], items: [], selection: [], past: [], future: [] })
  await sleep(400)
  useStore.setState({ selection: [state().clips[0].id] })
  await sleep(500)
  const tabs = [...document.querySelectorAll('.inspector [role=tab]')].map((e) => e.getAttribute('aria-label'))
  checks['pestañas del panel derecho'] = tabs.join() === 'Básico,Color,Animar,Más' || tabs.join()
  checks['importar es solo el icono'] = document.querySelector('[aria-label="Importar"]')?.textContent === ''
  checks['invertir está en la barra'] = [...document.querySelectorAll('.toolbar button')].some((e) => e.getAttribute('aria-label')?.startsWith('Invertir'))
  await platform.shot('panel')
  const click = async (text: string, scope = '.inspector') => {
    ;[...document.querySelectorAll<HTMLButtonElement>(`${scope} button`)].find((e) => e.textContent!.trim() === text)!.click()
    await sleep(300)
  }
  // La curva de velocidad está en la pestaña «Más».
  document.querySelector<HTMLButtonElement>('.inspector [role=tab][aria-label="Más"]')!.click()
  await sleep(300)
  await click('Héroe')
  const curved = state().clips[0]
  checks['un preajuste de curva cambia la duración'] = (curved.curve?.length === 5 && Math.abs(player.duration - 6) > 0.3) || `${player.duration}`
  // Los apartados recuerdan si se dejaron plegados: se abre el de la curva antes de usar el ratón.
  for (const title of document.querySelectorAll<HTMLButtonElement>('.inspector .section-title[aria-expanded="false"]'))
    if (title.textContent?.startsWith('Curva')) title.click()
  await sleep(300)
  const plot = document.querySelector<SVGSVGElement>('.curve > svg')!
  plot.scrollIntoView({ block: 'center' })
  await sleep(200)
  const box = plot.getBoundingClientRect()
  const points = () => state().clips[0].curve!.length
  // Lejos de los puntos y de los rombos de curvatura, como haría una persona sobre el fondo.
  plot.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, clientX: box.left + box.width * 0.2, clientY: box.top + box.height * 0.5 }))
  await sleep(300)
  checks['doble clic añade un punto a la curva'] = points() === 6 || `${points()}`
  const dot = plot.querySelector<SVGCircleElement>('circle[aria-label="Punto 2 de la curva"]')!.getBoundingClientRect()
  const before = state().clips[0].curve![1][1]
  await platform.mouse('mousePressed', dot.left + dot.width / 2, dot.top + dot.height / 2)
  await sleep(100)
  await platform.mouse('mouseMoved', dot.left + dot.width / 2, dot.top - 20)
  await sleep(100)
  await platform.mouse('mouseReleased', dot.left + dot.width / 2, dot.top - 20)
  await sleep(300)
  checks['arrastrar un punto cambia su velocidad'] = state().clips[0].curve![1][1] > before * 1.2 || `${before} → ${state().clips[0].curve![1][1]}`
  await platform.shot('curva')
  await click('Ninguna')

  document.querySelector<HTMLButtonElement>('.inspector [role=tab][aria-label="Color"]')!.click()
  await sleep(300)
  // Los apartados recuerdan si se dejaron plegados: se abren los que se van a usar.
  for (const title of document.querySelectorAll<HTMLButtonElement>('.inspector .section-title[aria-expanded="false"]'))
    if (title.textContent?.startsWith('Ruedas')) title.click()
  await sleep(300)
  const disc = document.querySelector<HTMLElement>('[aria-label="Color de sombras"]')!
  disc.scrollIntoView({ block: 'center' })
  await sleep(200)
  const wheel = disc.getBoundingClientRect()
  await platform.mouse('mousePressed', wheel.left + wheel.width * 0.5, wheel.top + wheel.height * 0.15)
  await platform.mouse('mouseReleased', wheel.left + wheel.width * 0.5, wheel.top + wheel.height * 0.15)
  await sleep(300)
  checks['la rueda de sombras cambia el color'] = (state().clips[0].color?.shadows?.y ?? 0) < -0.5 || JSON.stringify(state().clips[0].color)
  await click('Ver la parada RGB')
  await sleep(500)
  const scope = document.querySelector<HTMLCanvasElement>('canvas.scope')!
  checks['la parada RGB dibuja la imagen'] = scope.getContext('2d')!.getImageData(0, 0, scope.width, scope.height).data.some((v, i) => i % 4 === 3 && v > 100)
  await platform.shot('color')
  // ---- animaciones sin keyframes ----
  document.querySelector<HTMLButtonElement>('.inspector [role=tab][aria-label="Animar"]')!.click()
  await sleep(500)
  checks['la pestaña Animar abre sus controles'] = document.querySelector('.inspector .motion') !== null && state().inspectorTab === 'motion'
  const tileIn = (name: string) => [...document.querySelectorAll<HTMLButtonElement>('.motion .fx-tile')].find((e) => e.textContent === name)!
  tileIn('Acercar').click()
  await sleep(2200)
  const motion = () => state().clips[0].motion
  checks['elegir una animación la pone y la enseña'] = (motion()?.in?.id === 'zoomin' && !player.playing && player.time > 0.3) || `${JSON.stringify(motion())} ${player.time}`
  const set = async (id: string, value: number) => {
    const input = document.querySelector<HTMLInputElement>(`#${id}`)!
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, String(value))
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await sleep(250)
  }
  await set('motion-amount', 80)
  await set('motion-duration', 2)
  ;[...document.querySelectorAll<HTMLButtonElement>('.eases button')].find((e) => e.textContent === 'Rebote')!.click()
  await sleep(2800)
  checks['intensidad, duración y comportamiento'] =
    (motion()!.in!.amount === 0.8 && motion()!.in!.duration === 2 && motion()!.in!.ease === 'bounce') || JSON.stringify(motion())
  await set('motion-position', 1.44)
  checks['la posición mueve la reproducción'] = Math.abs(player.time - 1.44) < 0.05 || `${player.time}`
  await platform.shot('animar')
  commands.setMotion(new Set([state().clips[0].id]), 'in', undefined)
  await sleep(300)
  document.querySelector<HTMLButtonElement>('.inspector [role=tab][aria-label="Color"]')!.click()
  await sleep(300)
  commands.togglePart(new Set([state().clips[0].id]), 'color')
  await sleep(200)
  checks['apagar el color lo quita sin borrarlo'] =
    (currentComposition().segments[0].layers[0].color === undefined && Boolean(state().clips[0].color)) || 'sigue'
  await click('Ocultar la parada RGB')

  await section('Efectos')
  await sleep(600)
  const first = (await tile('Temblor')).querySelector('canvas')!
  // Solo se anima lo que está a la vista: se lleva la ficha al centro como haría una persona.
  first.scrollIntoView({ block: 'center' })
  await sleep(400)
  const pixels = () => first.getContext('2d')!.getImageData(0, 0, 128, 128).data.reduce((sum, v, i) => sum + (i % 97 === 0 ? v : 0), 0)
  const one = pixels()
  await sleep(500)
  checks['las miniaturas de efectos animados se mueven'] = pixels() !== one || `${one}`
  await platform.shot('animados')
  useStore.setState({ clips: [{ ...newClip(movie, 6) }], items: [], selection: [], past: [], future: [] })
  await sleep(600)
  {
    const data = new DataTransfer()
    ;(await tile('Glitch')).dispatchEvent(new DragEvent('dragstart', { bubbles: true, dataTransfer: data }))
    const canvas = document.querySelector<HTMLCanvasElement>('.timeline canvas')!.getBoundingClientRect()
    for (const kind of ['dragEnter', 'dragOver', 'drop'] as const) {
      await platform.dragAt(kind, canvas.left + timelineView.x(1), canvas.top + 40, FX_DRAG.effect, data.getData(FX_DRAG.effect))
      await sleep(200)
    }
    await sleep(300)
  }
  const layer = state().items[0]
  checks['un efecto soltado arriba crea una capa'] =
    (layer?.mediaId === ADJUSTMENT && layer.effects?.[0].id === 'a-glitch' && layer.lane > 0 && Math.abs(layer.at - 1) < 0.1) ||
    JSON.stringify(state().items)
  await platform.shot('capa')
  await section('Medios')

  // ---- arrastrar transiciones, efectos y filtros ----
  useStore.setState({ clips: [still(a), still(b)], items: [], selection: [], past: [], future: [] })
  await sleep(600)
  const canvasBox = () => document.querySelector<HTMLCanvasElement>('.timeline canvas')!.getBoundingClientRect()
  const main = () => canvasBox().top + (document.querySelector('[aria-label="Silenciar Principal"]')!.getBoundingClientRect().top - canvasBox().top) + 8
  const drop = async (panel: string, name: string, time: number) => {
    await section(panel)
    const data = new DataTransfer()
    ;(await tile(name)).dispatchEvent(new DragEvent('dragstart', { bubbles: true, dataTransfer: data }))
    const type = data.types[0]
    for (const kind of ['dragEnter', 'dragOver', 'drop'] as const) {
      await platform.dragAt(kind, canvasBox().left + timelineView.x(time), main(), type, data.getData(type))
      await sleep(200)
    }
    await sleep(300)
  }
  await drop('Transiciones', 'Fundido', 1.05)
  checks['una transición arrastrada al corte'] = state().clips[1].transition?.id === 'fade' || JSON.stringify(state().clips.map((c) => c.transition))
  await drop('Efectos', 'Negativo', 0.4)
  const droppedEffect = state().clips[0].effects?.[0].id
  checks['un efecto arrastrado a su clip'] = ((droppedEffect === 'negative' || droppedEffect === 'a-negative') && !state().clips[1].effects) || JSON.stringify(state().clips.map((c) => c.effects))
  await drop('LUTs', 'Noir', 1.6)
  checks['un filtro arrastrado a su clip'] = (state().clips[1].filter?.id === 'noir' && !state().clips[0].filter) || JSON.stringify(state().clips.map((c) => c.filter))

  // ---- fuentes y fusión ----
  const families = await platform.fonts()
  checks['fuentes del sistema'] = families.length > 40 || `${families.length}`
  const board = new OffscreenCanvas(400, 80).getContext('2d')!
  const width = (family: string) => {
    board.font = `32px ${family}`
    return board.measureText('Prime Cut Pro mmmiii 123').width
  }
  const fallback = width('"no existe esta letra", "Segoe UI"')
  const distinct = families.filter((f) => width(familyOf({ font: SYSTEM_FONT + f } as Title)) !== fallback).length
  checks['y se dibujan con su letra'] = distinct > families.length * 0.8 || `${distinct} de ${families.length}`

  // ---- zoom ----
  timelineView.setLevel(1)
  await sleep(200)
  checks['el timeline se acerca hasta ver cuadros'] = Math.abs(timelineView.scale - 3000) < 1 || `${timelineView.scale}`
  timelineView.setLevel(0)
  await sleep(200)
  checks['y se aleja más allá de caber'] = timelineView.scale * 2 < timelineView.width || `${timelineView.scale}`
  timelineView.fit()
  // Alargar o mover clips no cambia la escala del timeline.
  {
    const scale = timelineView.scale
    const kept = state().clips
    useStore.setState({ clips: [...kept, { ...kept[kept.length - 1], id: 999_999 }] })
    await sleep(200)
    checks['añadir o mover clips no reescala el timeline'] = timelineView.scale === scale || `${scale} → ${timelineView.scale}`
    useStore.setState({ clips: kept })
    await sleep(200)
  }
  const stage = document.querySelector<HTMLCanvasElement>('.stage canvas')!
  const look = JSON.stringify(state().clips.map((c) => c.look))
  stage.dispatchEvent(new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaY: -400, clientX: 400, clientY: 200 }))
  await sleep(200)
  checks['la rueda acerca el visor sin tocar el encuadre'] =
    (stage.style.transform.includes('scale(2.7') && JSON.stringify(state().clips.map((c) => c.look)) === look) || stage.style.transform
  await platform.shot('visor')
  await press('[aria-label="Ver la imagen entera"]')
  checks['volver a la imagen entera'] = stage.style.transform === ''

  // ---- un texto quieto junto a otro que se descifra no deja el visor en negro ----
  {
    const failed: string[] = []
    const note = (e: ErrorEvent) => failed.push(e.message)
    window.addEventListener('error', note)
    const text = (content: string, y: number, extra: Partial<Title>, lane: number): Item => ({
      ...newClip(TITLE, 3600),
      from: 0,
      to: 3,
      muted: true,
      title: { ...styled('destino', content), y, ...extra },
      at: 0,
      lane,
    })
    useStore.setState({
      clips: [{ ...still(a), to: 3 }],
      items: [text('QUIETO', 0.3, {}, 1), text('DESCIFRANDO', 0.7, { animIn: 'scramble|char|edges', animTime: 1.5 }, 2)],
      selection: [],
    })
    await sleep(300)
    player.seek(0)
    await sleep(300)
    await player.play()
    await sleep(2200)
    player.pause()
    player.seek(0.5)
    await sleep(500)
    const view = new OffscreenCanvas(32, 18).getContext('2d')!
    view.drawImage(document.querySelector<HTMLCanvasElement>('.stage canvas')!, 0, 0, 32, 18)
    const light = view.getImageData(0, 0, 32, 18).data.reduce((sum, v, i) => (i % 4 === 3 ? sum : sum + v), 0) / (32 * 18 * 3)
    window.removeEventListener('error', note)
    checks['texto que se descifra junto a otro: sin errores ni visor en negro'] = (!failed.length && light > 30) || `${light.toFixed(0)} ${failed[0]}`
  }

  // ---- igual al exportar ----
  const cases: { name: string; time: number }[] = []
  const clips: Clip[] = []
  const add = (name: string, clip: Clip, at = 0.5) => {
    cases.push({ name, time: clips.length + at })
    clips.push(clip)
  }
  for (const { id } of EFFECTS)
    if (id !== 'grain' && id !== 'shake') add(`efecto ${id}`, still(a, { effects: [{ id, amount: defaultAmount(id) }] }))
  for (const id of ['bn', 'cine', 'vintage']) add(`filtro ${id}`, still(a, { filter: { id, amount: 0.8 } }))
  // LUTs de tabla: los mismos bytes en la vista previa y al exportar.
  for (const id of ['teal-calido', 'alpes', 'bn-duotono']) add(`lut ${id}`, still(a, { filter: { id, amount: 0.85 } }))
  add('sin nada', still(a))
  // La transición dura 0,8 s alrededor del corte; se mira en el cuadro 9 de sus 24.
  // Todo lo que ya se recorría, más la muestra de las transiciones grandes; las «Mil · » siguen igual.
  TRANSITIONS.filter(
    (t, i) =>
      (largeTransitionIds.has(t.id) ? largeTransitionSample.some((chosen) => chosen.id === t.id) : !t.group.startsWith('Mil · ') || i % 40 === 0),
  ).forEach(({ id }, i) => add(`transición ${id}`, still(i % 2 ? a : b, { transition: { id, duration: 0.8 } }), -0.1))
  // Textos animados encima: cada uno en su segundo, mirado al entrar y al salir.
  const moving: Item[] = []
  const animations: [string, Partial<Title>][] = [
    ['máquina', { animIn: 'type', animOut: 'fade-word' }],
    ['desenfoque', { animIn: 'blur-char', animOut: 'blur' }],
    ['rebote', { animIn: 'bounce-char', animOut: 'rise-line' }],
    ['ola', { animLoop: 'wave' }],
    ['quieto', {}],
  ]
  for (const [name, change] of animations) {
    const at = clips.length
    const title: Title = { ...styled('heavy', 'Prime Cut\nen marcha'), size: 0.2, animTime: 0.5, ...change }
    moving.push({ ...newClip(TITLE, 3600), from: 0, to: 1, muted: true, title, at, lane: 1 })
    cases.push({ name: `texto ${name} entrando`, time: at + 7 / 30 }, { name: `texto ${name} saliendo`, time: at + 24 / 30 })
    clips.push(still(b))
  }
  // Fusión: una foto encima de otra con cada modo, una a media opacidad y un texto fusionado.
  for (const { id } of BLENDS) {
    const at = clips.length
    moving.push({ ...still(a), muted: true, blend: id, at, lane: 2 })
    cases.push({ name: `fusión ${id}`, time: at + 0.5 })
    clips.push(still(b))
  }
  for (const [name, change] of [
    ['opacidad', { opacity: 0.4 }],
    ['opacidad y multiplicar', { opacity: 0.6, blend: 'multiply' }],
    ['pantalla en pequeño y girada', { blend: 'screen', look: { zoom: 0.5, x: 0.2, rotate: 20 } }],
  ] as [string, Partial<Clip>][]) {
    const at = clips.length
    moving.push({ ...still(a), muted: true, ...change, at, lane: 2 })
    cases.push({ name: `fusión ${name}`, time: at + 0.5 })
    clips.push(still(b))
  }
  {
    const at = clips.length
    const title: Title = { ...styled('heavy', 'FUSIÓN\nde texto'), size: 0.25, leading: 1.6, spacing: 0.12, font: `${SYSTEM_FONT}Georgia` }
    moving.push({ ...newClip(TITLE, 3600), from: 0, to: 1, muted: true, title, blend: 'difference', at, lane: 2 })
    cases.push({ name: 'fusión texto en diferencia', time: at + 0.5 })
    clips.push(still(b))
  }
  // Efectos animados: los de siempre, uno por uno, y la muestra de los grandes.
  for (const effect of ANIMATED.filter((entry) => !largeEffectIds.has(entry.id)))
    add(`animado ${effect.id}`, still(a, { effects: [{ id: effect.id, amount: 0.8 }] }), 0.4)
  for (const effect of largeEffectSample) add(`animado ${effect.id}`, still(a, { effects: [{ id: effect.id, amount: 0.8 }] }), 0.4)
  // Color avanzado.
  const looks: [string, Clip['color']][] = [
    ['ruedas', { shadows: { x: 0.2, y: -0.8, saturation: 0.3 }, highlights: { x: -0.7, y: 0.4, light: -0.2 }, mids: { light: 0.3 } }],
    ['tinte y tono', { tint: 0.7, hue: 0.4 }],
    ['con ajustes básicos', { exposure: 0.2, contrast: 0.3, master: { x: 0.5, y: 0.5, saturation: -0.5 } }],
  ]
  for (const [name, color] of looks) add(`color ${name}`, still(b, { color }))
  // Capas de efectos sobre una foto, y texto por encima de la capa.
  for (const [name, change, text] of [
    ['capa fija', { effects: [{ id: 'mirror', amount: 1 }], filter: { id: 'bn', amount: 1 } }, false],
    ['capa animada', { effects: [{ id: 'a-wave', amount: 1 }, { id: 'vignette', amount: 0.6 }] }, false],
    ['capa con texto encima', { effects: [{ id: 'a-rgb', amount: 1 }], opacity: 0.7 }, true],
    ['capa con franja', { motion: { in: { id: 'band', amount: 1, duration: 0.9, ease: 'linear' } } }, true],
    ['capa que se cierra a medias', { opacity: 0.6, motion: { out: { id: 'band', amount: 1, duration: 1, ease: 'steps' } } }, false],
    ['capa con LUT que se acerca', { filter: { id: 'alpes', amount: 1 }, motion: { combo: { id: 'kbin', amount: 0.8, duration: 1, ease: 'linear' } } }, false],
  ] as [string, Partial<Clip>, boolean][]) {
    const at = clips.length
    moving.push({ ...newClip(ADJUSTMENT, 3600), from: 0, to: 1, muted: true, ...change, at, lane: 1 })
    if (text) moving.push({ ...newClip(TITLE, 3600), from: 0, to: 1, muted: true, title: { ...styled('heavy', 'ENCIMA'), size: 0.2 }, at, lane: 2 })
    cases.push({ name, time: at + 12 / 30 })
    clips.push(still(a))
  }
  // Animaciones de clip: cada entrada a mitad de camino, con comportamientos distintos.
  ENTRANCES.forEach((kind, i) =>
    add(`entrada ${kind.id}`, still(a, { motion: { in: { id: kind.id, amount: 0.6, duration: 0.9, ease: EASES[i % EASES.length].id } } }), 12 / 30),
  )
  COMBOS.forEach((kind, i) =>
    add(`mientras ${kind.id}`, still(a, { motion: { combo: { id: kind.id, amount: 0.7, duration: 1.4, ease: EASES[i % EASES.length].id } } }), 18 / 30),
  )
  add('salida', still(a, { motion: { out: { id: 'zoomspin', amount: 0.5, duration: 0.8, ease: 'speedup' } } }), 18 / 30)
  // Foto pequeña girada, animada y fusionada sobre otra; y un texto animado como bloque.
  {
    const at = clips.length
    moving.push({
      ...still(a),
      muted: true,
      look: { zoom: 0.45, x: 0.2, y: -0.15, rotate: 12 },
      blend: 'screen',
      motion: { in: { id: 'spin', amount: 0.5, duration: 0.8, ease: 'smooth' } },
      at,
      lane: 1,
    })
    moving.push({
      ...newClip(TITLE, 3600),
      from: 0,
      to: 1,
      muted: true,
      title: { ...styled('heavy', 'BLOQUE'), size: 0.2, y: 0.75 },
      motion: { combo: { id: 'sway', amount: 1, duration: 1, ease: 'linear' } },
      at,
      lane: 2,
    })
    cases.push({ name: 'pequeña animada y texto en vaivén', time: at + 9 / 30 })
    clips.push(still(b))
  }
  // Video en movimiento: con curva de velocidad (se ve qué cuadro toca) y con un efecto animado.
  {
    const at = duration(clips)
    const clip: Clip = { ...newClip(movie, 6), from: 0, to: 4, curve: [[0, 0.5], [0.5, 3], [1, 1]] }
    for (const t of [0.5, 1.2, 1.8]) cases.push({ name: `curva a ${t} s`, time: at + Math.round(t * 30) / 30 })
    clips.push(clip)
    const start = duration(clips)
    const whole = Math.ceil(start * 30) / 30
    clips.push({ ...newClip(b, 3600), from: 0, to: whole - start || 1 / 30 })
    clips.push({ ...newClip(movie, 6), from: 1, to: 2, effects: [{ id: 'a-pulse', amount: 1 }] })
    cases.push({ name: 'video con efecto animado', time: duration(clips) - 1 + 6 / 30 })
    clips.push({ ...newClip(movie, 6), from: 2, to: 3 })
    cases.push({ name: 'video sin nada', time: duration(clips) - 1 + 6 / 30 })
  }
  useStore.setState({ clips, items: moving, selection: [], past: [], future: [] })
  await sleep(1500)
  const grab = () => {
    const copy = new OffscreenCanvas(stage.width, stage.height).getContext('2d')!
    copy.drawImage(stage, 0, 0)
    const data = copy.getImageData(0, 0, stage.width, stage.height).data
    const values: number[] = []
    for (let row = 0; row < 9; row++)
      for (let column = 0; column < 16; column++) {
        const x = Math.floor(((column + 0.5) * stage.width) / 16)
        const y = Math.floor(((row + 0.5) * stage.height) / 9)
        const at = (y * stage.width + x) * 4
        values.push(data[at], data[at + 1], data[at + 2])
      }
    return values
  }
  const seen: { name: string; time: number; pixels: number[] }[] = []
  markStep(`los ${cases.length} casos en la vista previa`)
  for (const [index, test] of cases.entries()) {
    markStep(`caso ${index + 1}/${cases.length} (${test.name})`)
    // Un pelín después del instante exacto: si cae justo en un umbral (estrobo, temblor), el cuadro
    // pintado y el exportado deben ser el mismo y no uno anterior por el redondeo.
    player.seek(test.time + 0.0001)
    // El video necesita decodificar hasta ese instante.
    await sleep(test.name.startsWith('curva') || test.name.startsWith('video') ? 900 : 120)
    seen.push({ ...test, pixels: grab() })
  }
  useStore.setState({ notice: null })
  markStep('exportar todos los casos')
  await exportVideo({ ...state().settings, mode: 'full', format: 'mkv', codec: 'h264', quality: 'high', width: 0, height: 0, fps: 0, range: false })
  markStep('comprobar el aviso de exportar')
  checks['exportar todo junto'] = String(state().notice).includes('exportado') || String(state().notice)
  await platform.shot('aviso')
  checks['el aviso ofrece ver el archivo, sin nombrarlo'] =
    (document.querySelector('.toast .toast-action')?.textContent === 'Ver en carpeta' && !String(state().notice).includes('.mkv')) ||
    String(state().notice)
  return { checks, size: [stage.width, stage.height], cases: seen }
}
