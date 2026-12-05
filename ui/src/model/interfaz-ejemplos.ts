/**
 * Dos proyectos listos hechos con componentes de interfaz, su tema y sus gestos:
 * un chat en el móvil y un panel web con cursor y acercamientos. Todo queda en capas
 * sueltas con nombre, para cambiar textos, colores o tiempos.
 */
import type { Item } from './connected.ts'
import { aplicarGesto, type GestoId, type GestoOpciones } from './interfaz-gestos.ts'
import { construirComponente, temaById, type InterfazTema } from './interfaz.ts'
import { layer, shape, text } from './layered.ts'
import type { MotionPlan } from './motionplans.ts'

interface Scene {
  items: Item[]
  put: (id: string, how: { at: number; seconds: number; x?: number; y?: number; tamano?: number; texto?: string; segundoTexto?: string }) => number[]
  own: (name: string, title: ReturnType<typeof text>, at: number, seconds: number) => number[]
  gesture: (ids: number[], gesto: GestoId, at: number, how?: GestoOpciones) => void
}

function scene(theme: InterfazTema, aspect: number): Scene {
  const items: Item[] = []
  const place = (name: string, title: ReturnType<typeof text>, at: number, seconds: number) => {
    const lane = Math.max(1, ...items.map((i) => i.lane)) + 1
    const made = layer(name, title, at, at + seconds, lane)
    items.push(made)
    return [made.id]
  }
  const put: Scene['put'] = (id, how) => {
    const base = Math.max(0, ...items.map((i) => i.lane)) + 1
    const built = construirComponente(id, theme, { ...how, aspecto: aspect })
    const group = 1 + Math.max(0, ...items.map((i) => i.group ?? 0))
    built.forEach((item, i) => items.push({ ...item, lane: base + i, group }))
    return built.map((i) => i.id)
  }
  const gesture: Scene['gesture'] = (ids, gesto, at, how = {}) => {
    const result = aplicarGesto(items, ids, gesto, at, { ...how, tema: theme })
    items.splice(0, items.length, ...result.items)
  }
  return { items, put, own: place, gesture }
}

/** Chat en el móvil: tema claro, burbujas, «escribiendo…» y un aviso que entra y se va. */
export function planChatMovil(): MotionPlan {
  const theme = temaById('claro')
  const total = 10
  const { items, put, own, gesture } = scene(theme, 9 / 16)

  own('Fondo', shape({ kind: 'rect', width: 0.6, height: 1.04, corner: 0 }, 0.5, 0.5, theme.fondo), 0, total)
  put('telefono', { at: 0, seconds: total, x: 0.5, y: 0.52, tamano: 1.08, texto: 'Mensajes' })
  own('Cabecera', text('Mensajes', 0.5, 0.335, 0.045, theme.texto, { font: theme.letra, bold: true }), 0, total)
  own('Subtítulo', text('Ana · en línea', 0.5, 0.375, 0.024, theme.suave, { font: theme.letra }), 0, total)

  const incoming = put('burbuja-ajena', { at: 0.7, seconds: total - 0.7, x: 0.515, y: 0.46, tamano: 0.7, texto: '¿Cómo va el diseño?' })
  gesture(incoming, 'mensaje', 0.35)
  const mine = put('burbuja-mia', { at: 3.2, seconds: total - 3.2, x: 0.53, y: 0.56, tamano: 0.7, texto: 'Ya está listo. Te paso la vista.' })
  gesture(mine, 'abrir', 3.1)
  const reply = put('burbuja-ajena', { at: 6.4, seconds: total - 6.4, x: 0.515, y: 0.66, tamano: 0.7, texto: '¡Perfecto! Lo reviso ahora.' })
  gesture(reply, 'mensaje', 6)

  const notice = put('aviso', { at: 7.4, seconds: 2.4, x: 0.5, y: 0.13, tamano: 0.8, texto: 'Ana ha abierto tu diseño' })
  gesture(notice, 'notificacion', 7.3)
  own('Pie', text('Toca y escribe', 0.5, 0.855, 0.026, theme.suave, { font: theme.letra }), 0, total)

  return { ratio: '9:16', seconds: total, items, sounds: [{ id: 'pop', at: 0.7 }, { id: 'pop', at: 3.2 }, { id: 'pop', at: 6.4 }] }
}

/** Panel web: tema claro, navegador, barra lateral, tarjetas, cursor y acercamientos. */
export function planPanelWeb(): MotionPlan {
  const theme = temaById('claro')
  const total = 10
  const { items, put, own, gesture } = scene(theme, 16 / 9)

  own('Fondo', shape({ kind: 'rect', width: 1.8, height: 1.04, corner: 0 }, 0.5, 0.5, theme.fondo), 0, total)
  // Las medidas están pensadas juntas: la ventana, y dentro la barra lateral a la izquierda
  // y el contenido (de 0,30 a 0,83 de ancho) a su derecha.
  put('navegador', { at: 0, seconds: total, x: 0.5, y: 0.53, tamano: 2, texto: 'tumarca.com/proyectos' })
  put('barra-lateral', { at: 0.4, seconds: 9.6, x: 0.222, y: 0.585, tamano: 0.94 })
  put('barra-superior', { at: 0.2, seconds: 9.8, x: 0.564, y: 0.325, tamano: 0.57, texto: 'Proyectos' })

  const cardOne = put('tarjeta', { at: 1.1, seconds: 8.8, x: 0.42, y: 0.505, tamano: 0.92, texto: 'Vista general', segundoTexto: '12 proyectos activos' })
  put('tarjeta', { at: 1.5, seconds: 8.4, x: 0.7, y: 0.505, tamano: 0.92, texto: 'Equipo', segundoTexto: '5 personas conectadas' })
  put('pestanas', { at: 1.9, seconds: 8, x: 0.42, y: 0.715, tamano: 0.9 })
  put('progreso', { at: 2.3, seconds: 7.6, x: 0.7, y: 0.73, tamano: 0.9, texto: 'Cargando datos… 68 %' })
  put('fila', { at: 2.7, seconds: 7.2, x: 0.43, y: 0.825, tamano: 0.95, texto: 'María López', segundoTexto: 'Diseño de producto' })

  gesture(cardOne, 'acercar', 3.2, { zoom: 1.16, duracion: 0.9 })
  gesture(cardOne, 'clic', 4.6)
  const menu = put('menu', { at: 5.4, seconds: 2.6, x: 0.56, y: 0.62, tamano: 1 })
  gesture(menu, 'abrir', 5.3)
  gesture(menu, 'cerrar', 7.5)
  const notice = put('aviso', { at: 7.4, seconds: 2.2, x: 0.5, y: 0.075, tamano: 0.95, texto: 'Proyecto guardado' })
  gesture(notice, 'notificacion', 7.3)

  return { ratio: '16:9', seconds: total, items, sounds: [{ id: 'hit', at: 1.1 }, { id: 'whoosh', at: 3.2 }, { id: 'hit', at: 4.6 }, { id: 'pop', at: 5.4 }, { id: 'whoosh', at: 7.5 }] }
}
