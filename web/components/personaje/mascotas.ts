// Copia de ui/src hecha por web/scripts/personaje.mjs: se cambia allí, no aquí.
/**
 * Las mascotas: con qué se puede vestir al personaje del agente (components/Personaje.tsx). Una mascota es una forma, un
 * color y, si se quiere, algo en la cabeza, en la cara y en la espalda; se mezclan libremente. Los complementos están en
 * mascotas-cosas.ts.
 *
 * Una forma es solo una silueta: el color difuminado la llena y no lleva nada pintado encima. Lo que se mueve (orejas,
 * alas, cola, llamas…) va en `partes`, que flotan junto al cuerpo sin tocarlo. Todo se dibuja en el mismo lienzo: la cara es el círculo de
 * centro 50,50 y radio 50, y se recorta en -15…115 a lo ancho y -30…100 a lo alto. Los ojos ocupan de 31 a 69 y de 35 a
 * 62. Nunca llevan boca.
 */
import { CABEZA, CARA, ESPALDA } from './mascotas-cosas'

export interface Mascota {
  forma: string
  color: string
  cabeza?: string
  cara?: string
  espalda?: string
}

export type Movimiento = 'oreja' | 'aletea' | 'ondea' | 'cola' | 'llama' | 'gira' | 'bota'

export interface Parte {
  /** Su silueta, en negro. */
  silueta: string
  /** El punto por el que está sujeta. */
  eje: readonly [number, number]
  mueve: Movimiento
  /** Cuánto se aparta hacia fuera del cuerpo; 4 si no dice nada. */
  lejos?: number
}

export interface Forma {
  nombre: string
  /** La silueta del cuerpo, en negro: recorta el color. Sin ella, el círculo de siempre. */
  silueta?: string
  partes?: readonly Parte[]
  /** Cómo se mueve el cuerpo entero. */
  mueve?: 'llama' | 'gelatina' | 'late' | 'ondea' | 'flota'
}

export interface Color {
  nombre: string
  /** Los dos tonos de la piel. */
  piel: readonly [string, string]
  /** Las cuatro luces que flotan por dentro. */
  luces: readonly [string, string, string, string]
  tinta?: string
}

export interface Lista extends Mascota {
  nombre: string
}

const vueltas = (n: number, dibuja: (angulo: number, i: number) => string) => Array.from({ length: n }, (_, i) => dibuja((i * 2 * Math.PI) / n - Math.PI / 2, i)).join('')
const punto = (x: number, y: number, r: number, a: number) => `${(x + r * Math.cos(a)).toFixed(1)} ${(y + r * Math.sin(a)).toFixed(1)}`
const circulo = (centro: string, r: number) => `<circle cx="${centro.split(' ')[0]}" cy="${centro.split(' ')[1]}" r="${r}"/>`
const R = (n: number) => `stroke="#000" stroke-width="${n}" stroke-linejoin="round" stroke-linecap="round"`
/** La misma parte a los dos lados. */
const par = (silueta: string, x: number, y: number, mueve: Movimiento, lejos?: number): Parte[] => [
  { silueta, eje: [x, y], mueve, lejos },
  { silueta: `<g transform="matrix(-1 0 0 1 100 0)">${silueta}</g>`, eje: [100 - x, y], mueve, lejos },
]
const CARA_REDONDA = '<circle cx="50" cy="52" r="48"/>'

