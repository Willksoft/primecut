/**
 * Autopruebas dentro de la aplicación con el material de tests/make-media.sh (30 fps).
 *   preview:0:1.5-4.2,1:3-5@0.5   reproduce esos cortes, lee el número de cada cuadro y escucha el audio
 *   edit                          edita dos videos solo con el teclado y exporta
 *   tracks                        B-roll y música con el teclado: previsualiza y exporta
 *   tools                         imán apagado, huecos, separar audio y capturar fotograma
 *   home                          crear, guardar, renombrar, duplicar, abrir y borrar proyectos
 *   extras                        fundidos, música que baja con la voz, copiar/pegar y pistas (tests/extras.sh)
 *   text                          títulos y subtítulos: visor, exportación, SRT y proyecto (tests/text.sh)
 *   montage                       marcas, reemplazar, ajustar, marcadores, grupos y multicámara (tests/montage.sh)
 *   sound                         igualar volumen, puntos, medidor, voz en off y reducir ruido (tests/sound.sh)
 *   finish                        color, HDR, exportar un tramo y cola (tests/finish.sh)
 *   more, queue-save, queue-run   tema, atajos, letras, capítulos y cola guardada (tests/more.sh)
 *   speech                        subtítulos automáticos con el modelo de voz (tests/speech.sh)
 *   frame                         formato, velocidad, encuadre, fotos, congelar, invertir y archivos movidos (tests/frame.sh)
 */
import { isBlank } from './model/background'
import { projectLibrary } from './model/library'
import { PROPS } from './model/props'
import { applyMaterial } from './media/material'
import { audioStats } from './media/readers'
import { pictureTrack, soundTracks, type Placed } from './model/connected'
import { newClip, type Clip } from './model/timeline'
import { platform } from './platform'
import { resetPrefs, setPref, usePrefs } from './preferences'
import { READY } from './model/ready'
import { defaultAmount, EFFECTS, TRANSITIONS } from './model/fx'
import type { Item } from './model/connected'
import { BLENDS } from './model/blend'
import { MOTIONS } from './model/anim'
import { familyOf, SYSTEM_FONT } from './model/title'
import { ANIMATED } from './model/animfx'
import { ADJUSTMENT } from './model/fx'
import { COMBOS, EASES, ENTRANCES } from './model/motion'
import { FX_DRAG } from './components/Timeline'
import { currentComposition, enterCompound, leaveCompound, wholeTimeline } from './store'
import { duration } from './model/timeline'
import { isBase } from './model/gaps'
import { setBackdrop, useBackdrop } from './viewBackdrop'
import { styled, TITLE, type Title } from './model/title'
import { resetKeys, useKeys } from './shortcuts'
import { setScale, setTheme } from './theme'
import { TEXT_DRAG } from './components/Timeline'
import {
  addImported,
  hasChanges,
  projectCanvas,
  addMarker,
  addTitle,
  renameMarker,
  appendMedia,
  setMarks,
  startVoiceover,
  stopVoiceover,
  commit,
  connectMedia,
  currentSound,
  exportVideo,
  goHome,
  newProject,
  openProject,
  player,
  queueExport,
  relocate,
  runQueue,
  saveProject,
  saveSubtitles,
  setSubtitles,
  transcribe,
  subtitles,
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
  libraryPhotos,
  unqueue,
} from './store'
import { partsOf } from './media/graphics'
import { setPanel } from './layout'
import { architect, buildYourApp, endlessQuestions, goodMorning, ideaToApp, noMorePrompting, oneDesk, listenTogether, primePromo, primePromoFull, primePromoStory, proFlow, showreel, smartInbox, speechEngine, swissPostcards, voiceAgents } from './model/motionplans'
import { adopt, setElementSound, setPieceLogo } from './store'
import { useMyElements } from './myElements'
import { commands } from './commands'
import { drawTitle } from './media/titles'
import { fxAt, titleAt } from './model/fxanim'
import { dropFx } from './commands'
import { materialOf } from './model/material'
import { paint as paintPlan } from './components/ProjectGallery'
import { serialize } from './model/project'
import { PRESETS } from './model/export'
import { valueAt } from './model/audio'
import { timelineView } from './timelineView'
import { parseSrt } from './model/srt'

import { graphicTitle } from './model/graphics'
const state = () => useStore.getState()
/** Último paso alcanzado, por si algo se cuelga. */
let step = 'arranque'
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

async function until(condition: () => boolean, what: string, limit = 60_000): Promise<void> {
  step = what
  const started = performance.now()
  while (!condition()) {
    if (performance.now() - started > limit) throw new Error(`Se agotó el tiempo esperando: ${what}`)
    await sleep(20)
  }
}

/**
 * «ia»: enciende el canal de la IA y espera a que quien lo prueba desde fuera
 * (agent/live.e2e.ts) deje un marcador llamado «fin».
 */
async function aiChannel(): Promise<object> {
  const { createProject } = await import('./store')
  const { startAi } = await import('./ia')
  await createProject('Prueba de la IA')
  startAi()
  setPref('aiControl', true)
  const started = performance.now()
  while (!useStore.getState().markers.some((m) => m.name === 'fin') && performance.now() - started < 360_000) await new Promise((r) => setTimeout(r, 200))
  const checks = {
    'quien probaba dejó el marcador «fin»': useStore.getState().markers.some((m) => m.name === 'fin'),
    'el control sigue encendido: la IA no pudo apagarlo': usePrefs.getState().aiControl,
  }
  setPref('aiControl', false)
  // Se queda un momento abierta, ya apagada: desde fuera se comprueba que no contesta.
  await new Promise((r) => setTimeout(r, 12_000))
  return { checks }
}

/**
 * «ia-ajustes»: Configuración → Agentes como lo usaría la persona. La «descarga» es una copia del archivo
 * que diga PRIMECUT_TEST_NODE y los editores son los de una carpeta de prueba junto al informe.
 */
