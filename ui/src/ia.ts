/**
 * Las órdenes de una IA sobre la aplicación abierta. Llegan por el canal que abre la aplicación
 * (encendido de fábrica, ver Configuración → Agentes) y usan las mismas funciones que los botones, así que
 * todo se ve al momento y se deshace como cualquier cambio.
 */

import { viewName } from './model/viewcam'
import { useViewCamera } from './viewCamera'
import { duration } from './model/timeline'
import { hosted, platform, type AiOrder } from './platform'
import { loadReady } from './model/ready'
import { addToLibrary, currentLibrary, replaceLibrary, setMediaFolder } from './myLibrary'
import { usePrefs, setPref } from './preferences'
import { isLayout, LAYOUTS } from './model/layouts'
import {
  createProject,
  hasChanges,
  loadProject,
  notify,
  openStored,
  player,
  projectData,
  redo,
  refreshProjects,
  replaceProject,
  saveNow,
  undo,
  useStore,
} from './store'
import { ordered, perform, targets } from './task'
import { useBackdrop } from './viewBackdrop'

const state = () => useStore.getState()

const fail = (message: string): never => {
  throw new Error(message)
}

const round = (n: number) => Math.round(n * 100) / 100

/** Para saber si la persona cambió algo entre que la IA leyó y escribe. */
function version(): string {
  const text = JSON.stringify(projectData())
  let hash = 5381
  for (let i = 0; i < text.length; i++) hash = ((hash << 5) + hash + text.charCodeAt(i)) | 0
  return `${text.length}.${hash >>> 0}`
}

function estado() {
  const { screen, project, projectId, selection, clips, dialog, confirm, toasts, past, future } = state()
  const open = Boolean(projectId) && screen === 'editor'
  const numbers = ordered().flatMap((item, i) => (selection.includes(item.id) ? [i + 1] : []))
  return {
    pantalla: screen,
    proyecto: open ? project : null,
    id: open ? projectId : null,
    cursor: round(player.time),
    segundos: round(duration(clips)),
    reproduciendo: player.playing,
    // Lo que se ve detrás en el visor: «negro» o «cuadricula». Solo es de la vista; se cambia con los botones «Fondo negro» y «Transparencia (cuadrícula)».
    fondoVisor: useBackdrop.getState().mode === 'grid' ? 'cuadricula' : 'negro',
    vistaCamara: viewName(useViewCamera.getState().view),
    // Dónde va cada panel de la ventana (ver la orden «distribucion»).
    distribucion: usePrefs.getState().layout,
    capasElegidas: numbers,
    principalElegidos: clips.flatMap((c, i) => (selection.includes(c.id) ? [i + 1] : [])),
    sePuedeDeshacer: past.length > 0,
    sePuedeRehacer: future.length > 0,
    ...(dialog ? { dialogo: dialog } : {}),
    ...(confirm ? { pregunta: confirm.title } : {}),
    avisos: toasts.slice(-3).map((t) => t.text),
    ...(open ? { version: version(), datos: { ...projectData(), name: project, duration: duration(clips) } } : {}),
  }
}

/** Cambiar de proyecto no puede perder nada ni quedarse esperando una pregunta. */
function beforeLeaving(): void {
  if (state().progress !== null) fail('Se está exportando: espera a que termine.')
  if (usePrefs.getState().saveMode === 'ask' && hasChanges())
    fail('Hay cambios sin guardar. Guárdalos (orden «guardar») o pide a la persona que decida.')
}

// ---------- La ventana ----------

const CONTROLS = 'button, a[href], input, select, textarea, summary, [role="button"], [role="tab"], [role="switch"], [role="menuitem"], [role="slider"], [role="option"]'

interface Control {
  nombre: string
  tipo: string
  x: number
  y: number
  valor?: string
  desactivado?: boolean
  activo?: boolean
}

