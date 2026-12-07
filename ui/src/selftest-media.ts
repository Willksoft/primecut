/** Las pruebas de tipos de medios, tomas de las piezas y lienzo en blanco. Parte de la autoprueba de la aplicación (selftest.ts, que las llama). */
import { platform } from './platform'
import type {} from './model/connected'
import { currentComposition } from './store'
import { duration } from './model/timeline'
import { isBase } from './model/gaps'
import { setBackdrop, useBackdrop } from './viewBackdrop'
import {
  commit,
  connectMedia,
  goHome,
  newProject,
  player,
  setSubtitles,
  useStore,
  addShape,
  addGraphic,
  createProject,
  openStored,
  openReady,
  saveElement,
  insertElement,
  extractPart,
  splitParts,
  undo,
  markRhythm,
  libraryPhotos } from './store'
import { partsOf } from './media/graphics'
import { setPanel } from './layout'
import { architect, buildYourApp, endlessQuestions, goodMorning, ideaToApp, noMorePrompting, oneDesk, listenTogether, primePromo, primePromoFull, primePromoStory, proFlow, showreel, smartInbox, speechEngine, swissPostcards, voiceAgents } from './model/motionplans'
import { adopt, setElementSound, setPieceLogo } from './store'
import { useMyElements } from './myElements'
import { commands } from './commands'
import { timelineView } from './timelineView'

import { graphicTitle } from './model/graphics'
import { chooseOption, markStep, sleep, state, openCards } from './selftest-shared'

/** Cómo quedó cada archivo importado: foto, video o sonido, y su tamaño. No exporta. */
export async function mediaKinds(): Promise<object> {
  await sleep(3000)
  return {
    archivos: state().order.map((id) => {
      const { info, asset } = state().media[id]
      return [info.name, info.image ? 'foto' : info.audioOnly ? 'sonido' : 'video', `${info.width}x${info.height}`, Boolean(asset)]
    }),
    avisos: [...state().toasts.map((t) => t.text), state().notice],
  }
}

/**
 * Las fotos de la interfaz que usa la promo (ui/public/promo): monta un proyecto de ejemplo con
 * el material que se le pase y guarda cada estado con la posición de sus zonas. No exporta.
 */
