/**
 * Animación de interfaces: un tema de proyecto y componentes hechos con capas normales
 * (formas, textos e iconos), agrupadas y con nombre «Componente: parte». Cambiar el tema
 * recolorea solo las capas de componente; lo que la persona pintó a mano no se toca.
 */
import type { Item } from './connected.ts'
import { layer } from './layered.ts'
import type { Title } from './title.ts'

export type Papel = 'principal' | 'fondo' | 'superficie' | 'texto' | 'suave' | 'borde' | 'sobre' | 'sombra' | 'peligro' | 'marco'

export interface InterfazTema {
  id: string
  nombre: string
  claro: boolean
  principal: string
  fondo: string
  superficie: string
  texto: string
  suave: string
  borde: string
  /** Redondez de las esquinas de los componentes, de 0 a 1. */
  radio: number
  /** Una de las fuentes del catálogo. */
  letra: string
}

/** Las capas de un componente saben qué parte son y qué papel del tema pintan. */
export interface InterfazMeta {
  componente: string
  parte: string
  papel: Papel
  /** Su redondez la manda el tema (no un valor propio). */
  radio?: boolean
  /** Lo último que puso el tema: si la capa ya no lo tiene, la pintó la persona y no se pisa. */
  pintado?: string
  letra?: string
  esquina?: number
}

const COLOR = /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i

export const TEMAS: InterfazTema[] = [
  {
    id: 'claro', nombre: 'Claro', claro: true,
    principal: '#2f6bff', fondo: '#f4f5f7', superficie: '#ffffff', texto: '#16181d', suave: '#6b7280', borde: '#e3e5ea', radio: 0.18, letra: 'inter',
  },
  {
    id: 'oscuro', nombre: 'Oscuro', claro: false,
    principal: '#5b8cff', fondo: '#0d0f14', superficie: '#171a21', texto: '#f5f7fa', suave: '#9aa3b2', borde: '#2a2f3a', radio: 0.18, letra: 'inter',
  },
  {
    id: 'vidrio', nombre: 'Vidrio', claro: true,
    principal: '#0a84ff', fondo: '#e8f1fb', superficie: '#ffffffcc', texto: '#10151f', suave: '#5a6472', borde: '#ffffffb0', radio: 0.24, letra: 'inter',
  },
  {
    id: 'arena', nombre: 'Arena', claro: true,
    principal: '#c2703d', fondo: '#f6efe4', superficie: '#fffaf2', texto: '#2b241b', suave: '#7a6a56', borde: '#e7dccb', radio: 0.16, letra: 'dm',
  },
  {
    id: 'noche', nombre: 'Noche', claro: false,
    principal: '#6d7cff', fondo: '#070b1f', superficie: '#111733', texto: '#eef2ff', suave: '#9aa6cf', borde: '#26305a', radio: 0.2, letra: 'inter',
  },
  {
    id: 'menta', nombre: 'Menta', claro: true,
    principal: '#2f9e6b', fondo: '#eaf5ef', superficie: '#ffffff', texto: '#12251b', suave: '#5d7568', borde: '#d5e7dc', radio: 0.16, letra: 'dm',
  },
]

export const temaById = (id: string | undefined): InterfazTema => TEMAS.find((t) => t.id === id) ?? TEMAS[0]

/** Lo que llegue de un proyecto guardado, con sus valores comprobados. */
export function parseTema(value: unknown): InterfazTema {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return TEMAS[0]
  const given = value as Record<string, unknown>
  const text = (key: string, usual: string) => (typeof given[key] === 'string' && given[key] ? String(given[key]) : usual)
  const color = (key: string, usual: string) => {
    const found = text(key, usual)
    return COLOR.test(found) ? found : usual
  }
  const wanted = text('id', 'claro')
  const base = temaById(wanted)
  const radius = typeof given.radio === 'number' && Number.isFinite(given.radio) ? Math.max(0, Math.min(1, given.radio)) : base.radio
  return {
    id: wanted === 'marca' || TEMAS.some((t) => t.id === wanted) ? wanted : base.id,
    nombre: text('nombre', base.nombre),
    claro: typeof given.claro === 'boolean' ? given.claro : base.claro,
    principal: color('principal', base.principal),
    fondo: color('fondo', base.fondo),
    superficie: color('superficie', base.superficie),
    texto: color('texto', base.texto),
    suave: color('suave', base.suave),
    borde: color('borde', base.borde),
    radio: radius,
    letra: text('letra', base.letra),
  }
}