const nameOf = (el: HTMLElement): string => {
  // En un campo, su etiqueta; en un botón, lo que se lee en él (una ficha se llama como dice, no
  // como su texto de ayuda) y, si es solo un icono, su título.
  const field = el.tagName === 'INPUT' || el.tagName === 'SELECT' || el.tagName === 'TEXTAREA'
  const read = field ? (el as HTMLInputElement).labels?.[0]?.querySelector('span')?.textContent || (el as HTMLInputElement).labels?.[0]?.textContent : el.textContent
  const text = el.getAttribute('aria-label') || read?.trim() || el.getAttribute('title') || (el as HTMLInputElement).placeholder || ''
  return text.replace(/\s+/g, ' ').trim().slice(0, 80)
}

/** Lo que se puede tocar ahora mismo: visible, sin nada encima y fuera de lo reservado. */
function controls(): Control[] {
  const found: Control[] = []
  for (const el of document.querySelectorAll<HTMLElement>(CONTROLS)) {
    const box = el.getBoundingClientRect()
    const x = box.left + box.width / 2
    const y = box.top + box.height / 2
    if (box.width < 2 || box.height < 2 || x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) continue
    const top = document.elementFromPoint(x, y)
    if (!top || !(el === top || el.contains(top) || top.contains(el)) || el.closest('[data-sin-ia]')) continue
    const input = el as HTMLInputElement
    const name = nameOf(el)
    if (!name) continue
    found.push({
      nombre: name,
      tipo: el.getAttribute('role') || (el.tagName === 'INPUT' ? input.type : el.tagName.toLowerCase()),
      x: Math.round(x),
      y: Math.round(y),
      ...(el.tagName === 'SELECT' || (el.tagName === 'INPUT' && !['button', 'checkbox', 'radio', 'file'].includes(input.type)) ? { valor: input.value.slice(0, 80) } : {}),
      ...(input.disabled ? { desactivado: true } : {}),
      ...(el.getAttribute('aria-pressed') === 'true' || el.getAttribute('aria-selected') === 'true' || input.checked ? { activo: true } : {}),
    })
  }
  return found
}

const plain = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim()

/** Dónde está el control que se llama así; con varios iguales, `n` (desde 1). */
function where(order: AiOrder): Control {
  const wanted = plain(String(order.nombre ?? ''))
  if (!wanted) fail('Falta «nombre».')
  const all = controls().filter((c) => !c.desactivado)
  const exact = all.filter((c) => plain(c.nombre) === wanted)
  const list = exact.length ? exact : all.filter((c) => plain(c.nombre).includes(wanted))
  const n = Number(order.n ?? 1)
  return list[n - 1] ?? fail(list.length ? `Solo hay ${list.length} que se llamen así.` : `No veo ningún control «${order.nombre}». Mira la orden «controles».`)
}

/** Ni el interruptor de la IA ni su apartado los toca ella, con el ratón o con el teclado. */
function allowed(points: { x: number; y: number }[]): void {
  const reached = points.length ? points.map((p) => document.elementFromPoint(p.x, p.y)) : [document.activeElement]
  if (reached.some((el) => el?.closest('[data-sin-ia]'))) fail('Eso solo lo puede tocar la persona.')
}

// ---------- Las órdenes ----------