export const FORMAS: Record<string, Forma> = {
  orbe: { nombre: 'Orbe' },
  gato: { nombre: 'Gato', silueta: CARA_REDONDA, partes: par(`<path d="M8 40 4-10Q5-18 12-14L46 10Z" ${R(6)}/>`, 24, 22, 'oreja') },
  conejo: { nombre: 'Conejo', silueta: '<circle cx="50" cy="54" r="46"/>', partes: par('<ellipse cx="31" cy="1" rx="12" ry="29" transform="rotate(-9 31 1)"/>', 34, 24, 'oreja') },
  oso: { nombre: 'Oso', silueta: CARA_REDONDA, partes: par('<circle cx="14" cy="12" r="17"/>', 24, 24, 'oreja') },
  koala: { nombre: 'Koala', silueta: '<circle cx="50" cy="53" r="46"/>', partes: par('<circle cx="5" cy="27" r="19.5"/>', 18, 34, 'oreja', 7) },
  perrito: { nombre: 'Perrito', silueta: CARA_REDONDA, partes: par('<path d="M30 6C6-4-12 14-13 40-14 60-6 74 4 72 16 70 14 48 20 34Z"/>', 22, 14, 'oreja') },
  zorrito: {
    nombre: 'Zorrito',
    silueta: '<path d="M50 100C36 98 24 90 14 80 0 70-8 58-4 42 4 14 26 4 50 4S96 14 104 42C108 58 100 70 86 80 76 90 64 98 50 100Z"/>',
    partes: par(`<path d="M0 44 2-16Q4-24 11-18L42 10Z" ${R(5)}/>`, 22, 24, 'oreja'),
  },
  cerdito: { nombre: 'Cerdito', silueta: CARA_REDONDA, partes: par(`<path d="M12 38C-4 22-8 2 0-6 16-10 34 0 40 12Z" ${R(5)}/>`, 26, 20, 'oreja') },
  elefante: { nombre: 'Elefante', silueta: '<circle cx="50" cy="53" r="42"/>', partes: par('<path d="M26 16C4 0-14 14-14 42-14 72 2 88 22 78Z"/>', 20, 46, 'aletea', 7) },
  oveja: {
    nombre: 'Oveja',
    silueta: `<circle cx="50" cy="52" r="38"/>${vueltas(10, (a) => circulo(punto(50, 50, 36, a), 13.5))}`,
    partes: par('<ellipse cx="-1" cy="46" rx="13" ry="8.5" transform="rotate(24 -1 46)"/>', 10, 42, 'oreja', 12),
  },
  vaquita: {
    nombre: 'Vaquita',
    silueta: CARA_REDONDA,
    partes: [...par('<path d="M22 24C0 36-14 28-14 18 0 10 14 12 24 18Z"/>', 18, 24, 'oreja'), ...par(`<path d="M28 10C20 0 20-12 24-20" fill="none" ${R(10)}/>`, 28, 10, 'bota')],
  },
  leon: { nombre: 'León', silueta: '<circle cx="50" cy="52" r="38"/>', partes: [{ silueta: `<circle cx="50" cy="48" r="40"/>${vueltas(12, (a) => circulo(punto(50, 48, 40, a), 12))}`, eje: [50, 48], mueve: 'gira' }] },
  unicornio: {
    nombre: 'Unicornio',
    silueta: CARA_REDONDA,
    partes: [{ silueta: `<path d="M41 10 50-26 59 10Z" ${R(4)}/>`, eje: [50, 8], mueve: 'bota' }, ...par(`<path d="M8 32 8 0Q10-8 18-3L36 10Z" ${R(4)}/>`, 22, 20, 'oreja'), { silueta: '<path d="M84 74C108 78 116 60 108 42 100 46 92 54 84 58Z"/>', eje: [86, 68], mueve: 'cola', lejos: 9 }],
  },
  ajolote: {
    nombre: 'Ajolote',
    silueta: '<ellipse cx="50" cy="57" rx="50" ry="42"/>',
    partes: [
      ...par(`<path d="M20 34 6 2" ${R(12)}/>`, 20, 34, 'ondea', 8),
      ...par(`<path d="M12 48-7 26" ${R(12)}/>`, 12, 48, 'ondea', 8),
      ...par(`<path d="M8 64-8 56" ${R(12)}/>`, 8, 64, 'ondea', 8),
    ],
  },
  erizo: { nombre: 'Erizo', silueta: '<circle cx="50" cy="55" r="38"/>', partes: [{ silueta: `<path ${R(5)} d="M${vueltas(36, (a, i) => `${i ? 'L' : ''}${punto(50, 46, i % 2 ? 42 : 56, a)}`)}Z"/>`, eje: [50, 46], mueve: 'gira' }] },
  buho: {
    nombre: 'Búho',
    silueta: '<path d="M50 100C18 100 0 80 2 50 3 32 0 8 6-10Q9-16 16-9 32 2 50 2T84-9Q91-16 94-10C100 8 97 32 98 50 100 80 82 100 50 100Z"/>',
    partes: par('<path d="M12 44C-6 48-16 66-14 86-2 88 10 80 16 68Z"/>', 12, 50, 'aletea', 11),
  },
  pollito: {
    nombre: 'Pollito',
    silueta: '<circle cx="50" cy="53" r="47"/>',
    partes: [{ silueta: `<path d="M50 12C48-2 52-14 60-20M46 12C42 2 36-6 28-8" fill="none" ${R(9)}/>`, eje: [48, 10], mueve: 'bota' }, ...par('<path d="M12 46C-8 46-16 58-14 74 0 78 10 74 16 66Z"/>', 12, 54, 'aletea', 10)],
  },
  pinguino: {
    nombre: 'Pingüino',
    silueta: '<path d="M50-8C80-8 92 16 92 46 92 78 78 100 50 100S8 78 8 46C8 16 20-8 50-8Z"/>',
    partes: par('<path d="M14 36C-4 46-14 64-13 82-4 84 8 76 18 62Z"/>', 14, 42, 'aletea'),
  },
  murcielago: {
    nombre: 'Murciélago',
    silueta: '<circle cx="50" cy="53" r="38"/>',
    partes: [...par(`<path d="M18 40 14-2Q16-8 22-4L44 18Z" ${R(4)}/>`, 28, 24, 'oreja'), ...par(`<path d="M22 36C8 20-6 14-13 16-11 28-11 40-13 52-4 48 2 52 6 60 12 56 18 60 22 68Z" ${R(4)}/>`, 20, 50, 'aletea')],
  },
  mariposa: {
    nombre: 'Mariposa',
    silueta: '<circle cx="50" cy="52" r="34"/>',
    partes: [...par('<path d="M30 48C24 8-4-8-13 6-18 26-4 48 30 56Z"/>', 28, 50, 'aletea'), ...par('<path d="M30 52C4 52-14 66-10 84-2 100 24 92 34 70Z"/>', 28, 58, 'aletea'), ...par(`<path d="M42 22C40 6 36-6 28-14" fill="none" ${R(6)}/><circle cx="27" cy="-16" r="6"/>`, 42, 22, 'bota')],
  },
  abeja: {
    nombre: 'Abejita',
    silueta: '<ellipse cx="50" cy="56" rx="46" ry="42"/>',
    partes: [...par('<ellipse cx="6" cy="14" rx="21" ry="14" transform="rotate(38 6 14)"/>', 22, 28, 'aletea'), ...par(`<path d="M40 18C39 2 36-8 30-14" fill="none" ${R(6)}/><circle cx="29" cy="-16" r="6.5"/>`, 40, 18, 'bota')],
  },
  rana: { nombre: 'Rana', silueta: '<ellipse cx="50" cy="56" rx="52" ry="43"/>', partes: par('<circle cx="25" cy="13" r="18"/>', 28, 26, 'bota') },
  dino: {
    nombre: 'Dino',
    silueta: '<circle cx="50" cy="53" r="46"/>',
    partes: [{ silueta: `<path d="M20 20 24-10 41 5 50-21 61 5 77-10 80 20Z" ${R(7)}/>`, eje: [50, 14], mueve: 'bota' }, { silueta: `<path d="M80 92C98 94 110 84 111 66" fill="none" ${R(14)}/>`, eje: [82, 90], mueve: 'cola', lejos: 9 }],
  },
  dragon: {
    nombre: 'Dragón',
    silueta: '<circle cx="50" cy="53" r="40"/>',
    partes: [...par(`<path d="M32 20C22 10 18-4 22-18" fill="none" ${R(11)}/>`, 32, 20, 'bota'), ...par(`<path d="M20 44C10 24-4 16-12 20-10 32-12 42-10 54 0 52 8 58 16 70Z" ${R(4)}/>`, 18, 54, 'aletea')],
  },
  pulpo: {
    nombre: 'Pulpo',
    silueta: '<path d="M4 44A46 46 0 0 1 96 44V56Q96 71 80 71H20Q4 71 4 56Z"/>',
    partes: [...par(`<path d="M10 72C6 82 0 84-6 88" fill="none" ${R(17)}/>`, 14, 68, 'ondea', 5), ...par(`<path d="M36 72V94" ${R(19)}/>`, 36, 72, 'ondea', 2)],
  },
  medusa: {
    nombre: 'Medusa',
    silueta: '<path d="M2 48A48 58 0 0 1 98 48V60Q98 72 86 70 78 66 74 72 66 78 60 71 50 64 40 71 34 78 26 72 22 66 14 70 2 72 2 60Z"/>',
    partes: [...par(`<path d="M18 64q-8 9 0 17t-2 13" fill="none" ${R(9)}/>`, 18, 64, 'ondea'), ...par(`<path d="M40 66q-7 9 0 17t0 12" fill="none" ${R(9)}/>`, 40, 66, 'ondea')],
    mueve: 'flota',
  },
  pez: {
    nombre: 'Pececito',
    silueta: '<ellipse cx="44" cy="53" rx="48" ry="42"/>',
    partes: [{ silueta: `<path d="M82 53C94 34 104 26 110 28 112 40 106 47 102 53 106 59 112 66 110 78 104 80 94 72 82 53Z" ${R(4)}/>`, eje: [86, 53], mueve: 'cola' }, { silueta: '<path d="M22 22C28-6 54-14 72-4 70 8 68 16 66 24Z"/>', eje: [46, 18], mueve: 'ondea' }],
  },
  ballena: {
    nombre: 'Ballena',
    silueta: '<path d="M-10 58C-10 24 14 8 44 8 80 8 98 34 98 62 98 88 78 98 44 98 10 98-10 86-10 58Z"/>',
    partes: [{ silueta: `<path d="M96 84C116 80 122 62 118 44" fill="none" ${R(15)}/><path d="M118 48C104 46 98 34 100 24 110 24 116 30 119 38 122 30 130 24 138 26 138 38 132 48 118 48Z" ${R(3)}/>`, eje: [98, 82], mueve: 'cola', lejos: 0 }, { silueta: `<path d="M40 8V-8M40-10C38-20 30-24 24-20M40-10C42-20 50-24 56-20" fill="none" ${R(7)}/>`, eje: [40, 8], mueve: 'bota' }],
  },
  marciano: { nombre: 'Marciano', silueta: '<path d="M50 100C34 100-2 66-2 38-2 12 20 0 50 0S102 12 102 38C102 66 66 100 50 100Z"/>', partes: par(`<path d="M30 8C28-4 22-12 14-16" fill="none" ${R(6)}/><circle cx="13" cy="-18" r="8"/>`, 30, 8, 'bota') },
  robot: { nombre: 'Robot', silueta: '<rect x="4" y="8" width="92" height="88" rx="24"/><rect x="-9" y="38" width="16" height="28" rx="7"/><rect x="93" y="38" width="16" height="28" rx="7"/>', partes: [{ silueta: '<rect x="46" y="-14" width="8" height="30"/><circle cx="50" cy="-17" r="9"/>', eje: [50, 12], mueve: 'bota' }] },
  tele: { nombre: 'Tele', silueta: '<rect x="-6" y="10" width="112" height="82" rx="24"/><rect x="14" y="84" width="16" height="16" rx="6"/><rect x="70" y="84" width="16" height="16" rx="6"/>', partes: par(`<path d="M48 14 30-16" ${R(6)}/><circle cx="29" cy="-18" r="7"/>`, 48, 14, 'bota') },
  cubo: { nombre: 'Cubo', silueta: '<rect x="2" y="4" width="96" height="94" rx="27"/>', mueve: 'gelatina' },
  gota: { nombre: 'Gotita', silueta: '<path d="M50-27C58-6 98 18 98 53A48 47 0 0 1 2 53C2 18 42-6 50-27Z"/>', mueve: 'gelatina' },
  llama: {
    nombre: 'Llamita',
    silueta: '<path d="M44-22C70-10 68 10 80 16 86 10 85 2 82-4 102 16 102 40 97 57A47 43 0 0 1 3 55C3 26 34 16 44-22Z"/>',
    partes: [{ silueta: '<path d="M24 30C20 8 6 6 8-14-8 4-12 34-8 54 0 76 20 80 34 70Z"/>', eje: [16, 74], mueve: 'llama' }, { silueta: '<path d="M60 26C66 6 62-8 72-26 78-6 108 14 107 52 104 78 80 84 64 72Z"/>', eje: [84, 78], mueve: 'llama' }],
    mueve: 'llama',
  },
  nube: { nombre: 'Nube', silueta: '<circle cx="50" cy="52" r="42"/><circle cx="13" cy="66" r="27"/><circle cx="87" cy="66" r="27"/><circle cx="27" cy="29" r="27"/><circle cx="68" cy="24" r="30"/><circle cx="50" cy="74" r="25"/>', mueve: 'flota' },
  corazon: { nombre: 'Corazón', silueta: '<path d="M50 99C18 80-12 56-8 24-4-6 36-10 50 16 64-10 104-6 108 24 112 56 82 80 50 99Z"/>', mueve: 'late' },
  estrella: { nombre: 'Estrella', silueta: `<path ${R(26)} d="M${vueltas(10, (a, i) => `${i ? 'L' : ''}${punto(50, 46, i % 2 ? 31 : 49, a)}`)}Z"/>`, mueve: 'late' },
  flor: { nombre: 'Flor', silueta: '<circle cx="50" cy="50" r="34"/>', partes: [{ silueta: `<circle cx="50" cy="46" r="34"/>${vueltas(8, (a) => circulo(punto(50, 46, 36, a), 17))}`, eje: [50, 46], mueve: 'gira' }] },
  sol: { nombre: 'Sol', silueta: '<circle cx="50" cy="48" r="36"/>', partes: [{ silueta: `<path ${R(7)} d="${vueltas(10, (a) => `M${punto(50, 46, 32, a - 0.24)}L${punto(50, 46, 51, a)}L${punto(50, 46, 32, a + 0.24)}Z`)}"/>`, eje: [50, 46], mueve: 'gira' }] },
  fantasma: { nombre: 'Fantasma', silueta: '<path d="M2 48A48 48 0 0 1 98 48V88Q90 104 82 90 74 78 66 90 58 104 50 90 42 78 34 90 26 104 18 90 10 78 2 88Z"/>', partes: par(`<path d="M8 58-6 48" ${R(16)}/>`, 8, 58, 'ondea', 11), mueve: 'flota' },
  calabaza: { nombre: 'Calabaza', silueta: '<ellipse cx="20" cy="55" rx="31" ry="41"/><ellipse cx="80" cy="55" rx="31" ry="41"/><ellipse cx="50" cy="54" rx="32" ry="45"/>', partes: [{ silueta: `<path d="M50 14C48 2 52-8 62-12" fill="none" ${R(12)}/>`, eje: [50, 12], mueve: 'bota' }] },
  cactus: { nombre: 'Cactus', silueta: '<rect x="14" y="-12" width="72" height="112" rx="36"/>', partes: par(`<path d="M18 70H4Q-6 70-6 58V46" fill="none" ${R(16)}/>`, 16, 70, 'ondea', 8) },
  aguacate: { nombre: 'Aguacate', silueta: '<path d="M50-22C72-22 74 4 86 26 106 60 88 100 50 100S-6 60 14 26C26 4 28-22 50-22Z"/>', mueve: 'gelatina' },
  manzana: { nombre: 'Manzana', silueta: '<path d="M50 16C62 6 98 4 100 42 102 74 78 102 62 99 54 97 46 97 38 99 22 102-2 74 0 42 2 4 38 6 50 16Z"/>', partes: [{ silueta: `<path d="M50 20C50 8 48 0 44-6" fill="none" ${R(7)}/><path d="M50 4C54-16 72-24 86-20 86-4 70 8 50 4Z"/>`, eje: [50, 16], mueve: 'bota' }] },
  fresa: { nombre: 'Fresa', silueta: '<path d="M50 100C28 98-4 58 2 30 8 8 36 8 50 12 64 8 92 8 98 30 104 58 72 98 50 100Z"/>', partes: [{ silueta: `<path d="M50 14 22 14 16-6 38 0 50-20 62 0 84-6 78 14Z" ${R(6)}/>`, eje: [50, 12], mueve: 'bota' }] },
  pina: { nombre: 'Piña', silueta: '<ellipse cx="50" cy="56" rx="43" ry="44"/>', partes: [...par(`<path d="M46 20C28 14 18 2 16-12 32-8 44 2 50 16Z" ${R(3)}/>`, 44, 18, 'ondea'), { silueta: `<path d="M36 16C36-4 42-18 50-26 58-18 64-4 64 16Z" ${R(3)}/>`, eje: [50, 16], mueve: 'bota' }] },
  setita: { nombre: 'Setita', silueta: '<path d="M19 25H81C85 48 92 62 92 76 92 94 74 100 50 100S8 94 8 76C8 62 15 48 19 25Z"/>', partes: [{ silueta: '<path d="M-13 32C-14-10 20-28 50-28S114-10 113 32C113 42 80 40 50 40S-13 42-13 32Z"/>', eje: [50, 36], mueve: 'bota' }] },
  copo: { nombre: 'Copo de nieve', silueta: '<circle cx="50" cy="46" r="34"/>', partes: [{ silueta: `<g ${R(11)} fill="none">${vueltas(6, (a) => `<path d="M50 46L${punto(50, 46, 47, a)}M${punto(50, 46, 40, a - 0.32)}L${punto(50, 46, 33, a)}L${punto(50, 46, 40, a + 0.32)}"/>`)}</g>`, eje: [50, 46], mueve: 'gira' }] },
}