async function aiSettings(): Promise<object> {
  const checks: Record<string, boolean | string> = {}
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
  const button = (text: string) => [...document.querySelectorAll<HTMLButtonElement>('dialog button')].find((b) => (b.getAttribute('aria-label') ?? b.textContent?.trim()) === text)
  const page = () => document.querySelector('dialog .settings-page')?.textContent ?? ''
  const waitFor = async (done: () => boolean) => {
    for (let i = 0; i < 300 && !done(); i++) await wait(100)
    return done()
  }
  document.querySelector<HTMLButtonElement>('header button[aria-label="Configuración"]')!.click()
  await wait(400)
  button('Agentes')!.click()
  checks['sin Node se ofrece descargarlo'] = (await waitFor(() => page().includes('Descargar ('))) || page().slice(0, 300)
  checks['y todavía no se puede conectar nada'] = !button('Conectar Codex') || 'hay botón'
  await platform.snap('ajustes-ia-sin-node')
  ;[...document.querySelectorAll<HTMLButtonElement>('dialog button')].find((b) => b.textContent!.startsWith('Descargar ('))!.click()
  const arrived = await waitFor(() => Boolean(button('Conectar Codex')) || useStore.getState().toasts.some((t) => t.kind === 'error'))
  const error = useStore.getState().toasts.find((t) => t.kind === 'error')?.text
  if (error) return { checks: { ...checks, rechazado: error } }
  checks['con Node descargado aparecen los programas'] = (arrived && /Listo \(v24/.test(page())) || page().slice(0, 300)
  button('Conectar Codex')!.click()
  checks['conectar Codex lo deja conectado'] = (await waitFor(() => page().includes('Conectada: ya puede montar'))) || useStore.getState().toasts.map((t) => t.text).join(' | ')
  await wait(500)
  await platform.snap('ajustes-ia-conectada')
  return { checks }
}

/**
 * «ia-incluido»: con el Node que viaja con la aplicación no hay que descargar nada, y al encender
 * el permiso se ofrece conectar los programas que se vean (los de una carpeta de prueba).
 */
async function aiIncluded(): Promise<object> {
  const checks: Record<string, boolean | string> = {}
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
  const button = (text: string) => [...document.querySelectorAll<HTMLButtonElement>('dialog button')].find((b) => (b.getAttribute('aria-label') ?? b.textContent?.trim()) === text)
  const page = () => document.querySelector('dialog .settings-page')?.textContent ?? ''
  const waitFor = async (done: () => boolean) => {
    for (let i = 0; i < 300 && !done(); i++) await wait(100)
    return done()
  }
  document.querySelector<HTMLButtonElement>('header button[aria-label="Configuración"]')!.click()
  await wait(400)
  button('Agentes')!.click()
  checks['Node viene incluido: no se pide descargar nada'] = (await waitFor(() => page().includes('viene incluido'))) && !page().includes('Descargar (') || page().slice(0, 300)
  document.querySelector<HTMLInputElement>('dialog input[role="switch"]')!.click()
  checks['al encender, se ofrece conectar lo que se ve'] = (await waitFor(() => Boolean(document.querySelector('dialog.confirm')))) || 'no preguntó'
  button('Conectar')?.click()
  checks['y queda conectado'] = (await waitFor(() => page().includes('Conectada: ya puede montar'))) || page().slice(0, 300)
  await wait(500)
  await platform.snap('ajustes-ia-incluido')
  setPref('aiControl', false)
  return { checks }
}

export async function selftest(): Promise<void> {
  try {
    const started = performance.now()
    const { script } = await platform.selftest()
    // Todos los videos listos y sin trabajo de fondo (análisis, proxy, forma de onda).
    const settled = (id: string) => {
      const { asset, info, peaks } = state().media[id]
      return Boolean(
        asset && info.preparing === null && (info.audioOnly || info.image || info.signature || info.exportProblem) && (!info.hasAudio || peaks),
      )
    }
    // Se puede cortar en cuanto el video está abierto, aunque siga analizando.
    await until(() => state().clips.length > 0 && Boolean(state().media[state().order[0]]?.asset), 'abrir el primer video', 240_000)
    const cuttableMs = Math.round(performance.now() - started)
    await until(() => state().order.length > 0 && state().order.every(settled), 'abrir los videos', 240_000)
    await sleep(1500) // un proxy por GOP largo puede empezar justo después del análisis
    await until(() => state().order.every(settled), 'preparar los videos', 240_000)
    const readyMs = Math.round(performance.now() - started)
    // Las preferencias guardadas del usuario no deben cambiar el resultado.
    useStore.setState({ magnet: true, snapping: true, tool: 'select' })
    // Con eventos inventados Chromium calcula mal las posiciones si la interfaz está reducida: las
    // pruebas van al 100 % y la reducida se comprueba aparte, con ratón de verdad (fx).
    setScale(1)
    resetKeys()
    setTheme('dark')
    // La segunda parte de la prueba de la cola necesita lo que dejó la primera.
    if (script !== 'queue-run') useStore.setState({ queue: [] })
    const scripts: Record<string, () => Promise<object>> = { ia: aiChannel, 'ia-ajustes': aiSettings, 'ia-incluido': aiIncluded, media: mediaKinds, panel: rightPanel, promo: promoShots, ajustes: settingsAndSaving, canvas: blankCanvas, edit: editByKeyboard, tracks, tools, home, extras, frame, text, montage, sound, finish, speech, fx, perf, more, 'queue-save': queueSave, 'queue-run': queueRun }
    const stuck = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error(`Colgado después de: ${step}`)), script === 'perf' ? 1_500_000 : script === 'fx' ? 1_700_000 : script === 'speech' ? 900_000 : script === 'canvas' || script === 'promo' || script === 'ia' ? 400_000 : 150_000),
    )
    const report = await Promise.race([scripts[script]?.() ?? preview(script.replace('preview:', '')), stuck])
    await platform.report({ readyMs, cuttableMs, ...report })
  } catch (e) {
    await platform.report({ error: (e as Error).stack ?? String(e), notice: state().notice })
  }
}

/** Elige, en los desplegables de categoría de la biblioteca, la opción con ese nombre (false si no está). */
async function chooseOption(text: string): Promise<boolean> {
  for (const drop of document.querySelectorAll<HTMLButtonElement>('.library .dropdown')) {
    drop.click()
    await sleep(80)
    const option = [...document.querySelectorAll<HTMLButtonElement>('.dropdown-list [role="option"]')].find((o) => o.querySelector('span')?.textContent === text)
    if (option) {
      option.click()
      await sleep(80)
      return true
    }
    drop.click()
  }
  return false
}

