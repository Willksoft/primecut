/**
 * «Postales de Suiza» (media/swiss.ts): las tres piezas del video de referencia, medidas cuadro
 * a cuadro. Colores: título, texto pequeño y fondo.
 */
import type { KitKind } from './kit.ts'

type Row = [kind: string, name: string, text: string, seconds: number, extra?: Partial<KitKind>]

const rows: Row[] = [
  ['sz-columns', 'Columnas que entran y barras que cierran', '', 107 / 30, { photos: 'si', hint: 'La primera foto abre; las demás van en las columnas' }],
  ['sz-title', 'Título que se descifra con antetítulo', 'SUIZA', 284 / 30, { second: 'postales en movimiento\ndesde', hint: 'Las dos frases pequeñas, una por línea' }],
  ['sz-strip', 'Franja que se abre con cortes al ritmo', '', 231 / 30, { photos: 'si' }],
]

export const SWISS_KIT: KitKind[] = rows.map(([kind, name, text, seconds, extra]) => ({
  ...extra,
  kind,
  name,
  group: 'Nuevos',
  text,
  seconds,
  zoom: 0.9,
  colors: ['#f0000c', '#cccccc', '#000000'],
}))
