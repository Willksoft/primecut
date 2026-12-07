/**
 * Transición entre dos estados de una interfaz, como Smart Animate: se preparan dos
 * pantallas y las capas se emparejan por nombre (o por tipo y parecido) para saber
 * cuál se convierte en cuál. Aquí solo se decide el emparejamiento y el plan; las
 * claves que se ponen después son fotogramas clave normales, editables.
 */

export type CurveEstado = 'suave' | 'constante' | 'frena' | 'arranca' | 'resorte' | 'rebote' | 'elastica'

export const CURVAS_ESTADO: [CurveEstado, string][] = [
  ['suave', 'Suave'],
  ['constante', 'Constante'],
  ['frena', 'Frena al llegar'],
  ['arranca', 'Arranca despacio'],
  ['resorte', 'Resorte'],
  ['rebote', 'Rebote'],
  ['elastica', 'Elástica'],
]

/** Dónde está una capa: centro en fracciones del cuadro, tamaño, giro y opacidad. */
export interface PoseEstado {
  x: number
  y: number
  zoom: number
  rotate: number
  opacity: number
}

export interface CapaEstado {
  id: string
  nombre: string
  /** texto, forma, pieza, video, foto, fondo, camara… */
  tipo: string
  pose: PoseEstado
  /** Ancho y alto en fracciones del cuadro. */
  width: number
  height: number
  color?: string
  /** Redondez de las esquinas, de 0 a 1, si la capa la tiene. */
  radio?: number
  texto?: string
}

export interface Estado {
  nombre: string
  capas: CapaEstado[]
}

export interface OpcionesEstado {
  /** Segundos que dura la conversión. */
  duracion: number
  curva?: CurveEstado
  /** Segundos entre una capa y la siguiente. */
  escalonado?: number
}

export interface Pareja {
  desde: CapaEstado
  hasta: CapaEstado
  /** 0 = idénticas; 1 = en extremos opuestos. */
  distancia: number
  /** Cambian el color, las esquinas o el texto: se animan o se cruzan. */
  colorCambia: boolean
  radioCambia: boolean
  textoCambia: boolean
}

export interface Plan {
  parejas: Pareja[]
  /** Las que se van (no tienen pareja en B). */
  salen: CapaEstado[]
  /** Las nuevas (no tienen pareja en A). */
  entran: CapaEstado[]
  duracion: number
  escalonado: number
  curva: CurveEstado
}

const plain = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim()

const distance = (a: PoseEstado, b: PoseEstado): number => {
  const moves = Math.min(1, Math.hypot(a.x - b.x, a.y - b.y) / 0.5)
  const scales = Math.min(1, Math.abs(Math.log(Math.max(1e-4, b.zoom) / Math.max(1e-4, a.zoom))) / Math.log(4))
  const turns = Math.min(1, Math.abs(b.rotate - a.rotate) / 180)
  return Math.round(Math.max(moves, scales, turns) * 1000) / 1000
}

/** Lo bien que encajan dos capas: el nombre manda; después, el tipo y el parecido. */
export function parecido(a: CapaEstado, b: CapaEstado): number {
  const sameName = plain(a.nombre) === plain(b.nombre) && Boolean(plain(a.nombre))
  const sameType = a.tipo === b.tipo
  if (!sameName && !sameType) return 0
  let score = sameName ? 100 : 40
  if (sameType) score += 16
  if (a.texto !== undefined && b.texto !== undefined && a.texto === b.texto) score += 12
  score += (1 - distance(a.pose, b.pose)) * 22
  const size = Math.abs(Math.log(Math.max(1e-4, b.width * b.height) / Math.max(1e-4, a.width * a.height))) / Math.log(4)
  score += (1 - Math.min(1, size)) * 10
  return Math.round(score * 1000) / 1000
}

/**
 * Empareja las capas de A con las de B sin repetir ninguna. Gana la pareja que más se
 * parece; lo que no llega a un mínimo se queda fuera (sale o entra).
 */
export function emparejar(a: CapaEstado[], b: CapaEstado[]): { parejas: Pareja[]; salen: CapaEstado[]; entran: CapaEstado[] } {
  const pairs = a
    .flatMap((from) => b.map((to) => ({ from, to, score: parecido(from, to) })))
    .filter((p) => p.score > 0)
    .sort((x, y) => y.score - x.score)
  const usedA = new Set<string>()
  const usedB = new Set<string>()
  const parejas: Pareja[] = []
  for (const { from, to } of pairs) {
    if (usedA.has(from.id) || usedB.has(to.id)) continue
    usedA.add(from.id)
    usedB.add(to.id)
    parejas.push({
      desde: from,
      hasta: to,
      distancia: distance(from.pose, to.pose),
      colorCambia: Boolean(from.color && to.color && from.color !== to.color),
      radioCambia: from.radio !== undefined && to.radio !== undefined && Math.abs(from.radio - to.radio) > 0.001,
      textoCambia: from.texto !== undefined && to.texto !== undefined && from.texto !== to.texto,
    })
  }
  return { parejas, salen: a.filter((c) => !usedA.has(c.id)), entran: b.filter((c) => !usedB.has(c.id)) }
}

export function planificar(a: Estado, b: Estado, options: OpcionesEstado): Plan {
  const matched = emparejar(a.capas, b.capas)
  return {
    ...matched,
    duracion: Math.max(0.05, options.duracion),
    escalonado: Math.max(0, options.escalonado ?? 0),
    curva: options.curva ?? 'suave',
  }
}

/** Lo que dura una pareja según su retraso dentro del plan. */
export function ventana(plan: Plan, index: number): { desde: number; hasta: number } {
  const desde = Math.round(index * plan.escalonado * 1000) / 1000
  return { desde, hasta: Math.round((desde + plan.duracion) * 1000) / 1000 }
}

/** La curva de los fotogramas clave, o el comportamiento con el que se animan. */
export function easeDe(curva: CurveEstado): 'smooth' | 'linear' | 'brake' | 'speed' | 'back' | 'bounce' | 'elastic' {
  return curva === 'constante' ? 'linear' : curva === 'frena' ? 'brake' : curva === 'arranca' ? 'speed' : curva === 'resorte' ? 'elastic' : curva === 'rebote' ? 'bounce' : curva === 'elastica' ? 'elastic' : 'smooth'
}

/** La ficha de una capa para enseñarla en el diálogo. */
export const descripcionDe = (capa: CapaEstado): string =>
  `${capa.nombre || capa.tipo}${capa.texto ? `: «${capa.texto}»` : ''}`