export async function promoShots(): Promise<object> {
  const shots: Record<string, unknown> = {}
  const box = (el: Element | null | undefined) => {
    if (!el) return null
    const r = el.getBoundingClientRect()
    return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]
  }
  const find = (selector: string) => document.querySelector(selector)
  const button = (text: string) => [...document.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent?.trim() === text)
  const snap = async (name: string, wait = 1800) => {
    markStep(`foto ${name}`)
    await sleep(wait)
    shots[name] = {
      visor: box(find('.stage canvas')),
      timeline: box(find('.timeline canvas')),
      biblioteca: box(find('aside.library')),
      inspector: box(find('aside.inspector')),
      herramientas: box(find('.toolbar')),
      secciones: [...document.querySelectorAll('nav.sections button')].map((b) => ({ nombre: b.getAttribute('title') ?? b.getAttribute('aria-label'), caja: box(b) })),
      fichas: [...document.querySelectorAll('aside.library .fx-tile')].slice(0, 48).map((t) => ({ nombre: t.querySelector('span')?.textContent, caja: box(t.querySelector('canvas')) })),
      dialogo: box(find('dialog[open]')),
      tiempo: player.time,
      duracion: duration(state().clips),
    }
    await platform.snap(name)
  }
  const id = (name: string) => state().order.find((m) => state().media[m].info.name.startsWith(name))!
  await platform.device(1440, 810, 2)
  await sleep(1500)
  // El timeline: cinco clips, música, rótulo, subtítulos y fundidos.
  const wanted = ['Entrevista', 'Cafetería', 'Producto', 'Paisaje', 'Cierre'].map((n) => state().clips.find((c) => state().media[c.mediaId]?.info.name.startsWith(n))!)
  commit(wanted, { items: [], selection: [], time: 0 })
  connectMedia(id('Música'), 0, true)
  const lower = graphicTitle('low-bar')
  await addGraphic({ ...lower, x: 0.24, y: 0.66, text: 'Valeria Ríos', graphic: { ...lower.graphic!, second: 'Diseñadora de producto' } }, 0.6)
  setSubtitles([
    { from: 1.2, to: 3.8, text: 'Hoy te enseño cómo lo hacemos' },
    { from: 4, to: 6.6, text: 'en menos de cinco minutos' },
    { from: 7.4, to: 10.5, text: 'con el equipo en la cafetería' },
    { from: 17, to: 20.5, text: 'y salimos a grabar fuera' },
  ])
  commands.transitionEverywhere('fade')
  // Más alto: se ven la pista principal y la música.
  setPanel('timeline', 405)
  useStore.setState({ section: 'media', selection: [], dialog: null, marker: null, toasts: [] })
  timelineView.fit()
  player.seek(2.6)
  await snap('medios', 5000)

  player.seek(9.2)
  await snap('antes')
  commands.splitAt(9.2)
  await snap('cortado')
  const half = currentComposition()
  void half
  const parts = state().clips
  const second = parts[parts.findIndex((c) => state().media[c.mediaId]?.info.name.startsWith('Cafetería')) + 1]
  useStore.setState({ selection: [second.id], inspectorTab: 'video' })
  await snap('elegido')
  commands.deleteSelection()
  await snap('quitado')
  undo()
  undo()

  useStore.setState({ section: 'graphics', selection: [], toasts: [] })
  await sleep(1200)
  button('Productos')?.click()
  player.seek(13)
  await snap('graficos', 3500)
  const card = graphicTitle('prod-card')
  const photo = id('audifonos')
  await addGraphic({ ...card, text: 'Auriculares Studio', graphic: { ...card.graphic!, images: [photo] } }, 12.4)
  player.seek(14.6)
  useStore.setState({ toasts: [] })
  await snap('ficha', 2500)
  // La pieza elegida con su sonido a la vista.
  const placed = state().items.find((i) => i.title?.graphic?.kind === 'prod-card')
  useStore.setState({ selection: placed ? [placed.id] : [], inspectorTab: 'text', toasts: [] })
  await sleep(1200)
  await openCards()
  ;[...document.querySelectorAll('aside.inspector summary')].find((s) => s.textContent?.trim() === 'Sonido')?.parentElement?.scrollIntoView({ block: 'center' })
  await snap('sonido', 2000)
  useStore.setState({ selection: [] })
  button('Carruseles')?.click()
  await snap('carruseles', 3500)

  useStore.setState({ section: 'transitions', selection: [], inspectorTab: 'video' })
  player.seek(7.2)
  await snap('transiciones', 3500)
  useStore.setState({ section: 'effects' })
  await snap('efectos', 3500)
  useStore.setState({ section: 'filters' })
  await snap('luts', 3500)
  const hablado = state().items.find((i) => i.title?.text.startsWith('Hoy'))!
  useStore.setState({ section: 'text', selection: [hablado.id], inspectorTab: 'text', toasts: [] })
  player.seek(2.6)
  await snap('texto', 3000)
  button('Animaciones')?.click()
  await snap('animaciones', 3500)
  useStore.setState({ section: 'shapes', selection: [] })
  await snap('formas', 3000)
  useStore.setState({ section: 'graphics', selection: [] })
  await sleep(500)
  button('Nuevos')?.click()
  await snap('nuevos', 3500)
  useStore.setState({ section: 'audio', selection: [] })
  await snap('audio', 3000)
  const first = state().clips[0]
  useStore.setState({ section: 'media', selection: [first.id], inspectorTab: 'motion' })
  await snap('animar', 2500)
  useStore.setState({ inspectorTab: 'color' })
  await snap('color', 2000)
  useStore.setState({ section: 'templates', selection: [] })
  await snap('proyectos', 4000)
  commands.showExport()
  await sleep(800)
  // La carpeta de la prueba no se enseña.
  for (const field of document.querySelectorAll<HTMLInputElement>('dialog input')) if (field.value.includes(':\\')) field.value = 'C:\\Videos\\Mis proyectos'
  await snap('exportar', 1500)
  useStore.setState({ dialog: null })

  // Los paneles anchos y con las fichas arriba: se ven muchas a la vez.
  setPanel('timeline', 250)
  setPanel('library', 690)
  const wall = async (name: string, section: ReturnType<typeof state>['section'], chip?: string) => {
    useStore.setState({ section, selection: [], dialog: null, toasts: [] })
    await sleep(900)
    if (chip && !(await chooseOption(chip))) button(chip)?.click()
    await sleep(900)
    document.querySelector('aside.library .fx-tile, aside.library .sound-tile')?.scrollIntoView({ block: section === 'audio' ? 'center' : 'start' })
    // La ruta de la carpeta de la prueba no se enseña.
    for (const note of document.querySelectorAll('aside.library p, aside.library small')) {
      if (note.textContent?.includes(':\\')) note.textContent = note.textContent.replace(/[A-Z]:\\[^;]+/, 'Documentos\\Prime Cut Pro\\Sonidos')
    }
    await snap(name, 5000)
  }
  player.seek(2.6)
  await wall('p-productos', 'graphics', 'Productos')
  await wall('p-carruseles', 'graphics', 'Carruseles')
  await wall('p-cristal', 'graphics', 'Cristal')
  await wall('p-datos', 'graphics', 'Datos')
  await wall('p-transiciones', 'transitions')
  await wall('p-efectos', 'effects')
  await wall('p-luts', 'filters')
  await wall('p-formas', 'shapes')
  await wall('p-textos', 'text', 'Animados')
  // Los efectos de sonido, con la carpeta nueva elegida.
  await wall('p-sonidos', 'audio', 'Premium naranja')
  setPanel('timeline', 405)
  setPanel('library', null)

  await openReady('Bandeja inteligente', () => smartInbox(libraryPhotos()))
  useStore.setState({ section: 'media', selection: [], toasts: [] })
  timelineView.fit()
  player.seek(19.5)
  await snap('plantilla', 5000)
  await goHome()
  await snap('inicio', 4000)
  return { shots }
}