export const COLORES: Record<string, Color> = {
  marca: { nombre: 'Prime', piel: ['#8f7bff', '#ff9fd8'], luces: ['#3fa9ff', '#6dffd0', '#ff86cf', '#ffd77a'] },
  fuego: { nombre: 'Fuego', piel: ['#ff6a3d', '#ffb03b'], luces: ['#ff4d6d', '#ffd23f', '#ff7a18', '#fff0a8'] },
  mar: { nombre: 'Mar', piel: ['#1e90ff', '#37e0d0'], luces: ['#0f6bff', '#7dfcff', '#22b8ff', '#c9fff4'] },
  bosque: { nombre: 'Bosque', piel: ['#2fbf71', '#b6f36a'], luces: ['#18a96b', '#e6ff8a', '#4fe08d', '#fff6a8'] },
  chicle: { nombre: 'Chicle', piel: ['#ff7ab8', '#ffc2dd'], luces: ['#ff4fa0', '#ffe3a8', '#ff9bd0', '#ffffff'] },
  nieve: { nombre: 'Nieve', piel: ['#c3d8f5', '#ffffff'], luces: ['#a9c8ff', '#ffffff', '#e4d9ff', '#ffffff'] },
  oro: { nombre: 'Miel', piel: ['#ffb300', '#ffe27a'], luces: ['#ff9500', '#fff3b8', '#ffc933', '#ffffff'] },
  menta: { nombre: 'Menta', piel: ['#4fe3c1', '#d4fff2'], luces: ['#2dd4bf', '#b8ffd9', '#7df0e0', '#ffffff'] },
  lava: { nombre: 'Lava', piel: ['#e02d5c', '#ff8a5c'], luces: ['#b5179e', '#ff5d8f', '#ff3d3d', '#ffc46b'] },
  cielo: { nombre: 'Cielo', piel: ['#7db8ff', '#d8ecff'], luces: ['#5aa2ff', '#ffffff', '#a8d4ff', '#ffe6f5'] },
  acero: { nombre: 'Acero', piel: ['#8fa3bd', '#dfe8f3'], luces: ['#6f86a6', '#ffffff', '#a7bbd4', '#9fd8ff'] },
  cafe: { nombre: 'Café', piel: ['#a8683a', '#e3b483'], luces: ['#8a4f28', '#f2d2a6', '#c07f4b', '#fff0d8'] },
  galaxia: { nombre: 'Galaxia', piel: ['#141238', '#4b2a8c'], luces: ['#2b5cff', '#ff4fd0', '#7a3dff', '#3df0ff'], tinta: '#ffffff' },
  carbon: { nombre: 'Carbón', piel: ['#1d2029', '#4a5062'], luces: ['#343a4a', '#7b849c', '#2a2f3d', '#59627a'], tinta: '#ffffff' },
}