/** La marca y el tema son lo mismo: su paleta y su letra mandan en los componentes. */
export function temaDesdeMarca(marca: { nombre?: string; colores?: string[]; colorTexto?: string; fuente?: string; tono?: string }): InterfazTema {
  const colors = (marca.colores ?? []).filter((c) => COLOR.test(c))
  const dark = Boolean(marca.tono && /oscuro|dark|noche|negro/i.test(marca.tono))
  const base = temaById(dark ? 'oscuro' : 'claro')
  return {
    ...base,
    id: 'marca',
    nombre: marca.nombre || 'Marca',
    principal: colors[0] ?? base.principal,
    fondo: colors[3] ?? base.fondo,
    superficie: colors[2] ?? base.superficie,
    texto: marca.colorTexto ?? base.texto,
    borde: colors[1] ?? base.borde,
    letra: marca.fuente ?? base.letra,
  }
}

/** Blanco o casi negro, lo que se lea encima de ese color. */
const legibleSobre = (color: string): string => {
  const full = color.length === 4 ? `#${[...color.slice(1)].map((c) => c + c).join('')}` : color
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(full.slice(i, i + 2), 16) / 255)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.62 ? '#16181d' : '#ffffff'
}

export const colorDe = (tema: InterfazTema, papel: Papel): string => {
  switch (papel) {
    case 'sobre':
      return legibleSobre(tema.principal)
    case 'sombra':
      return tema.claro ? '#16181d55' : '#000000a0'
    case 'peligro':
      return '#e5484d'
    case 'marco':
      return tema.claro ? '#16181d' : '#2a2f3a'
    default:
      return tema[papel]
  }
}

const igual = (a: string | undefined, b: string) => a?.toLowerCase() === b.toLowerCase()

/** Una capa de componente con el tema puesto; lo que ya no tenga lo que puso el tema se respeta. */
function vestir(item: Item, tema: InterfazTema): Item {
  const title = item.title
  const meta = title?.interfaz
  if (!title || !meta) return item
  const color = colorDe(tema, meta.papel as Papel)
  const next: Title = { ...title }
  const marca = { ...meta }
  const actual = title.graphic ? title.graphic.colors?.[0] : title.color
  if (meta.pintado === undefined || igual(actual, meta.pintado)) {
    if (title.graphic) next.graphic = { ...title.graphic, colors: [color, tema.superficie, tema.texto] }
    next.color = color
    marca.pintado = color
  }
  if (title.shape && meta.radio && (meta.esquina === undefined || title.shape.corner === meta.esquina)) {
    next.shape = { ...title.shape, corner: tema.radio }
    marca.esquina = tema.radio
  }
  if (!title.shape && !title.graphic && (meta.letra === undefined || title.font === meta.letra)) {
    next.font = tema.letra
    marca.letra = tema.letra
  }
  next.interfaz = marca
  return { ...item, title: next }
}

/** Recolorea las capas de componente con el tema. Las demás no se tocan. */
export function aplicarTema(items: Item[], tema: InterfazTema): Item[] {
  if (!items.some((item) => item.title?.interfaz)) return items
  return items.map((item) => vestir(item, tema))
}

// ---------- Componentes ----------

export interface Componente {
  id: string
  nombre: string
  nota: string
}