const ORDERS: Record<string, (order: AiOrder) => unknown> = {
  estado,
  medidas: () => ({ width: innerWidth, height: innerHeight, density: devicePixelRatio }),
  controles: () => ({ ancho: innerWidth, alto: innerHeight, controles: controls() }),
  donde: where,
  pulsar: where,
  permitido: (o) => allowed((o.puntos as { x: number; y: number }[]) ?? []),
  ir: (o) => {
    const time = Number(o.en)
    if (!Number.isFinite(time) || time < 0) fail('Falta «en» (segundos).')
    player.pause()
    player.seek(time)
    return { cursor: round(player.time) }
  },
  reproducir: async () => {
    await player.play()
  },
  pausar: () => player.pause(),
  seleccionar: (o) => {
    const empty = o.capas === undefined && o.capa === undefined && o.principal === undefined && o.principales === undefined
    useStore.setState({ selection: empty ? [] : targets(o) })
  },
  // La biblioteca propia: leerla, sumarle cosas o dejarla como llega (ver myLibrary.ts).
  biblioteca: (o) => {
    if (o.accion === 'leer' || o.accion === undefined) return currentLibrary()
    if (o.accion === 'sumar') return addToLibrary(o.datos)
    if (o.accion === 'reemplazar') {
      replaceLibrary(o.datos)
      return { ok: true }
    }
    // Dónde están en este equipo los videos y sonidos de la biblioteca (lo dice la herramienta de las IA).
    if (o.accion === 'carpeta') {
      setMediaFolder(typeof o.datos === 'string' ? o.datos : '')
      return { ok: true }
    }
    return fail('La biblioteca se lee, se suma (sumar), se sustituye (reemplazar) o se le dice dónde están sus archivos (carpeta).')
  },
  // La distribución de la ventana: sin «id» dice la de ahora y las que hay; con «id» la cambia (es solo de la vista).
  distribucion: (o) => {
    const id = o.id
    if (id !== undefined) {
      if (!isLayout(id)) fail(`No hay ninguna distribución «${String(id)}»: ${LAYOUTS.map((l) => l.id).join(', ')}.`)
      else setPref('layout', id)
    }
    return { actual: usePrefs.getState().layout, opciones: LAYOUTS.map((l) => ({ id: l.id, nombre: l.name, descripcion: l.hint })) }
  },
  deshacer: () => undo(),
  rehacer: () => redo(),
  guardar: async () => {
    if (!(await saveNow())) fail('No se pudo guardar.')
  },
  poner: async (o) => {
    if (!state().projectId || state().screen !== 'editor') fail('No hay ningún proyecto abierto: usa «abrir» o «nuevo».')
    if (state().progress !== null) fail('Se está exportando: espera a que termine.')
    if (o.base && o.base !== version()) fail('La persona cambió algo mientras trabajabas: vuelve a leer y repite.')
    await replaceProject(o.proyecto)
    return { version: version() }
  },
  acciones: async (o) => {
    if (!state().projectId) fail('No hay ningún proyecto abierto.')
    const result = await perform(o.acciones as Record<string, unknown>[])
    if (!result.ok) fail(`${result.error} Lo hecho antes queda puesto: se deshace con «deshacer».`)
    return { acciones: result.acciones }
  },
  proyectos: async () => {
    await refreshProjects()
    return state()
      .projects.map((p) => ({ id: p.id, nombre: p.name, segundos: round(p.duration), cambiado: new Date(p.modified).toISOString() }))
      .sort((a, b) => b.cambiado.localeCompare(a.cambiado))
  },
  abrir: async (o) => {
    beforeLeaving()
    await refreshProjects()
    if (!state().projects.some((p) => p.id === o.id)) fail('No hay ningún proyecto con ese id: mira «proyectos».')
    await openStored(String(o.id))
  },
  nuevo: async (o) => {
    beforeLeaving()
    if (!(await createProject(String(o.nombre ?? 'Proyecto de la IA')))) fail('No se creó el proyecto.')
  },
  antesDeAbrir: async () => {
    beforeLeaving()
    if (state().projectId) await saveNow()
  },
  cargar: async (o) => {
    const project = o.proyecto as { name?: string }
    await loadProject(project, String(o.id), project.name ?? null)
  },
}

let told = false

/** Una orden, venga por el canal de la aplicación o, en el navegador, de window.primecut. */
async function runOrder(order: AiOrder): Promise<unknown> {
  if (!usePrefs.getState().aiControl) fail('La persona tiene apagado el control por IA.')
  const run = ORDERS[order.orden] ?? fail(`No conozco la orden «${order.orden}».`)
  // Sus órdenes pueden nombrar cosas sacadas de las recreaciones: se esperan. Si no llegan, se sigue sin ellas.
  await loadReady().catch(() => undefined)
  if (!told) {
    told = true
    notify(hosted ? 'Una IA está usando la aplicación. Lo puedes apagar arriba, en «Agentes».' : 'Una IA está usando el editor.', { key: 'ia' })
  }
  return run(order)
}