/**
 * Sin ningún video (todo proyecto trae su fondo negro por defecto, que no es un archivo): poner una forma,
 * un fondo y un elemento que pasa del final, y mirarlo con el fondo negro y con la cuadrícula. No exporta.
 */
export async function blankCanvas(): Promise<object> {
  // El logo de prueba, apuntado antes de cambiar de proyecto (cada uno tiene su biblioteca).
  const logoFile = state().order.map((id) => state().media[id].info).find((info) => info.name.endsWith('.svg'))
  const steps: Record<string, unknown> = {}
  const seen = async (name: string, run: () => unknown) => {
    markStep(name)
    try {
      await run()
      await sleep(2500)
      steps[name] = {
        clips: state().clips.map((c) => ({ media: isBase(c) ? 'fondo por defecto' : (state().media[c.mediaId]?.info.name ?? c.mediaId), from: c.from, to: c.to, canvas: c.canvas, ready: isBase(c) || Boolean(state().media[c.mediaId]?.asset) })),
        items: state().items.length,
        order: state().order.map((id) => state().media[id].info.name),
        toasts: state().toasts.map((t) => t.text),
      }
    } catch (e) {
      steps[name] = { error: (e as Error).stack ?? String(e) }
    }
  }
  // Con el primer archivo ya puesto: alargar por detrás de un video o una foto.
  await seen('alargar tras una foto', () => addGraphic(graphicTitle('nt-banner'), 4))
  await createProject('Prueba lienzo')
  await seen('proyecto: elemento sin video', () => addGraphic(graphicTitle('lg-chip'), 0))
  await goHome()
  const saved = state().projects.find((p) => p.name === 'Prueba lienzo')!
  await seen('reabierto', () => openStored(saved.id))
  await seen('reabierto y alargado', () => addGraphic(graphicTitle('nt-banner'), 4.5))
  await createProject('Prueba lienzo 2')
  await seen('segundo proyecto: elemento', () => addGraphic(graphicTitle('lg-chip'), 0))
  await goHome()
  await seen('reabrir el primero', () => openStored(saved.id))
  await seen('alargar el primero otra vez', () => addGraphic(graphicTitle('bg-waves'), 7))
  await newProject()
  useStore.setState({ screen: 'editor' })
  await seen('dos clics a la vez sin video', () => Promise.all([addGraphic(graphicTitle('lg-chip'), 0), addGraphic(graphicTitle('lg-icon'), 0)]))
  await newProject()
  useStore.setState({ screen: 'editor' })
  await seen('forma sin video', () => addShape('star'))
  await newProject()
  useStore.setState({ screen: 'editor' })
  await seen('elemento sin video', () => addGraphic(graphicTitle('lg-chip'), 0))
  await seen('elemento que pasa del final', () => addGraphic(graphicTitle('nt-banner'), 4))
  await newProject()
  useStore.setState({ screen: 'editor' })
  await seen('otro proyecto: fondo sin video', () => addGraphic(graphicTitle('bg-waves'), 0))
  // Un proyecto recién creado ya trae su fondo (sin ningún archivo) y la barra de reproducir funciona.
  await newProject()
  useStore.setState({ screen: 'editor' })
  await seen('proyecto vacío: ya tiene fondo', () => player.seek(1))
  steps['fondo por defecto'] = { clips: state().clips.length, base: state().clips.every(isBase), archivos: state().order.length, segundos: duration(state().clips) }
  // Los dos botones del visor: el fondo negro y la cuadrícula de transparencia (solo de la vista).
  await seen('visor con forma sobre el fondo negro', () => addShape('star'))
  const projectBefore = JSON.stringify([state().clips, state().items])
  await platform.shot('fondo-negro')
  setBackdrop('grid')
  await sleep(1200)
  await platform.shot('fondo-cuadricula')
  steps['cuadrícula'] = { modo: useBackdrop.getState().mode, jugador: player.backdrop, botones: [...document.querySelectorAll('[aria-label="Fondo del visor"] button')].map((b) => [b.getAttribute('aria-label'), b.getAttribute('aria-pressed')]) }
  setBackdrop('black')
  await sleep(600)
  steps['sin cambios en el proyecto'] = JSON.stringify([state().clips, state().items]) !== projectBefore ? 'cambió' : 'igual'
  // Un proyecto listo, desde uno que ya tiene algo: se crea otro y trae piezas y sonidos.
  await seen('proyecto listo «Agentes de voz»', () => openReady('Agentes de voz', () => voiceAgents()))
  player.seek(11.5)
  await sleep(1500)
  await platform.shot('voz')
  steps['agentes de voz'] = {
    nombre: state().project,
    segundos: state().clips.reduce((sum, c) => sum + c.to - c.from, 0),
    graficos: state().items.filter((i) => i.title?.graphic).length,
    sonidos: state().items.filter((i) => !i.title).length,
  }
  // Los videos con su audio original y la promo con música.
  for (const [name, plan, at] of [
    ['Motor de voz', () => speechEngine(), 11],
    ['Arquitecto de agentes', () => architect(), 20],
    ['Bandeja inteligente', () => smartInbox(), 19],
    ['De la idea a la app', () => ideaToApp(), 23],
    ['Flujo Pro', () => proFlow(), 6.5],
    ['Crea tu app', () => buildYourApp(), 20.5],
    ['Promo de Prime Cut Pro', () => primePromo(), 28.5],
    ['Promo completa', () => primePromoFull(), 70.6],
    ['Postales de Suiza', () => swissPostcards(), 11.2],
    ['Buenos días', () => goodMorning(), 3.1],
    ['Preguntas sin fin', () => endlessQuestions(), 5.9],
    ['Sin dar vueltas', () => noMorePrompting(), 7.3],
    ['Un solo escritorio', () => oneDesk(), 7.4],
    ['Promo del guion', () => primePromoStory(), 84.5],
    ['Muestrario', () => showreel(), 4.8],
    ['Escuchando juntos', () => listenTogether(), 2.2],
  ] as const) {
    await seen(`proyecto «${name}»`, () => openReady(name, plan))
    player.seek(at)
    await sleep(1500)
    await platform.shot(name.replaceAll(' ', '-'))
    const sounds = state().items.filter((i) => !i.title)
    steps[name] = {
      segundos: Math.round(state().clips.reduce((sum, c) => sum + c.to - c.from, 0) * 10) / 10,
      graficos: state().items.filter((i) => i.title?.graphic).length,
      todoElAudio: [...new Set(sounds.map((i) => state().media[i.mediaId]?.info.name))],
      sonidos: sounds.map((i) => [state().media[i.mediaId]?.info.name, Math.round((i.to - i.from) * 10) / 10, i.volume]).slice(0, 3),
    }
  }
  // El sonido de las piezas: llega con ella, la sigue, se cambia, se quita y se va con ella.
  markStep('sonido de las piezas')
  await newProject()
  useStore.setState({ screen: 'editor' })
  await addGraphic(graphicTitle('prod-card'), 0)
  await sleep(1500)
  const sounding = () => state().items.filter((i) => i.sfxOf !== undefined).map((i) => [state().media[i.mediaId]?.info.name, i.at])
  const owner = () => state().items.find((i) => i.title?.graphic)!
  const heard: Record<string, unknown> = { alPoner: sounding() }
  commit(state().clips, { items: state().items.map((i) => (i.id === owner().id ? { ...i, at: 1 } : i)) })
  heard.alMover = sounding()
  await setElementSound(owner().id, { group: 'Premium verde', name: 'Golpe grave que cruje', fallback: 'click' })
  await sleep(800)
  heard.alCambiar = sounding()
  await setElementSound(owner().id, null)
  heard.alQuitar = sounding()
  undo()
  heard.deshacer = sounding()
  commit(state().clips, { items: state().items.filter((i) => i.id !== owner().id) })
  heard.alBorrarLaPieza = state().items.length
  heard.avisos = state().toasts.map((t) => t.text)
  steps['sonido de las piezas'] = heard
  // Tu logo (un SVG) en las piezas con marca: se pone en todas, se guarda y vuelve al reabrir.
  markStep('logo propio')
  if (logoFile) {
    await createProject('Prueba logo')
    await addGraphic(graphicTitle('dk-sign'), 0)
    await addGraphic(graphicTitle('gl-mark'), 2)
    await sleep(1500)
    await adopt(logoFile)
    const here = logoFile.id
    const marks = () => state().items.filter((i) => i.title?.graphic).map((i) => [i.title!.graphic!.kind, state().media[i.title!.graphic!.logo ?? '']?.info.name ?? null])
    setPieceLogo(state().items.find((i) => i.title?.graphic?.kind === 'dk-sign')!.id, { logo: here }, true)
    await sleep(1500)
    const put = marks()
    player.seek(1)
    await sleep(1500)
    await platform.shot('logo')
    await goHome()
    await platform.shot('portada')
    await openStored(state().projects.find((x) => x.name === 'Prueba logo')!.id)
    await sleep(2500)
    steps['logo propio'] = { puesto: put, alReabrir: marks() }
  } else steps['logo propio'] = 'sin svg en la biblioteca'
  // Con el audio del video puesto: picos en la regla y la reproducción en marcha.
  await seen('proyecto para marcar', () => openReady('Motor de voz', () => speechEngine()))
  await sleep(2500)
  await seen('marcar picos', () => markRhythm('peaks'))
  const marked = state().markers.map((m) => Math.round(m.at * 100) / 100)
  player.seek(8)
  player.play()
  const began = performance.now()
  let ticks = 0
  const count = () => {
    ticks++
    if (performance.now() - began < 4000) requestAnimationFrame(count)
  }
  requestAnimationFrame(count)
  await sleep(4100)
  const moved = player.time - 8
  player.pause()
  document.querySelector<HTMLButtonElement>('[aria-label="Marcar picos o ritmo del audio"]')?.click()
  await sleep(600)
  await platform.shot('picos')
  steps['picos'] = { cuantos: marked.length, primeros: marked.slice(0, 12), avanzo: Math.round(moved * 100) / 100, cuadrosPorSegundo: Math.round(ticks / 4) }
  // Desde cero: una línea libre, guardada como elemento y puesta otra vez.
  await newProject()
  useStore.setState({ screen: 'editor' })
  await seen('línea libre sin video', () => addShape('custom'))
  await seen('guardar como elemento', () => saveElement('Prueba'))
  await seen('poner el elemento', () => insertElement(useMyElements.getState().list[0], 1))
  useStore.setState({ inspectorTab: 'text' })
  await sleep(800)
  await platform.shot('desdecero')
  steps['desde cero'] = { elementos: useMyElements.getState().list.map((e) => e.name), capas: state().items.map((i) => i.title?.shape?.kind) }
  // Separar una pieza en capas: una parte fuera y después todas.
  await newProject()
  useStore.setState({ screen: 'editor' })
  await seen('pieza para separar', () => addGraphic(graphicTitle('data-gauge'), 0))
  const made = state().items[0]
  const found = partsOf(made.title!)
  await seen('sacar una parte', () => extractPart(made.id, found.parts[1].id))
  const tras = state().items.map((i) => ({ lane: i.lane, only: i.title?.graphic?.only, hide: i.title?.graphic?.hide }))
  undo()
  await sleep(300)
  await seen('separar todas', () => splitParts(made.id, found.parts.map((p) => p.id)))
  useStore.setState({ selection: [state().items.at(-1)!.id], inspectorTab: 'text' })
  player.seek(3)
  await sleep(600)
  ;[...document.querySelectorAll<HTMLButtonElement>('.parts button')].find((b) => b.textContent?.includes('Ver las partes'))?.click()
  await sleep(1500)
  document.querySelector('.parts')?.scrollIntoView()
  await sleep(500)
  await platform.shot('partes')
  steps['separar'] = { partes: found.parts.map((p) => p.name), tras, capas: state().items.map((i) => `${i.lane}:${i.title?.graphic?.only?.join('+')}`), filas: document.querySelectorAll('.part-list li').length }
  return { steps }
}