export const COMPONENTES: Componente[] = [
  { id: 'boton', nombre: 'Botón', nota: 'Una acción principal, con su etiqueta.' },
  { id: 'tarjeta', nombre: 'Tarjeta', nota: 'Título, texto y una etiqueta de color.' },
  { id: 'campo', nombre: 'Campo de texto', nota: 'Dónde se escribe, con su marca de texto.' },
  { id: 'buscador', nombre: 'Barra de búsqueda', nota: 'Lupa, texto de ejemplo y filtro.' },
  { id: 'burbuja-mia', nombre: 'Burbuja mía', nota: 'Mensaje que envía la persona.' },
  { id: 'burbuja-ajena', nombre: 'Burbuja ajena', nota: 'Mensaje que llega, con avatar.' },
  { id: 'barra-superior', nombre: 'Barra superior', nota: 'Título, acciones y separador.' },
  { id: 'barra-lateral', nombre: 'Barra lateral', nota: 'Menú de una aplicación.' },
  { id: 'menu', nombre: 'Menú desplegable', nota: 'Lista de opciones sobre un panel.' },
  { id: 'interruptor', nombre: 'Interruptor', nota: 'Encendido y apagado.' },
  { id: 'aviso', nombre: 'Aviso emergente', nota: 'Mensaje breve que entra y se va.' },
  { id: 'modal', nombre: 'Ventana modal', nota: 'Pregunta con dos botones.' },
  { id: 'fila', nombre: 'Fila de lista', nota: 'Avatar, nombre, detalle y flecha.' },
  { id: 'pestanas', nombre: 'Pestañas', nota: 'Tres apartados con el activo marcado.' },
  { id: 'progreso', nombre: 'Barra de progreso', nota: 'Avance de una tarea.' },
  { id: 'navegador', nombre: 'Ventana de navegador', nota: 'Barra con dirección y contenido.' },
  { id: 'telefono', nombre: 'Marco de teléfono', nota: 'Pantalla vertical con su isla.' },
]

export const componenteById = (id: string): Componente | undefined => COMPONENTES.find((c) => c.id === id)

interface Part {
  parte: string
  title: Title
  papel: Papel
  radio?: boolean
  rx: number
  ry: number
}

const round = (v: number) => Math.round(v * 10000) / 10000

const words = (text: string, size: number, color: string, align: Title['align'] = 'center'): Title => ({
  text, size, color, box: false, bold: false, align, x: 0.5, y: 0.5, flat: true, font: 'inter',
})

const box = (width: number, height: number, color: string, corner = 0.12, border = false): Title => {
  const shape = border ? { kind: 'rect', width, height, corner, fill: false, stroke: 0.0024 } : { kind: 'rect', width, height, corner }
  return { text: '', size: 0.05, color, box: false, bold: false, align: 'center', x: 0.5, y: 0.5, flat: true, shape }
}

const circle = (diameter: number, color: string): Title => ({
  text: '', size: 0.05, color, box: false, bold: false, align: 'center', x: 0.5, y: 0.5, flat: true,
  shape: { kind: 'circle', width: diameter, height: diameter },
})

const icon = (name: string, size: number, color: string): Title => ({
  text: '', size, color, box: false, bold: false, align: 'center', x: 0.5, y: 0.5, flat: true,
  graphic: { kind: 'icon', icon: name, colors: [color, '#ffffff', '#111312'], style: 'plano', move: 'quieto', size: size / 0.26 },
})

/** Parte un texto en líneas para que quepa en ese ancho (la misma medida aproximada con la que se coloca). */
export function enLineas(value: string, size: number, width: number): string {
  const most = Math.max(4, Math.floor(width / (size * 0.52)))
  const lines: string[] = []
  for (const word of value.split(/[ \t]+/)) {
    const last = lines.at(-1)
    if (last !== undefined && `${last} ${word}`.length <= most) lines[lines.length - 1] = `${last} ${word}`
    else lines.push(word)
  }
  return lines.join('\n')
}