/** En el navegador (la demo web) no hay aplicación detrás: solo tienen sentido estas. */
const IN_THE_BROWSER = ['estado', 'medidas', 'controles', 'donde', 'permitido', 'ir', 'reproducir', 'pausar', 'seleccionar', 'distribucion', 'deshacer', 'rehacer', 'poner', 'acciones', 'cargar']

/**
 * La demo web: una IA que maneja un navegador (Claude en Chrome, Playwright, el navegador de un agente…) usa las
 * mismas órdenes que por el canal de la aplicación, llamando a `await window.primecut.orden({ orden: 'estado' })`.
 * La guía para ellas está en agentes.md, junto a la demo. Solo llega a lo que ya puede tocar quien abre la página.
 */
export function startBrowserAi(): void {
  // Sin proyectos guardados, lo que hay en pantalla es el proyecto: así «estado», «poner» y «acciones» tienen dónde trabajar.
  if (!state().projectId) useStore.setState({ projectId: 'navegador', project: 'Mi video' })
  const api = Object.freeze({
    version: 1,
    guia: new URL(`${import.meta.env?.BASE_URL ?? '/'}agentes.md`, location.href).href,
    ordenes: () => [...IN_THE_BROWSER],
    orden: (order: AiOrder): Promise<unknown> => {
      if (!order || typeof order.orden !== 'string') return Promise.reject(new Error('Pasa un objeto con «orden», p. ej. { orden: "estado" }.'))
      if (!IN_THE_BROWSER.includes(order.orden)) return Promise.reject(new Error(`«${order.orden}» solo funciona en la aplicación de Windows. Aquí: ${IN_THE_BROWSER.join(', ')}.`))
      return runOrder(order)
    },
  })
  Object.defineProperty(window, 'primecut', { value: api, enumerable: true })
}

/** Las que hace la aplicación y no la interfaz (MainWindow.Ai.cs): servida al navegador también llegan. */
const IN_THE_APP = ['importar', 'abrirArchivo']

/** Órdenes internas o de la ventana: en el navegador, la captura y los clics los hace la propia IA. */
const NOT_LISTED = new Set(['antesDeAbrir', 'pulsar', 'permitido'])

/**
 * La aplicación servida al navegador (`Prime Cut Pro.exe --servidor`): `window.primecut` con TODAS las órdenes del
 * canal de la aplicación, que van por ella (MainWindow.Ai.cs) como las del servidor MCP. Guía: agentes.md.
 */
export function startServedAi(): void {
  const list = [...Object.keys(ORDERS).filter((o) => !NOT_LISTED.has(o)), ...IN_THE_APP]
  const api = Object.freeze({
    version: 1,
    aplicacion: true,
    guia: new URL('/agentes.md', location.href).href,
    ordenes: () => [...list],
    orden: (order: AiOrder): Promise<unknown> => {
      if (!order || typeof order.orden !== 'string') return Promise.reject(new Error('Pasa un objeto con «orden», p. ej. { orden: "estado" }.'))
      return platform.aiOrder(order)
    },
  })
  Object.defineProperty(window, 'primecut', { value: api, enumerable: true })
}

export function startAi(): void {
  platform.onAi((request, order) => {
    void (async () => {
      try {
        platform.aiReply(request, await runOrder(order))
      } catch (e) {
        platform.aiReply(request, null, (e as Error).message || 'No se pudo.')
      }
    })()
  })
  platform.aiControl(usePrefs.getState().aiControl)
  usePrefs.subscribe((now, before) => {
    if (now.aiControl !== before.aiControl) {
      told = false
      platform.aiControl(now.aiControl)
    }
  })
}