/** Configuración (proyecto, mi biblioteca, ajustes y ayuda), preguntar antes de guardar y audio de las plantillas. No exporta. */
async function settingsAndSaving(): Promise<object> {
  const checks: Record<string, boolean | string> = {}
  const button = (text: string, inside = 'body') => [...document.querySelectorAll<HTMLButtonElement>(`${inside} button`)].find((b) => b.textContent?.trim() === text)
  const press = (text: string, inside?: string) => button(text, inside)!.click()
  const asked = () => until(() => document.querySelector('dialog.confirm') !== null, 'la pregunta', 5000)
  const type = async (selector: string, value: string) => {
    const input = document.querySelector<HTMLInputElement>(selector)!
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value)
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await sleep(300)
  }
  const titles = () => state().items.filter((i) => i.title && !i.title.graphic).length
  resetPrefs()
  localStorage.removeItem('shortcuts')
  for (const old of await platform.projects()) await platform.deleteProject(old.id)

  await goHome()
  await sleep(600)
  // Nada se sale ni se corta: se mira apartado por apartado, también en una ventana pequeña.
  const spilled = (root: string) => {
    const box = document.querySelector(root)!.getBoundingClientRect()
    return [...document.querySelectorAll<HTMLElement>(`${root} :is(button, select, strong, span, p, summary, h3, dt, kbd, li, label)`)]
      .filter((el) => el.offsetParent && el.clientWidth > 0)
      .filter((el) => el.getBoundingClientRect().right > box.right + 1 || (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflowX === 'visible'))
      .map((el) => `${el.tagName} «${el.textContent?.trim().slice(0, 30)}»`)
  }
  press('Configuración', '.home-bar')
  await sleep(500)
  await platform.snap('ajustes-general')
  for (const [tab, name] of [['Guardado', 'ajustes-guardado'], ['Edición', 'ajustes-edicion'], ['Exportación', 'ajustes-exportacion'], ['Ayuda', 'ajustes-ayuda']]) {
    press(tab, '.settings nav')
    await sleep(300)
    await platform.snap(name)
  }
  await type('.help-search input', 'logo')
  const found = [...document.querySelectorAll('.help-topics summary')].map((s) => s.textContent)
  checks['la ayuda se busca'] = (found.length > 0 && found.length < 12 && found.includes('Poner mi logo')) || found.join(', ')
  await type('.help-search input', '')
  checks['la ayuda es completa'] = document.querySelectorAll('.help-topics summary').length >= 50 || `${document.querySelectorAll('.help-topics summary').length}`
  press('Exportar', '.help-categories')
  await sleep(300)
  checks['la ayuda se filtra por categoría'] = document.querySelectorAll('.help-topics section').length === 1
  document.querySelector<HTMLElement>('.help-topics summary')!.click()
  await sleep(400)
  await platform.snap('ajustes-ayuda-tema')
  press('Todas', '.help-categories')

  for (const [width, height] of [[1366, 700], [860, 560]]) {
    await platform.device(width, height, 1)
    await sleep(600)
    const bad: string[] = []
    for (const tab of ['General', 'Apariencia', 'Guardado', 'Edición', 'Exportación', 'Atajos', 'Ayuda']) {
      press(tab, '.settings nav')
      await sleep(350)
      const page = document.querySelector<HTMLElement>('.settings-page')!
      if (page.scrollWidth > page.clientWidth + 1) bad.push(`${tab}: se desplaza de lado`)
      bad.push(...spilled('.settings-page').map((s) => `${tab}: ${s}`), ...spilled('.settings nav'))
      await platform.snap(`tam-${width}-${tab.normalize('NFD').replace(/[^A-Za-z]/g, '')}`)
    }
    checks[`ajustes sin desbordes a ${width}×${height}`] = bad.length === 0 || bad.slice(0, 8).join(' | ')
  }
  press('General', '.settings nav')
  press('Guardado', '.settings nav')
  await sleep(200)
  press('Preguntarme', '.settings-page')
  checks['elegir preguntar'] = usePrefs.getState().saveMode === 'ask'
  document.querySelector<HTMLDialogElement>('dialog.help')!.close()

  await createProject('Prueba de guardado')
  const first = state().projectId!
  addTitle()
  await sleep(1500)
  checks['avisa de cambios sin guardar'] = (state().unsaved && document.querySelector('.unsaved') !== null) || `${state().unsaved} ${titles()}`
  checks['deja copia de recuperación'] = localStorage.getItem(`recovery:${first}`) !== null
  await platform.snap('editor-sin-guardar')

  let leaving = goHome()
  await asked()
  await platform.snap('pregunta-guardar')
  checks['tres salidas'] = Boolean(button('Cancelar', 'dialog.confirm') && button('No guardar', 'dialog.confirm') && button('Guardar', 'dialog.confirm'))
  press('Cancelar', 'dialog.confirm')
  await leaving
  checks['cancelar se queda'] = state().screen === 'editor' && titles() === 1

  await saveProject()
  await sleep(300)
  checks['guardar quita el aviso'] = !state().unsaved && !hasChanges() && localStorage.getItem(`recovery:${first}`) === null

  addTitle()
  await sleep(900)
  leaving = goHome()
  await asked()
  press('No guardar', 'dialog.confirm')
  await leaving
  checks['no guardar va al inicio'] = state().screen === 'home'
  await openStored(first)
  checks['lo no guardado se descartó'] = titles() === 1 || `${titles()}`

  await createProject('Para descartar')
  addTitle()
  await sleep(900)
  leaving = goHome()
  await asked()
  press('No guardar', 'dialog.confirm')
  await leaving
  const names = (await platform.projects()).map((p) => p.name)
  checks['un proyecto nuevo sin guardar no se queda'] = (names.length === 1 && names[0] === 'Prueba de guardado') || names.join(', ')

  // Una copia de recuperación que quedó de un cierre brusco.
  await openStored(first)
  addTitle()
  await sleep(900)
  const lost = localStorage.getItem(`recovery:${first}`)!
  leaving = goHome()
  await asked()
  press('No guardar', 'dialog.confirm')
  await leaving
  localStorage.setItem(`recovery:${first}`, lost)
  const opening = openStored(first)
  await asked()
  press('Recuperar', 'dialog.confirm')
  await opening
  await sleep(600)
  checks['recuperar los cambios'] = (titles() === 2 && state().unsaved) || `${titles()} ${state().unsaved}`

  setPref('saveMode', 'auto')
  await sleep(600)
  checks['volver a automático guarda'] = !hasChanges()
  leaving = goHome()
  await leaving
  await openStored(first)
  checks['automático no pregunta y conserva'] = titles() === 2 || `${titles()}`

  checks['el nombre va sobre el visor'] = document.querySelector('.viewer .viewer-title h1')?.textContent === 'Prueba de guardado' && !document.querySelector('.bar h1')
  await platform.snap('visor-con-nombre')
  document.querySelector<HTMLElement>('header [aria-label="Configuración"]')!.click()
  await sleep(500)
  checks['la configuración abre en el proyecto'] = document.querySelector('dialog.help .settings nav [aria-current="page"]')?.textContent === 'Proyecto' || 'no abrió en Proyecto'
  checks['configuración del proyecto sin desbordes'] = spilled('dialog.help .settings-page').join(' | ') || true
  await platform.snap('configuracion-proyecto')
  await type('#project-title', 'Nombre nuevo')
  document.querySelector('#project-title')!.dispatchEvent(new FocusEvent('focusout', { bubbles: true }))
  const pick = async (selector: string, value: string) => {
    const select = document.querySelector<HTMLSelectElement>(selector)!
    Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!.call(select, value)
    select.dispatchEvent(new Event('change', { bubbles: true }))
    await sleep(500)
  }
  checks['ya no pide duración'] = !document.querySelector('#project-seconds')
  await pick('#project-resolution', '720')
  await pick('#project-fps', '25')
  document.querySelector<HTMLDialogElement>('dialog.help')!.close()
  await sleep(300)
  const frame = projectCanvas()
  checks['nombre, resolución y fotogramas'] = (state().project === 'Nombre nuevo' && state().fps === 25 && Math.min(frame.width, frame.height) === 720) || `${state().project} ${state().fps} ${frame.width}×${frame.height}`
  const id = state().projectId!
  await goHome()
  await openStored(id)
  checks['se guardan con el proyecto'] = (state().fps === 25 && state().resolution === 720) || `${state().fps} ${state().resolution}`

  const mine = (await platform.soundLibrary()).sounds.filter((s) => s.group === 'Audio original')
  checks['el audio de las plantillas llega a la biblioteca'] = mine.length === 19 || `${mine.length}`
  // Los sonidos que piden las plantillas y los proyectos listos, por grupo.
  const library = (await platform.soundLibrary()).sounds
  const inGroup = (group: string) => library.filter((s) => s.group === group).length
  checks['los sonidos de las plantillas llegan a la biblioteca'] = (inGroup('Premium verde') === 7 && inGroup('Premium naranja') === 7 && inGroup('SFX nocturno') >= 5 && inGroup('Transiciones') >= 6) || [inGroup('Premium verde'), inGroup('Premium naranja'), inGroup('SFX nocturno'), inGroup('Transiciones')].join()
  const swiss = READY.find((r) => r.id === 'swiss')!
  await openReady(swiss.name, swiss.plan)
  await sleep(2500)
  const heard = state().items.filter((i) => i.lane < 0).map((i) => state().media[i.mediaId]?.info.name)
  checks['la plantilla suena'] = heard.includes('Postales de Suiza.m4a') || heard.join(', ')
  const sounds = (await platform.soundLibrary()).sounds
  checks['los efectos propios llegan con nombre limpio'] =
    sounds.some((s) => s.group === 'Botones e interfaz' && s.name === 'Button 2') || `${sounds.filter((s) => s.group === 'Botones e interfaz').length}`
  const music = READY.find((r) => r.id === 'music')!
  await openReady(music.name, music.plan)
  await sleep(2500)
  const played = state().items.filter((i) => i.lane < 0).map((i) => state().media[i.mediaId]?.info.name)
  checks['y el anuncio de música, con la suya'] = played.includes('Tu sonido.m4a') || played.join(', ')

  resetPrefs()
  return { checks }
}