/** Las piezas de cada componente, en unidades de alto del cuadro y relativas a su centro. */
function partsOf(id: string, text: string, second: string): Part[] {
  const t = text.trim()
  const s = second.trim()
  // El texto se centra en su bloque: para que empiece a la izquierda dentro de una forma,
  // su centro va media anchura menos medio texto a la derecha del borde.
  const textWidth = (value: string, size: number) => Math.max(...value.split('\n').map((line) => line.length)) * size * 0.52
  const leftRx = (value: string, size: number, width: number, margin = 0.02, extra = 0) => round(-width / 2 + margin + extra + textWidth(value, size) / 2)
  switch (id) {
    case 'boton':
      return [
        { parte: 'fondo', title: box(0.34, 0.105, '#2f6bff', 0.5), papel: 'principal', radio: true, rx: 0, ry: 0 },
        { parte: 'texto', title: words(t || 'Continuar', 0.038, '#ffffff'), papel: 'sobre', rx: 0, ry: 0 },
      ]
    case 'tarjeta': {
      const heading = enLineas(t || 'Nuevo panel', 0.038, 0.36)
      const detail = enLineas(s || 'Todo lo importante, en un solo sitio.', 0.025, 0.36)
      return [
        { parte: 'fondo', title: box(0.42, 0.3, '#ffffff', 0.16), papel: 'superficie', radio: true, rx: 0, ry: 0 },
        { parte: 'borde', title: box(0.42, 0.3, '#e3e5ea', 0.16, true), papel: 'borde', radio: true, rx: 0, ry: 0 },
        { parte: 'etiqueta', title: box(0.08, 0.035, '#2f6bff', 0.5), papel: 'principal', radio: true, rx: -0.14, ry: -0.105 },
        { parte: 'título', title: words(heading, 0.038, '#16181d', 'left'), papel: 'texto', rx: leftRx(heading, 0.038, 0.42, 0.03), ry: -0.035 },
        { parte: 'detalle', title: words(detail, 0.025, '#6b7280', 'left'), papel: 'suave', rx: leftRx(detail, 0.025, 0.42, 0.03), ry: 0.045 },
      ]
    }
    case 'campo':
      return [
        { parte: 'fondo', title: box(0.42, 0.09, '#ffffff', 0.16), papel: 'superficie', radio: true, rx: 0, ry: 0 },
        { parte: 'borde', title: box(0.42, 0.09, '#e3e5ea', 0.16, true), papel: 'borde', radio: true, rx: 0, ry: 0 },
        { parte: 'texto', title: words(t || 'Escribe tu correo', 0.031, '#6b7280', 'left'), papel: 'suave', rx: leftRx(t || 'Escribe tu correo', 0.031, 0.42), ry: 0 },
      ]
    case 'buscador':
      return [
        { parte: 'fondo', title: box(0.48, 0.085, '#ffffff', 0.5), papel: 'superficie', radio: true, rx: 0, ry: 0 },
        { parte: 'borde', title: box(0.48, 0.085, '#e3e5ea', 0.5, true), papel: 'borde', radio: true, rx: 0, ry: 0 },
        { parte: 'lupa', title: icon('search', 0.03, '#6b7280'), papel: 'suave', rx: -0.19, ry: 0 },
        { parte: 'texto', title: words(t || 'Buscar en el proyecto', 0.03, '#6b7280', 'left'), papel: 'suave', rx: leftRx(t || 'Buscar en el proyecto', 0.03, 0.48, 0.02, 0.07), ry: 0 },
      ]
    case 'burbuja-mia':
      return [
        { parte: 'fondo', title: box(0.28, 0.1, '#2f6bff', 0.28), papel: 'principal', radio: true, rx: 0, ry: 0 },
        { parte: 'texto', title: words(enLineas(t || 'Ya lo tengo listo.', 0.023, 0.25), 0.023, '#ffffff', 'left'), papel: 'sobre', rx: leftRx(enLineas(t || 'Ya lo tengo listo.', 0.023, 0.25), 0.023, 0.28, 0.018), ry: 0 },
      ]
    case 'burbuja-ajena':
      return [
        { parte: 'avatar', title: circle(0.05, '#e3e5ea'), papel: 'borde', rx: -0.16, ry: 0 },
        { parte: 'fondo', title: box(0.28, 0.1, '#f4f5f7', 0.28, true), papel: 'borde', radio: true, rx: 0, ry: 0 },
        { parte: 'texto', title: words(enLineas(t || 'Te paso el enlace ahora.', 0.023, 0.25), 0.023, '#16181d', 'left'), papel: 'texto', rx: leftRx(enLineas(t || 'Te paso el enlace ahora.', 0.023, 0.25), 0.023, 0.28, 0.018), ry: 0 },
      ]
    case 'barra-superior':
      return [
        { parte: 'fondo', title: box(1.6, 0.095, '#ffffff'), papel: 'superficie', rx: 0, ry: 0 },
        { parte: 'borde', title: box(1.6, 0.002, '#e3e5ea'), papel: 'borde', rx: 0, ry: 0.048 },
        { parte: 'título', title: words(t || 'Mi aplicación', 0.034, '#16181d', 'left'), papel: 'texto', rx: leftRx(t || 'Mi aplicación', 0.034, 1.6, 0.04), ry: 0 },
        { parte: 'acción', title: icon('bell', 0.028, '#6b7280'), papel: 'suave', rx: 0.69, ry: 0 },
        { parte: 'avatar', title: circle(0.05, '#2f6bff'), papel: 'principal', rx: 0.75, ry: 0 },
      ]
    case 'barra-lateral':
      return [
        { parte: 'fondo', title: box(0.22, 0.62, '#ffffff'), papel: 'superficie', radio: true, rx: 0, ry: 0 },
        { parte: 'borde', title: box(0.22, 0.62, '#e3e5ea', 0.12, true), papel: 'borde', radio: true, rx: 0, ry: 0 },
        { parte: 'marca', title: circle(0.05, '#2f6bff'), papel: 'principal', rx: -0.06, ry: -0.24 },
        { parte: 'elemento activo', title: box(0.17, 0.045, '#2f6bff', 0.5), papel: 'principal', radio: true, rx: 0, ry: -0.12 },
        ...['Inicio', 'Proyectos', 'Equipo', 'Ajustes'].map((label, i): Part => ({ parte: `elemento ${i + 1}`, title: words(label, 0.026, i === 0 ? '#ffffff' : '#6b7280', 'left'), papel: i === 0 ? 'sobre' : 'suave', rx: leftRx(label, 0.026, 0.17), ry: -0.12 + i * 0.075 })),
      ]
    case 'menu':
      return [
        { parte: 'fondo', title: box(0.27, 0.23, '#ffffff', 0.14), papel: 'superficie', radio: true, rx: 0, ry: 0 },
        { parte: 'borde', title: box(0.27, 0.23, '#e3e5ea', 0.14, true), papel: 'borde', radio: true, rx: 0, ry: 0 },
        ...['Renombrar', 'Duplicar', 'Eliminar'].map((label, i): Part => ({ parte: `opción ${i + 1}`, title: words(label, 0.028, i === 2 ? '#e5484d' : '#16181d', 'left'), papel: i === 2 ? 'peligro' : 'texto', rx: leftRx(label, 0.028, 0.27), ry: -0.075 + i * 0.055 })),
        { parte: 'separador', title: box(0.23, 0.0015, '#e3e5ea'), papel: 'borde', rx: 0, ry: 0.005 },
      ]
    case 'interruptor':
      return [
        { parte: 'fondo', title: box(0.11, 0.052, '#2f6bff', 0.5), papel: 'principal', radio: true, rx: 0, ry: 0 },
        { parte: 'perilla', title: circle(0.044, '#ffffff'), papel: 'sobre', rx: 0.026, ry: 0 },
        { parte: 'texto', title: words(t || 'Activado', 0.026, '#6b7280', 'left'), papel: 'suave', rx: 0.08, ry: 0 },
      ]
    case 'aviso': {
      const message = t || 'Cambios guardados'
      // El aviso crece con su mensaje.
      const width = round(Math.max(0.38, textWidth(message, 0.028) + 0.11))
      return [
        { parte: 'fondo', title: box(width, 0.075, '#ffffff', 0.18), papel: 'superficie', radio: true, rx: 0, ry: 0 },
        { parte: 'borde', title: box(width, 0.075, '#e3e5ea', 0.18, true), papel: 'borde', radio: true, rx: 0, ry: 0 },
        { parte: 'icono', title: icon('circle-check', 0.027, '#2f9e6b'), papel: 'principal', rx: round(-width / 2 + 0.03), ry: 0 },
        { parte: 'texto', title: words(message, 0.028, '#16181d', 'left'), papel: 'texto', rx: leftRx(message, 0.028, width, 0.02, 0.045), ry: 0 },
      ]
    }
    case 'modal':
      return [
        { parte: 'velo', title: box(1.7, 1.05, '#16181d55'), papel: 'sombra', rx: 0, ry: 0 },
        { parte: 'fondo', title: box(0.5, 0.33, '#ffffff', 0.16), papel: 'superficie', radio: true, rx: 0, ry: 0 },
        { parte: 'borde', title: box(0.5, 0.33, '#e3e5ea', 0.16, true), papel: 'borde', radio: true, rx: 0, ry: 0 },
        { parte: 'título', title: words(t || '¿Guardar los cambios?', 0.04, '#16181d'), papel: 'texto', rx: 0, ry: -0.09 },
        { parte: 'detalle', title: words(s || 'Puedes deshacerlo cuando quieras.', 0.027, '#6b7280'), papel: 'suave', rx: 0, ry: -0.03 },
        { parte: 'botón principal', title: box(0.12, 0.045, '#2f6bff', 0.5), papel: 'principal', radio: true, rx: 0.07, ry: 0.09 },
        { parte: 'texto principal', title: words('Guardar', 0.022, '#ffffff'), papel: 'sobre', rx: 0.07, ry: 0.09 },
        { parte: 'botón secundario', title: box(0.12, 0.045, '#ffffff', 0.5, true), papel: 'borde', radio: true, rx: -0.07, ry: 0.09 },
        { parte: 'texto secundario', title: words('Cancelar', 0.022, '#16181d'), papel: 'texto', rx: -0.07, ry: 0.09 },
      ]
    case 'fila':
      return [
        { parte: 'fondo', title: box(0.46, 0.075, '#ffffff', 0.12), papel: 'superficie', radio: true, rx: 0, ry: 0 },
        { parte: 'avatar', title: circle(0.05, '#2f6bff'), papel: 'principal', rx: -0.18, ry: 0 },
        { parte: 'nombre', title: words(t || 'María López', 0.03, '#16181d', 'left'), papel: 'texto', rx: leftRx(t || 'María López', 0.03, 0.46, 0.02, 0.075), ry: -0.012 },
        { parte: 'detalle', title: words(s || 'Diseño de producto', 0.022, '#6b7280', 'left'), papel: 'suave', rx: leftRx(s || 'Diseño de producto', 0.022, 0.46, 0.02, 0.075), ry: 0.02 },
        { parte: 'flecha', title: icon('chevron-right', 0.022, '#6b7280'), papel: 'suave', rx: 0.19, ry: 0 },
      ]
    case 'pestanas':
      return [
        { parte: 'fondo', title: box(0.44, 0.065, '#ffffff', 0.12), papel: 'superficie', radio: true, rx: 0, ry: 0 },
        ...['Inicio', 'Buscar', 'Perfil'].map((label, i): Part => ({ parte: `pestaña ${i + 1}`, title: words(label, 0.026, i === 0 ? '#16181d' : '#6b7280'), papel: i === 0 ? 'texto' : 'suave', rx: -0.14 + i * 0.14, ry: -0.008 })),
        { parte: 'marca', title: box(0.1, 0.004, '#2f6bff', 0.5), papel: 'principal', rx: -0.14, ry: 0.026 },
      ]
    case 'progreso':
      return [
        { parte: 'fondo', title: box(0.42, 0.016, '#e3e5ea', 0.5), papel: 'borde', radio: true, rx: 0, ry: 0 },
        { parte: 'relleno', title: box(0.26, 0.016, '#2f6bff', 0.5), papel: 'principal', radio: true, rx: -0.08, ry: 0 },
        { parte: 'texto', title: words(t || 'Cargando… 62 %', 0.025, '#6b7280', 'left'), papel: 'suave', rx: leftRx(t || 'Cargando… 62 %', 0.025, 0.42), ry: -0.035 },
      ]
    case 'navegador':
      return [
        { parte: 'fondo', title: box(0.62, 0.38, '#ffffff', 0.1), papel: 'superficie', radio: true, rx: 0, ry: 0 },
        { parte: 'borde', title: box(0.62, 0.38, '#e3e5ea', 0.1, true), papel: 'borde', radio: true, rx: 0, ry: 0 },
        { parte: 'barra', title: box(0.62, 0.05, '#f4f5f7', 0.1), papel: 'fondo', rx: 0, ry: -0.155 },
        ...[0, 1, 2].map((i): Part => ({ parte: `punto ${i + 1}`, title: circle(0.012, '#d1d5db'), papel: 'borde', rx: -0.28 + i * 0.02, ry: -0.155 })),
        { parte: 'dirección', title: box(0.34, 0.03, '#e3e5ea', 0.5), papel: 'borde', radio: true, rx: 0.02, ry: -0.155 },
        { parte: 'texto', title: words(t || 'tumarca.com', 0.023, '#6b7280', 'left'), papel: 'suave', rx: leftRx(t || 'tumarca.com', 0.023, 0.34, 0.015), ry: -0.155 },
      ]
    case 'telefono':
      return [
        { parte: 'marco', title: box(0.25, 0.52, '#16181d', 0.16), papel: 'marco', radio: true, rx: 0, ry: 0 },
        { parte: 'pantalla', title: box(0.232, 0.5, '#ffffff', 0.14), papel: 'superficie', radio: true, rx: 0, ry: 0 },
        { parte: 'isla', title: box(0.06, 0.012, '#16181d', 0.5), papel: 'marco', radio: true, rx: 0, ry: -0.235 },
        { parte: 'inicio', title: box(0.08, 0.005, '#d1d5db', 0.5), papel: 'borde', rx: 0, ry: 0.235 },
      ]
    default:
      return []
  }
}