export { CABEZA, CARA, ESPALDA }

/** Las que ya vienen vestidas. La primera es la de siempre. */
export const MASCOTAS: Record<string, Lista> = {
  prime: { nombre: 'Prime', forma: 'orbe', color: 'marca' },
  michi: { nombre: 'Michi', forma: 'gato', color: 'fuego' },
  copito: { nombre: 'Copito', forma: 'conejo', color: 'nieve' },
  llama: { nombre: 'Llamita', forma: 'llama', color: 'fuego' },
  angelito: { nombre: 'Angelito', forma: 'orbe', color: 'nieve', cabeza: 'aureola', espalda: 'alas' },
  diablito: { nombre: 'Diablito', forma: 'orbe', color: 'lava', cabeza: 'cuernos', espalda: 'murcielago' },
  unicornio: { nombre: 'Unicornio', forma: 'unicornio', color: 'marca' },
  ajolote: { nombre: 'Ajolote', forma: 'ajolote', color: 'chicle' },
  osito: { nombre: 'Osito', forma: 'oso', color: 'chicle' },
  perrito: { nombre: 'Perrito', forma: 'perrito', color: 'cafe' },
  zorrito: { nombre: 'Zorrito', forma: 'zorrito', color: 'fuego' },
  koala: { nombre: 'Koala', forma: 'koala', color: 'acero' },
  leon: { nombre: 'León', forma: 'leon', color: 'oro' },
  cerdito: { nombre: 'Cerdito', forma: 'cerdito', color: 'chicle' },
  elefante: { nombre: 'Elefante', forma: 'elefante', color: 'cielo' },
  oveja: { nombre: 'Oveja', forma: 'oveja', color: 'nieve' },
  vaquita: { nombre: 'Vaquita', forma: 'vaquita', color: 'nieve' },
  erizo: { nombre: 'Erizo', forma: 'erizo', color: 'cafe' },
  dragon: { nombre: 'Dragón', forma: 'dragon', color: 'lava' },
  dino: { nombre: 'Dino', forma: 'dino', color: 'bosque' },
  rana: { nombre: 'Rana', forma: 'rana', color: 'bosque' },
  pollito: { nombre: 'Pollito', forma: 'pollito', color: 'oro' },
  buho: { nombre: 'Búho', forma: 'buho', color: 'cafe' },
  pinguino: { nombre: 'Pingüino', forma: 'pinguino', color: 'carbon' },
  murcielago: { nombre: 'Murciélago', forma: 'murcielago', color: 'galaxia' },
  mariposa: { nombre: 'Mariposa', forma: 'mariposa', color: 'marca' },
  abeja: { nombre: 'Abejita', forma: 'abeja', color: 'oro' },
  pulpo: { nombre: 'Pulpo', forma: 'pulpo', color: 'lava' },
  medusa: { nombre: 'Medusa', forma: 'medusa', color: 'marca' },
  pez: { nombre: 'Pececito', forma: 'pez', color: 'fuego' },
  ballena: { nombre: 'Ballena', forma: 'ballena', color: 'mar' },
  marciano: { nombre: 'Marciano', forma: 'marciano', color: 'bosque' },
  robot: { nombre: 'Robot', forma: 'robot', color: 'acero' },
  tele: { nombre: 'Tele', forma: 'tele', color: 'menta' },
  cubo: { nombre: 'Cubo', forma: 'cubo', color: 'menta' },
  gota: { nombre: 'Gotita', forma: 'gota', color: 'mar' },
  frio: { nombre: 'Fuego frío', forma: 'llama', color: 'mar' },
  nube: { nombre: 'Nube', forma: 'nube', color: 'cielo' },
  corazon: { nombre: 'Corazón', forma: 'corazon', color: 'chicle' },
  estrella: { nombre: 'Estrella', forma: 'estrella', color: 'oro' },
  flor: { nombre: 'Flor', forma: 'flor', color: 'chicle' },
  sol: { nombre: 'Sol', forma: 'sol', color: 'oro' },
  copo: { nombre: 'Copo de nieve', forma: 'copo', color: 'cielo' },
  planeta: { nombre: 'Planeta', forma: 'orbe', color: 'oro', cara: 'anillo' },
  galaxia: { nombre: 'Galaxia', forma: 'orbe', color: 'galaxia', cara: 'anillo' },
  fantasma: { nombre: 'Fantasma', forma: 'fantasma', color: 'nieve' },
  calabaza: { nombre: 'Calabaza', forma: 'calabaza', color: 'fuego' },
  cactus: { nombre: 'Cactus', forma: 'cactus', color: 'bosque' },
  aguacate: { nombre: 'Aguacate', forma: 'aguacate', color: 'bosque' },
  manzana: { nombre: 'Manzana', forma: 'manzana', color: 'lava' },
  fresa: { nombre: 'Fresa', forma: 'fresa', color: 'lava' },
  pina: { nombre: 'Piña', forma: 'pina', color: 'oro' },
  setita: { nombre: 'Setita', forma: 'setita', color: 'lava' },
  brote: { nombre: 'Brote', forma: 'orbe', color: 'bosque', cabeza: 'brote' },
  director: { nombre: 'Director', forma: 'orbe', color: 'lava', cabeza: 'boina', cara: 'gafas' },
  claqueta: { nombre: 'Claqueta', forma: 'orbe', color: 'marca', cabeza: 'claqueta' },
  palomitas: { nombre: 'Palomitas', forma: 'orbe', color: 'cielo', cabeza: 'palomitas', cara: 'gafas3d' },
  dj: { nombre: 'DJ', forma: 'orbe', color: 'mar', cara: 'cascos' },
  cool: { nombre: 'Cool', forma: 'cubo', color: 'marca', cara: 'oscuras' },
  rapero: { nombre: 'Rapero', forma: 'orbe', color: 'cafe', cabeza: 'gorra', cara: 'oscuras' },
  punki: { nombre: 'Punki', forma: 'orbe', color: 'carbon', cabeza: 'cresta' },
  rey: { nombre: 'Rey', forma: 'oso', color: 'fuego', cabeza: 'corona', espalda: 'capa' },
  princesa: { nombre: 'Princesa', forma: 'orbe', color: 'chicle', cabeza: 'tiara' },
  hada: { nombre: 'Hada', forma: 'orbe', color: 'menta', cabeza: 'flores', espalda: 'hada' },
  mago: { nombre: 'Mago', forma: 'orbe', color: 'marca', cabeza: 'mago' },
  bruja: { nombre: 'Bruja', forma: 'orbe', color: 'bosque', cabeza: 'bruja' },
  vampiro: { nombre: 'Vampiro', forma: 'orbe', color: 'nieve', espalda: 'vampiro' },
  momia: { nombre: 'Momia', forma: 'orbe', color: 'nieve', cara: 'vendas' },
  catrina: { nombre: 'Catrina', forma: 'orbe', color: 'nieve', cabeza: 'flores', cara: 'catrina' },
  heroe: { nombre: 'Héroe', forma: 'orbe', color: 'cielo', cara: 'heroe', espalda: 'capa' },
  ninja: { nombre: 'Ninja', forma: 'orbe', color: 'fuego', cara: 'ninja' },
  luchador: { nombre: 'Luchador', forma: 'orbe', color: 'oro', cara: 'luchador' },
  kitsune: { nombre: 'Kitsune', forma: 'orbe', color: 'fuego', cara: 'kitsune' },
  carnaval: { nombre: 'Carnaval', forma: 'orbe', color: 'marca', cara: 'carnaval' },
  ciber: { nombre: 'Ciber', forma: 'orbe', color: 'acero', cara: 'visor' },
  astronauta: { nombre: 'Astronauta', forma: 'orbe', color: 'marca', cara: 'escafandra' },
  buzo: { nombre: 'Buzo', forma: 'orbe', color: 'mar', cara: 'buzo' },
  doctor: { nombre: 'Doctor', forma: 'orbe', color: 'menta', cabeza: 'cofia', cara: 'mascarilla' },
  chef: { nombre: 'Chef', forma: 'orbe', color: 'chicle', cabeza: 'chef' },
  bombero: { nombre: 'Bombero', forma: 'orbe', color: 'oro', cabeza: 'bombero' },
  obrero: { nombre: 'Constructor', forma: 'orbe', color: 'cielo', cabeza: 'obra' },
  graduado: { nombre: 'Graduado', forma: 'orbe', color: 'mar', cabeza: 'birrete', cara: 'gafas' },
  detective: { nombre: 'Detective', forma: 'orbe', color: 'cafe', cabeza: 'fieltro', cara: 'monoculo' },
  elegante: { nombre: 'Elegante', forma: 'orbe', color: 'carbon', cabeza: 'copa' },
  pirata: { nombre: 'Pirata', forma: 'orbe', color: 'mar', cabeza: 'pirata', cara: 'parche' },
  vikingo: { nombre: 'Vikingo', forma: 'orbe', color: 'fuego', cabeza: 'vikingo' },
  vaquero: { nombre: 'Vaquero', forma: 'orbe', color: 'oro', cabeza: 'vaquero' },
  mariachi: { nombre: 'Mariachi', forma: 'orbe', color: 'lava', cabeza: 'charro' },
  navidad: { nombre: 'Navidad', forma: 'orbe', color: 'nieve', cabeza: 'navidad' },
  reno: { nombre: 'Reno', forma: 'orbe', color: 'cafe', cabeza: 'astas', cara: 'nariz' },
  cumple: { nombre: 'Cumple', forma: 'gato', color: 'menta', cabeza: 'fiesta' },
  helice: { nombre: 'Hélice', forma: 'orbe', color: 'oro', cabeza: 'helice' },
  idea: { nombre: 'Idea', forma: 'orbe', color: 'galaxia', cabeza: 'bombilla' },
  patito: { nombre: 'Patito', forma: 'orbe', color: 'mar', cabeza: 'pato' },
  huevo: { nombre: 'Huevo frito', forma: 'orbe', color: 'lava', cabeza: 'huevo' },
  helado: { nombre: 'Heladito', forma: 'orbe', color: 'menta', cabeza: 'helado' },
  amor: { nombre: 'Amor', forma: 'conejo', color: 'chicle', cara: 'corazones' },
  cohete: { nombre: 'Cohete', forma: 'orbe', color: 'acero', cara: 'visor', espalda: 'cohete' },
}