/** El panel derecho: qué pestañas salen con cada cosa y que nada se salga ni se pierda. No exporta. */
async function rightPanel(): Promise<object> {
  const checks: Record<string, boolean | string> = {}
  await until(() => state().clips.length === 1, 'que entre al timeline')
  const panel = () => document.querySelector<HTMLElement>('aside.inspector')!
  const tabs = () => [...panel().querySelectorAll('[role=tab]')].map((t) => t.textContent!.trim())
  const open = async (name: string) => {
    panel().querySelector<HTMLButtonElement>(`[role=tab][aria-label="${name}"]`)!.click()
    await sleep(350)
  }
  const seen = (text: string) => [...panel().querySelectorAll<HTMLElement>('summary, h3, .section-title, label, label span, .field span, button')].some((el) => el.offsetParent && el.textContent!.trim().startsWith(text))
  const spilled = () => {
    const box = panel().getBoundingClientRect()
    return [...panel().querySelectorAll<HTMLElement>(':is(button, select, textarea, input, label, h2, h3, summary)')]
      .filter((el) => el.offsetParent && el.getBoundingClientRect().width > 0 && el.getBoundingClientRect().right > box.right + 1)
      .map((el) => `${el.tagName} «${el.textContent?.trim().slice(0, 24)}»`)
  }
  const walk = async (what: string, expected: string[]) => {
    checks[`${what}: pestañas`] = tabs().join() === expected.join() || tabs().join()
    const bad: string[] = []
    for (const name of expected) {
      await open(name)
      bad.push(...spilled().map((x) => `${name}: ${x}`))
      await platform.snap(`${what}-${name.normalize('NFD').replace(/[^A-Za-z]/g, '')}`)
    }
    checks[`${what}: nada se sale`] = bad.length === 0 || bad.slice(0, 6).join(' | ')
    await open(expected[0])
  }
  localStorage.removeItem('inspector-framing')
  await platform.device(1366, 760, 1)
  await sleep(700)

  useStore.setState({ selection: [state().clips[0].id], inspectorTab: 'video' })
  await sleep(600)
  await walk('video', ['Básico', 'Color', 'Audio', 'Animar', 'Más'])
  checks['video: lo común a la vista'] = seen('Posición y tamaño') && seen('Velocidad') && seen('Volumen') && !seen('Croma')
  await open('Más')
  checks['video: lo avanzado en Más'] = seen('Croma') && seen('Máscara') && seen('Curva de velocidad')
  // «Velocidad…» del menú del timeline lleva a la primera pestaña.
  useStore.setState({ inspectorTab: 'speed' })
  await sleep(300)
  checks['velocidad lleva a Básico'] = panel().querySelector('[role=tab][aria-selected=true]')!.textContent!.trim() === 'Básico'

  await addGraphic(graphicTitle('prod-card'), 0)
  await sleep(1200)
  useStore.setState({ inspectorTab: 'text' })
  await sleep(400)
  await walk('pieza', ['Contenido', 'Estilo', 'Animar', 'Más'])
  const first = panel().querySelector<HTMLTextAreaElement>('.inspector-body textarea')!
  checks['pieza: el texto es lo primero'] = Boolean(first) && first.getBoundingClientRect().bottom < panel().getBoundingClientRect().bottom && !seen('Perspectiva')
  const before = state().items.find((i) => i.id === state().selection[0])!.title!.text
  Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(first, 'Otro nombre')
  first.dispatchEvent(new Event('input', { bubbles: true }))
  await sleep(400)
  checks['pieza: escribir cambia la pieza'] = (state().items.find((i) => i.id === state().selection[0])!.title!.text === 'Otro nombre' && before !== 'Otro nombre') || before
  await open('Estilo')
  checks['pieza: colores y posición en Estilo'] = Boolean(panel().querySelector('.swatches')) && seen('Posición y tamaño')
  await open('Animar')
  checks['pieza: entrada, salida y sonido en Animar'] = seen('Entrada') && seen('Salida') && seen('Mientras dura') && seen('Sonido')
  await open('Más')
  checks['pieza: lo avanzado en Más'] = seen('Perspectiva') && seen('Mezcla y opacidad')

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
  await walk('texto', ['Contenido', 'Estilo', 'Animar', 'Más'])

  // Propiedades añadidas: cada una cambia lo que se dibuja y se quita sin dejar rastro.
  const chosen = () => state().items.find((i) => i.id === state().selection[0])!
  await open('Estilo')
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
  checks['fondo: sin pestaña vacía'] = (!tabs().includes('Contenido') && tabs()[0] === 'Estilo') || tabs().join()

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
  checks['la foto de una forma sale en «Contenido»'] = Boolean(panel().querySelector('.photo-grid.numbered canvas')) || tabs().join()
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
  checks['el material se elige en «Estilo»'] = Boolean(panel().querySelector('[aria-label="Material"] select')) || tabs().join()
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
  panel().querySelector<HTMLButtonElement>('[aria-label="Poner clave: Relieve"]')?.click()
  await sleep(500)
  const keyed = state().items.find((i) => i.id === line.id)!.title!
  checks['el material se anima con su rombo'] = Boolean(keyed.materialKeys?.depth?.keys.length) || JSON.stringify(keyed.materialKeys)

  // Una pieza nueva con diseño: se elige en «Estilo» y entra con su sonido y su letra.
  await addGraphic(graphicTitle('ui-button'), 0)
  await sleep(1500)
  useStore.setState({ inspectorTab: 'style' })
  await sleep(700)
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
  const rowOf = (label: string) => [...panel().querySelectorAll<HTMLElement>('.link-controls label')].find((l) => l.textContent!.startsWith(label))
  checks['salen «Seguir a» y «Recortar con»'] = Boolean(rowOf('Seguir a') && rowOf('Recortar con')) || tabs().join()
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
  checks['sale la curva entre claves'] = Boolean(panel().querySelector('.key-curve svg')) || tabs().join()
  ;[...panel().querySelectorAll<HTMLButtonElement>('.key-curve .chip')].find((c) => c.textContent === 'Golpe seco')?.click()
  await sleep(600)
  checks['la curva elegida queda en la clave'] = state().items.find((i) => i.id === child.id)!.keys![0].curve?.[0] === 0.87 || 'no'
  panel().querySelector('.key-curve')?.scrollIntoView({ block: 'center' })
  await sleep(400)
  checks['curva: nada se sale'] = spilled().join(' | ') || true
  await platform.snap('curva')

  // Cualquier propiedad, desde «Propiedades»: elegirla, animarla y darle su curva.
  const propBox = () => panel().querySelector<HTMLElement>('.properties')
  const propPick = () => propBox()?.querySelector('select')
  checks['sale la sección de propiedades'] = Boolean(propPick()) || tabs().join()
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
  checks['sale el control de cristal en Estilo'] = [...panel().querySelectorAll('label')].some((l) => l.textContent!.startsWith('Cristal: desenfocar')) || tabs().join()
  const penButton = (text: string) => [...panel().querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent!.trim() === text)
  penButton('Convertir en figura editable punto a punto')?.click()
  await sleep(600)
  checks['el rectángulo pasa a figura de pluma'] = edited().title!.shape!.kind === 'free' || edited().title!.shape!.kind
  penButton('Editar los puntos (pluma)')?.click()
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
  const openModule = (name: string) => document.querySelector<HTMLButtonElement>(`nav.sections button[title="${name}"]`)?.click()
  useStore.setState({ selection: [child.id], inspectorTab: 'style' })
  openModule('Materiales')
  await sleep(2500)
  checks['Materiales abre en «Todo» con sus fichas'] = (shelf().querySelectorAll('button.fx-tile').length >= 20 && shelf().querySelector('.dropdown span')?.textContent === 'Todo') || String(shelf().querySelectorAll('button.fx-tile').length)
  await platform.snap('materiales')
  card('Oro')?.click()
  await sleep(700)
  checks['el material se aplica a la forma elegida'] = edited().title!.material?.kind === 'metal' || JSON.stringify(edited().title!.material)
  const layersBefore = state().items.length
  useStore.setState({ selection: [] })
  await sleep(500)
  card('Iridiscente')?.click()
  await sleep(1200)
  checks['sin nada elegido, crea una forma con el material'] = (state().items.length === layersBefore + 1 && state().items.some((i) => i.title?.material?.kind === 'iridescent')) || String(state().items.length - layersBefore)
  useStore.setState({ selection: [child.id] })
  openModule('Animaciones')
  await sleep(2500)
  checks['Animaciones abre en «Todo»'] = (shelf().querySelector('.dropdown span')?.textContent === 'Todo' && [...shelf().querySelectorAll('h3')].length >= 6) || [...shelf().querySelectorAll('h3')].map((h) => h.textContent).join()
  await platform.snap('animaciones')
  card('Entra desde la izquierda')?.click()
  await sleep(700)
  checks['un recorrido deja sus claves'] = (edited().keys?.[0].x ?? 0) < -0.5 || JSON.stringify(edited().keys)
  useStore.setState({ selection: [] })
  await sleep(500)
  const textsBefore = state().items.length
  card('Suben')?.click()
  await sleep(1200)
  const lettered = state().items.find((i) => i.title?.animators?.length)
  checks['una animación letra a letra crea su texto'] = (state().items.length === textsBefore + 1 && Boolean(lettered?.title?.propKeys?.['anim.0.offset'])) || String(state().items.length - textsBefore)
  if (lettered) {
    player.seek(lettered.at + 0.3)
    useStore.setState({ selection: [lettered.id], inspectorTab: 'motion' })
    await sleep(1200)
    checks['el texto enseña sus animadores'] = Boolean(panel().querySelector('.text-animators details.animator')) || tabs().join()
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
  dragData.setData('application/x-corte-material', 'orbe-plata')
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
  await chooseOption('De proyectos')
  await sleep(3500)
  const projectTiles = [...document.querySelectorAll<HTMLButtonElement>('.library button.fx-tile')]
  checks['«De proyectos» enseña sus elementos'] = projectTiles.length > 20 || String(projectTiles.length)
  const beforeElement = state().items.length
  // Un elemento con varias capas (la ficha dice «nombre · proyecto»).
  const wide = new Set(projectLibrary().elements.filter((e) => e.items.length > 3).map((e) => `${e.name} · ${e.project}`))
  projectTiles.find((b) => wide.has(b.textContent?.trim() ?? ''))?.click()
  await sleep(1800)
  checks['un elemento de un proyecto entra con todas sus capas'] = state().items.length - beforeElement > 3 || String(state().items.length - beforeElement)
  await platform.snap('de-proyectos')

  useStore.setState({ penEdit: null })
  return { checks }
}

/** Cómo quedó cada archivo importado: foto, video o sonido, y su tamaño. No exporta. */
async function mediaKinds(): Promise<object> {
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
async function promoShots(): Promise<object> {
  const shots: Record<string, unknown> = {}
  const box = (el: Element | null | undefined) => {
    if (!el) return null
    const r = el.getBoundingClientRect()
    return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]
  }
  const find = (selector: string) => document.querySelector(selector)
  const button = (text: string) => [...document.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent?.trim() === text)
  const snap = async (name: string, wait = 1800) => {
    step = `foto ${name}`
    await sleep(wait)
    shots[name] = {
      visor: box(find('.stage canvas')),
      timeline: box(find('.timeline canvas')),
      biblioteca: box(find('aside.library')),
      inspector: box(find('aside.inspector')),
      herramientas: box(find('.toolbar')),
      secciones: [...document.querySelectorAll('nav.sections button')].map((b) => ({ nombre: b.getAttribute('title'), caja: box(b) })),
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
  await wall('p-textos', 'text', 'Animaciones')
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
async function blankCanvas(): Promise<object> {
  // El logo de prueba, apuntado antes de cambiar de proyecto (cada uno tiene su biblioteca).
  const logoFile = state().order.map((id) => state().media[id].info).find((info) => info.name.endsWith('.svg'))
  const steps: Record<string, unknown> = {}
  const seen = async (name: string, run: () => unknown) => {
    step = name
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
  step = 'sonido de las piezas'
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
  step = 'logo propio'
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

const describe = (clips: Clip[]) =>
  clips.map((c) => {
    const index = state().order.indexOf(c.mediaId)
    const volume = c.muted ? 0 : c.volume
    return `${index}:${+c.from.toFixed(4)}-${+c.to.toFixed(4)}${volume === 1 ? '' : `@${volume}`}`
  })

async function editByKeyboard() {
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

async function tracks() {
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
  checks['B-roll con C y W'] = items().join(', ') === 'other 0-2.5 en 2.5 pista 1' || items().join(', ')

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

async function tools() {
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
async function extras() {
  const checks: Record<string, boolean | string> = {}
  const press = async (key: string, modifiers: { ctrl?: boolean } = {}) => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key, ctrlKey: modifiers.ctrl, bubbles: true }))
    await sleep(80)
  }
  const click = async (label: string) => {
    document.querySelector<HTMLElement>(`[aria-label="${label}"]`)!.click()
    await sleep(120)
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
  checks['el panel ofrece bajar con la voz'] =
    document.querySelector<HTMLInputElement>('.inspector input[role=switch]')?.checked === true
  await setSlider('fadeIn', 1)
  checks['fundido de entrada desde el panel'] = (state().items[0].fadeIn === 1 && at(0.5) < 0.6) || String(at(0.5))
  useStore.setState({ selection: [state().clips[0].id] })
  await sleep(200)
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
  await click('Silenciar la principal')
  checks['silenciar la principal'] = currentSound().main.every((p) => p.volume === 0)
  await click('Silenciar la principal')

  await click('Bloquear la principal')
  player.seek(5.0001)
  await sleep(300)
  useStore.setState({ selection: [], notice: null })
  await press('s')
  checks['la principal bloqueada no se corta'] =
    (state().clips.length === 1 && String(state().notice).includes('bloqueada')) || JSON.stringify(state().clips)
  await click('Bloquear la principal')

  await click('Bloquear Audio 1')
  await press('a', { ctrl: true })
  await press('Delete')
  checks['la pista bloqueada no se borra'] = state().items.length === 1 || JSON.stringify(state().items)
  checks['lo demás sí se borra'] = state().clips.length === 0 || JSON.stringify(state().clips)
  return { checks }
}

/** a.mp4: 5 s rojo y 5 s verde; b.mp4: azul; logo.png: amarillo con borde transparente; foto.jpg: girada. */
async function frame() {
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
  checks['congelar inserta una foto de 2 s'] =
    (state().clips.length === 3 && info(still.mediaId).image && Math.abs(player.duration - 12) < 0.05) ||
    `${state().clips.length} clips, ${player.duration} s`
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
async function text() {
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
async function montage() {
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
    const row = document.querySelector('[aria-label="Silenciar la principal"]')!.parentElement!.getBoundingClientRect()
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

/** quiet.mp4 y loud.mp4 (tono flojo y fuerte, 8 s) y ruido.wav (tono con soplido). */
async function sound() {
  const checks: Record<string, boolean | string> = {}
  const button = async (label: string) => {
    const found = [...document.querySelectorAll<HTMLButtonElement>('.inspector button')].find((e) => e.textContent!.includes(label))
    found!.click()
    await sleep(300)
  }
  await until(() => state().clips.length >= 2, 'que entren al timeline')
  await sleep(800)
  const [quiet, loud, noisy] = state().order
  const first = newClip(quiet, 8)
  const second = newClip(loud, 8)
  useStore.setState({ clips: [first, second], items: [], selection: [first.id, second.id], past: [], future: [] })
  await sleep(300)

  useStore.setState({ notice: null })
  await button('Igualar volumen')
  await until(() => state().notice?.startsWith('Volumen igualado') === true, 'medir', 60_000)
  const [a, b] = state().clips
  checks['iguala: sube el flojo y baja el fuerte'] = (a.volume > 1.3 && b.volume < 0.8) || `${a.volume} ${b.volume}`

  useStore.setState({ selection: [first.id] })
  player.seek(2)
  await sleep(400)
  await button('Punto de volumen')
  const timeline = document.querySelector<HTMLCanvasElement>('.timeline canvas')!
  const box = timeline.getBoundingClientRect()
  const row = document.querySelector('[aria-label="Silenciar la principal"]')!.parentElement!.getBoundingClientRect()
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
  await button('Reducir ruido')
  await until(() => state().notice?.startsWith('Ruido reducido') === true, 'reducir el ruido', 60_000)
  checks['reducir ruido cambia el clip por la copia limpia'] = state().items[0].mediaId !== noisy
  return { checks, volumes: [a.volume, b.volume] }
}

/** solido.mp4 (azul grisáceo), a.mp4 (rojo y verde) y hdr.mp4 (naranja en HDR). */
async function finish() {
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
async function more() {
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

/** Dos fotos: paneles, zoom y todos los efectos, filtros y transiciones. */
async function fx() {
  const checks: Record<string, boolean | string> = {}
  await until(() => state().clips.length === 3, 'que entren al timeline')
  await sleep(1000)
  const [a, b, movie] = state().order
  const still = (media: string, extra: Partial<Clip> = {}): Clip => ({ ...newClip(media, 3600), from: 0, to: 1, ...extra })
  const press = async (selector: string) => {
    document.querySelector<HTMLElement>(selector)!.click()
    await sleep(250)
  }
  const tile = (name: string) =>
    [...document.querySelectorAll<HTMLButtonElement>('.library .fx-tile')].find((e) => e.textContent === name)!
  const section = (name: string) => press(`.sections button[title="${name}"]`)

  // ---- los paneles ponen cosas ----
  useStore.setState({ clips: [still(a), still(b)], items: [], selection: [], past: [], future: [] })
  player.seek(1)
  await sleep(400)
  await section('Transiciones')
  tile('Círculo abre').click()
  await sleep(500)
  checks['una transición desde el panel'] = state().clips[1].transition?.id === 'circleopen' || JSON.stringify(state().clips)
  await platform.shot('transiciones')
  await section('Efectos')
  tile('Viñeta').click()
  await sleep(300)
  tile('Grano').click()
  await sleep(300)
  tile('Vibración').click()
  await sleep(500)
  const chosen = () => [...state().clips].find((c) => c.effects?.length)
  checks['efectos combinados desde el panel'] = chosen()?.effects?.map((e) => e.id).join() === 'vignette,grain,shake' || JSON.stringify(state().clips.map((c) => c.effects))
  await platform.shot('efectos')
  await section('LUTs')
  tile('Cine').click()
  await sleep(500)
  checks['un filtro desde el panel'] = state().clips.some((c) => c.filter?.id === 'cine')
  await platform.shot('filtros')
  commands.undo()
  await sleep(200)
  checks['deshacer quita el filtro'] = !state().clips.some((c) => c.filter)
  setScale(0.85)
  await sleep(600)
  await section('Texto')
  tile('Neón').click()
  await sleep(800)
  checks['un estilo de texto desde el panel'] = state().items.some((i) => i.title?.glow)
  await platform.shot('texto')
  const tab = (name: string) => [...document.querySelectorAll<HTMLButtonElement>('.library [role=tab]')].find((e) => e.textContent === name)!
  tab('Animaciones').click()
  await sleep(600)
  tile('Máquina de escribir').click()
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
  tile('Amarillo').dispatchEvent(new DragEvent('dragstart', { bubbles: true, dataTransfer: data }))
  const payload = data.getData(TEXT_DRAG)
  checks['la ficha de texto se puede arrastrar'] = (tile('Amarillo').draggable && payload.includes('#ffd60a')) || payload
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
  checks['el panel de audio'] = document.querySelector('.library .fx-actions button') !== null
  await section('Medios')

  // ---- panel derecho, curvas, color y capas ----
  useStore.setState({ clips: [{ ...newClip(movie, 6) }], items: [], selection: [], past: [], future: [] })
  await sleep(400)
  useStore.setState({ selection: [state().clips[0].id] })
  await sleep(500)
  const tabs = [...document.querySelectorAll('.inspector [role=tab]')].map((e) => e.getAttribute('aria-label'))
  checks['pestañas del panel derecho'] = tabs.join() === 'Ajustes,Animar,Color,Velocidad' || tabs.join()
  checks['importar es solo el icono'] = document.querySelector('[aria-label="Importar"]')?.textContent === ''
  checks['invertir está en la barra'] = [...document.querySelectorAll('.toolbar button')].some((e) => e.getAttribute('aria-label')?.startsWith('Invertir'))
  await platform.shot('panel')
  const click = async (text: string, scope = '.inspector') => {
    ;[...document.querySelectorAll<HTMLButtonElement>(`${scope} button`)].find((e) => e.textContent!.trim() === text)!.click()
    await sleep(300)
  }
  document.querySelector<HTMLButtonElement>('.inspector [role=tab][aria-label="Básico"]')!.click()
  await sleep(300)
  await click('Héroe')
  const curved = state().clips[0]
  checks['un preajuste de curva cambia la duración'] = (curved.curve?.length === 5 && Math.abs(player.duration - 6) > 0.3) || `${player.duration}`
  const plot = document.querySelector<SVGSVGElement>('.curve > svg')!
  plot.scrollIntoView({ block: 'center' })
  await sleep(200)
  const box = plot.getBoundingClientRect()
  const points = () => state().clips[0].curve!.length
  plot.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, clientX: box.left + box.width * 0.15, clientY: box.top + box.height * 0.3 }))
  await sleep(300)
  checks['doble clic añade un punto a la curva'] = points() === 6 || `${points()}`
  const dot = plot.querySelectorAll('circle')[1].getBoundingClientRect()
  const before = state().clips[0].curve![1][1]
  await platform.mouse('mousePressed', dot.left + dot.width / 2, dot.top + dot.height / 2)
  await platform.mouse('mouseMoved', dot.left + dot.width / 2, dot.top - 20)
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
  const first = tile('Temblor').querySelector('canvas')!
  const pixels = () => first.getContext('2d')!.getImageData(0, 0, 128, 128).data.reduce((sum, v, i) => sum + (i % 97 === 0 ? v : 0), 0)
  const one = pixels()
  await sleep(500)
  checks['las miniaturas de efectos animados se mueven'] = pixels() !== one || `${one}`
  await platform.shot('animados')
  useStore.setState({ clips: [{ ...newClip(movie, 6) }], items: [], selection: [], past: [], future: [] })
  await sleep(600)
  {
    const data = new DataTransfer()
    tile('Glitch').dispatchEvent(new DragEvent('dragstart', { bubbles: true, dataTransfer: data }))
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
  const main = () => canvasBox().top + (document.querySelector('[aria-label="Silenciar la principal"]')!.getBoundingClientRect().top - canvasBox().top) + 8
  const drop = async (panel: string, name: string, time: number) => {
    await section(panel)
    const data = new DataTransfer()
    tile(name).dispatchEvent(new DragEvent('dragstart', { bubbles: true, dataTransfer: data }))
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
  checks['un efecto arrastrado a su clip'] = (state().clips[0].effects?.[0].id === 'negative' && !state().clips[1].effects) || JSON.stringify(state().clips.map((c) => c.effects))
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
  TRANSITIONS.filter((t, i) => !t.group.startsWith('Mil · ') || i % 40 === 0).forEach(({ id }, i) => add(`transición ${id}`, still(i % 2 ? a : b, { transition: { id, duration: 0.8 } }), -0.1))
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
  // Efectos animados, uno por uno, a los 0,4 s de su clip.
  for (const effect of ANIMATED) add(`animado ${effect.id}`, still(a, { effects: [{ id: effect.id, amount: 0.8 }] }), 0.4)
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
  for (const test of cases) {
    player.seek(test.time)
    // El video necesita decodificar hasta ese instante.
    await sleep(test.name.startsWith('curva') || test.name.startsWith('video') ? 900 : 120)
    seen.push({ ...test, pixels: grab() })
  }
  useStore.setState({ notice: null })
  await exportVideo({ ...state().settings, mode: 'full', format: 'mkv', codec: 'h264', quality: 'high', width: 0, height: 0, fps: 0, range: false })
  checks['exportar todo junto'] = String(state().notice).includes('exportado') || String(state().notice)
  await platform.shot('aviso')
  checks['el aviso ofrece ver el archivo, sin nombrarlo'] =
    (document.querySelector('.toast .toast-action')?.textContent === 'Ver en carpeta' && !String(state().notice).includes('.mkv')) ||
    String(state().notice)
  return { checks, size: [stage.width, stage.height], cases: seen }
}

/** Un video largo: cuánto tarda cortar y exportar de las tres formas. */
async function perf() {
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
async function queueSave() {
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
async function queueRun() {
  const checks: Record<string, boolean | string> = {}
  checks['la cola sigue al volver a abrir'] = state().queue.length === 2 || `${state().queue.length}`
  useStore.setState({ notice: null })
  await runQueue()
  checks['se exporta entera'] = (state().queue.length === 0 && String(state().notice).startsWith('Cola terminada')) || String(state().notice)
  checks['y deja de estar guardada'] = localStorage.getItem('queue') === null
  return { checks }
}

/** charla.mp4: tres frases en español separadas por silencios. */
async function speech() {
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

async function home() {
  const checks: Record<string, boolean | string> = {}
  const click = (selector: string) => document.querySelector<HTMLElement>(selector)!.click()
  const names = () => [...document.querySelectorAll('.project strong')].map((e) => e.textContent)
  const submit = async (name: string) => {
    await until(() => document.querySelector('#project-name') !== null, 'el diálogo del nombre', 5000)
    const input = document.querySelector<HTMLInputElement>('#project-name')!
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, name)
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await sleep(100)
    click('.sheet button[type=submit]')
  }
  // Los proyectos de pruebas anteriores se quitan.
  for (const old of await platform.projects()) await platform.deleteProject(old.id)

  await until(() => state().clips.length === 1, 'que entre al timeline')
  const path = state().media[state().clips[0].mediaId].info
  await goHome()
  checks['inicio sin proyectos'] = state().screen === 'home' && names().length === 0

  click('.new-project')
  await submit('Mi viaje')
  await until(() => state().screen === 'editor' && state().projectId !== null, 'entrar al proyecto', 10_000)
  // Un proyecto nuevo trae solo su fondo por defecto: está en blanco.
  checks['proyecto nuevo con nombre'] = (state().project === 'Mi viaje' && isBlank(state().clips, state().items)) || `${state().project} · ${describe(state().clips).join()}`

  const found = await platform.resolve([path.path])
  addImported(found[0]!)
  await until(() => state().clips.length === 1, 'añadir el video', 20_000)
  player.seek(5.0001)
  await sleep(900)
  await goHome()
  const [saved] = state().projects
  checks['se guarda solo con miniatura y duración'] =
    (saved?.name === 'Mi viaje' && Math.abs(saved.duration - 40) < 0.1 && Boolean(saved.thumbnail)) || JSON.stringify(saved)
  checks['aparece en el inicio'] = names().join() === 'Mi viaje' && document.querySelector('.hero h2')?.textContent === 'Mi viaje'

  click('[aria-label="Cambiar el nombre de Mi viaje"]')
  await submit('Viaje a la costa')
  await until(() => names().includes('Viaje a la costa'), 'renombrar', 10_000)
  checks['renombrar'] = names().join() === 'Viaje a la costa'

  click('[aria-label="Duplicar Viaje a la costa"]')
  await until(() => names().length === 2, 'duplicar', 10_000)
  checks['duplicar proyecto'] = names().includes('Viaje a la costa (copia)')

  click('[aria-label="Abrir Viaje a la costa"]')
  await until(() => state().screen === 'editor' && state().clips.some((c) => !isBase(c)), 'abrir', 30_000)
  checks['abrir recupera los cortes'] = (describe(state().clips).join() === '0:0-40' && state().project === 'Viaje a la costa') || `${state().project} · ${describe(state().clips).join()}`

  await goHome()
  click('[aria-label="Borrar Viaje a la costa (copia)"]')
  await until(() => document.querySelector('.confirm .primary.danger') !== null, 'la confirmación', 5000)
  click('.confirm .primary.danger')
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

async function preview(script: string) {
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
async function play(prepare: () => void) {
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