export interface PonerComponente {
  at?: number
  seconds?: number
  x?: number
  y?: number
  tamano?: number
  /** Ancho entre alto del cuadro (16/9 si no se dice). */
  aspecto?: number
  texto?: string
  segundoTexto?: string
}

/** Las capas de un componente, listas para entrar en el timeline. Sin pista: la pone quien lo coloca. */
export function construirComponente(id: string, tema: InterfazTema, how: PonerComponente = {}): Item[] {
  const parts = partsOf(id, how.texto ?? '', how.segundoTexto ?? '')
  if (!parts.length) return []
  const at = Math.max(0, round(how.at ?? 0))
  const seconds = Math.max(0.2, how.seconds ?? 4)
  const scale = Math.max(0.1, how.tamano ?? 1)
  const aspect = how.aspecto && how.aspecto > 0 ? how.aspecto : 16 / 9
  const cx = how.x ?? 0.5
  const cy = how.y ?? 0.5
  // En cuadros verticales el texto y los iconos miden sobre el lado corto y las formas sobre el alto:
  // se compensa para que cada componente conserve sus proporciones.
  const vertical = Math.min(1, aspect * 1.2)
  const name = componenteById(id)?.nombre ?? id
  return parts.map((part, i) => {
    const title = structuredClone(part.title)
    title.x = round(cx + (part.rx * scale) / aspect)
    title.y = round(cy + part.ry * scale)
    if (title.shape) {
      title.shape.width = round(title.shape.width * scale)
      title.shape.height = round(title.shape.height * scale)
    }
    // Lo que es una píldora sigue siéndolo con cualquier redondez del tema.
    const redondea = Boolean(part.radio) && title.shape?.kind === 'rect' && (title.shape.corner ?? 0) < 0.5
    if (title.graphic) title.graphic.size = ((title.graphic.size ?? 1) * scale) / vertical
    if (!title.shape && !title.graphic) title.size = round((title.size * scale) / vertical)
    title.font = tema.letra
    title.interfaz = { componente: id, parte: part.parte, papel: part.papel, ...(redondea ? { radio: true } : {}) }
    return vestir({ ...layer(`${name}: ${part.parte}`, title, at, at + seconds, 1 + i), group: undefined }, tema)
  })
}

/** Marca todas las capas como un mismo grupo (para moverlas y animarlas juntas). */
export function agrupar(items: Item[], id: number): Item[] {
  return items.map((item) => ({ ...item, group: id }))
}