/** Lo que sabe hacer con la cara y el cuerpo (components/Personaje.tsx). */
export type Gesto = 'parpadea' | 'mira' | 'salta' | 'contento' | 'guina' | 'achina' | 'sorpresa' | 'enamora' | 'celebra' | 'molesto' | 'triste' | 'mareado' | 'duerme'

/** El nombre con el que viene, si es una de las listas. */
export const nombreDeFabrica = (mascota: Mascota): string | undefined => Object.values(MASCOTAS).find((m) => iguales(m, mascota))?.nombre

export const DE_SIEMPRE: Mascota = { forma: 'orbe', color: 'marca' }

const uno = (lista: Record<string, unknown>, id: unknown) => (typeof id === 'string' && Object.hasOwn(lista, id) ? id : undefined)

/** Lo guardado puede ser de otra versión: lo que ya no existe se deja como venía de fábrica. */
export function leerMascota(dato: unknown): Mascota {
  if (typeof dato !== 'object' || dato === null) return DE_SIEMPRE
  const m = dato as Record<string, unknown>
  return {
    forma: uno(FORMAS, m.forma) ?? DE_SIEMPRE.forma,
    color: uno(COLORES, m.color) ?? DE_SIEMPRE.color,
    cabeza: uno(CABEZA, m.cabeza),
    cara: uno(CARA, m.cara),
    espalda: uno(ESPALDA, m.espalda),
  }
}

