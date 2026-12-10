/**
 * Los modelos 3D del proyecto: se guardan empaquetados dentro del archivo .primecut (así viajan con él) y una pieza
 * propia los dibuja con «modelo(…)». Aquí van por su huella; el dibujo está en media/model3d.ts.
 */
import { graphicTitle } from './graphics.ts'
import { PIEZA_PROPIA } from './ownpiece.ts'
import type { Title } from './title.ts'

const kept = new Map<string, string>()
const watchers = new Set<(id: string) => void>()

/** Avisa cuando entra un modelo nuevo (el visor prepara sus texturas). */
export const onModel = (watcher: (id: string) => void): void => void watchers.add(watcher)

/** Huella del contenido: el mismo modelo, dos veces, se guarda una. */
function print(text: string): string {
  let [a, b] = [0xdeadbeef ^ text.length, 0x41c6ce57 ^ text.length]
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i)
    a = Math.imul(a ^ c, 2654435761)
    b = Math.imul(b ^ c, 1597334677)
  }
  return `m${(a >>> 0).toString(36)}${(b >>> 0).toString(36)}`
}

function keep(id: string, packed: string): void {
  if (kept.has(id)) return
  kept.set(id, packed)
  for (const watcher of watchers) watcher(id)
}

export const packedModel = (id: string): string | undefined => kept.get(id)

export function addModel(packed: string): string {
  const id = print(packed)
  keep(id, packed)
  return id
}

/** Los que usan esos textos y piezas, para guardarlos con el proyecto. */
export function modelsOf(titles: (Title | undefined)[]): Record<string, string> | undefined {
  const ids = new Set(titles.flatMap((t) => t?.graphic?.models ?? []))
  const found = [...ids].flatMap((id): [string, string][] => (kept.has(id) ? [[id, kept.get(id)!]] : []))
  return found.length ? Object.fromEntries(found) : undefined
}

/** Los de un proyecto que se abre. */
export function adoptModels(value: unknown): void {
  if (!value || typeof value !== 'object') return
  for (const [id, packed] of Object.entries(value as Record<string, unknown>)) if (typeof packed === 'string') keep(id, packed)
}

/** El guion con el que entra un modelo: todo lo que la persona puede tocar son sus ajustes. */
export const GUION_MODELO = `// Un modelo 3D: gira, se inclina y flota. Todo se cambia con los ajustes.
const centro = ajustePunto('Centro', 0.5, 0.5)
const alto = ajuste('Tamaño', 620, 60, 2000, 10)
const giro = ajuste('Giro', -25, -180, 180, 1)
const porSegundo = ajuste('Grados por segundo', 45, -360, 360, 5)
const claves = ajusteTexto('Giro en el tiempo (segundo:grados)', '')
const inclinacion = ajuste('Inclinación', 12, -90, 90, 1)
const ladeo = ajuste('Ladeo', 0, -180, 180, 1)
const flotar = ajuste('Flotar', 12, 0, 120, 1)
const perspectiva = ajuste('Perspectiva', 1, 0.2, 2, 0.05)
const luz = ajuste('Luz', 1, 0, 2.5, 0.05)
const lado = ajuste('De qué lado viene la luz', -35, -180, 180, 5)
const reflejos = ajuste('Reflejos', 1, 0, 2, 0.05)
const suyo = ajusteSiNo('Con sus colores', true)
const otro = ajusteColor('Color si no son los suyos', '#c9ccd3')
const acabado = ajusteOpcion('Acabado', 'el suyo', ['el suyo', 'mate', 'brillante', 'metal', 'cromo'])

modelo(0, W * centro.x, H * centro.y + Math.sin(t * 1.6) * flotar, alto, {
  giro: giro + t * porSegundo + (claves ? enTiempo(claves, t, 1, 0, 'suave') : 0),
  inclinacion: inclinacion,
  ladeo: ladeo,
  perspectiva: perspectiva,
  luz: luz,
  lado: lado,
  reflejos: reflejos,
  acabado: acabado,
  color: suyo ? '' : otro,
})
`

/** La pieza que enseña ese modelo. */
export function modelTitle(id: string): Title {
  const title = graphicTitle(PIEZA_PROPIA)
  return { ...title, text: '', graphic: { ...title.graphic!, code: GUION_MODELO, models: [id], second: undefined, images: undefined } }
}

/** El nombre del archivo, sin carpetas ni terminación, para llamar así a la capa. */
export const modelName = (file: string): string => file.replace(/^.*[\\/]/, '').replace(/\.[^.]+$/, '') || 'Modelo 3D'