export const iguales = (a: Mascota, b: Mascota) => a.forma === b.forma && a.color === b.color && a.cabeza === b.cabeza && a.cara === b.cara && a.espalda === b.espalda

/** Una mezcla cualquiera: siempre con forma y color; cada complemento, la mitad de las veces. */
export function alAzar(azar: () => number = Math.random): Mascota {
  const sacar = (lista: Record<string, unknown>) => {
    const ids = Object.keys(lista)
    return ids[Math.floor(azar() * ids.length)]
  }
  const quiza = (lista: Record<string, unknown>) => (azar() < 0.5 ? sacar(lista) : undefined)
  return { forma: sacar(FORMAS), color: sacar(COLORES), cabeza: quiza(CABEZA), cara: quiza(CARA), espalda: quiza(ESPALDA) }
}

export const combinaciones = () => Object.keys(FORMAS).length * Object.keys(COLORES).length * (Object.keys(CABEZA).length + 1) * (Object.keys(CARA).length + 1) * (Object.keys(ESPALDA).length + 1)

const lienzo = (dibujo: string, vista = '-15 -30 130 130') => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vista}">${dibujo}</svg>`)}")`

/** La silueta como máscara de CSS. */
export const mascara = (silueta: string) => lienzo(silueta)

/** Cuánto aire queda entre el cuerpo y lo que flota a su lado. */
const HUECO = 7

/** Las partes tienen más sitio que el cuerpo: 35 por cada lado y 50 por arriba (también en 43-mascotas.css). */
const VISTA = '-35 -50 170 170'
export const ejeDeParte = ({ eje }: Parte) => `${((eje[0] + 35) / 1.7).toFixed(1)}% ${((eje[1] + 50) / 1.7).toFixed(1)}%`

/** La de una parte: un poco hacia fuera y sin lo que quedaría a menos del hueco del cuerpo. Las llamas van pegadas. */
export function mascaraDeParte({ silueta, eje, mueve, lejos: aparta = 4 }: Parte, cuerpo = '<circle cx="50" cy="50" r="50"/>') {
  if (mueve === 'llama') return lienzo(silueta, VISTA)
  const lejos = Math.hypot(eje[0] - 50, eje[1] - 52)
  const fuera = lejos < 8 ? [0, 0] : [((eje[0] - 50) / lejos) * aparta, ((eje[1] - 52) / lejos) * aparta]
  // Lo que da vueltas alrededor (melena, pétalos, rayos) crece lo que se come el hueco.
  const crece = mueve === 'gira' ? `translate(${eje[0]} ${eje[1]}) scale(1.16) translate(${-eje[0]} ${-eje[1]})` : `translate(${fuera[0].toFixed(1)} ${fuera[1].toFixed(1)})`
  return lienzo(
    `<mask id="aire" maskUnits="userSpaceOnUse" x="-35" y="-50" width="170" height="170"><rect x="-35" y="-50" width="170" height="170" fill="#fff"/><g stroke="#000" stroke-width="${HUECO * 2}" stroke-linejoin="round">${cuerpo}</g></mask><g mask="url(#aire)"><g transform="${crece}">${silueta}</g></g>`,
    VISTA,
  )
}
