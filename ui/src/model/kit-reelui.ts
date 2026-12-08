/**
 * Las piezas del reel de efectos de interfaz (DgrHjRVC11K): letras que caen con estela, tecleo con cursor de color,
 * un cursor que recorre la pantalla y un carrusel en curva. Van delante de las de su grupo porque son lo último. Se
 * dibujan en media/reelui.ts. El barrido de píxeles del mismo reel es una animación de capa y una transición
 * (model/pixelwipe.ts), no una pieza.
 */
import type { KitKind } from './kit.ts'

/** Los cursores, para elegir en los ajustes (los dibuja media/reelui.ts). */
export const CURSOR_STYLES: [id: string, name: string][] = [
  ['mac', 'Cursor de Mac'],
  ['windows', 'Cursor de Windows'],
  ['moderna', 'Flecha moderna'],
  ['mano', 'Mano que agarra'],
]

/** Dónde va el símbolo del contador que rueda: «antes» ($1.000) o «despues» (1.000 %). */
export const COUNTER_SIDES: [id: string, name: string][] = [
  ['antes', 'Símbolo delante'],
  ['despues', 'Símbolo detrás'],
]

export const REEL_UI_KIT: KitKind[] = [
  // Lo usa el plugin «Contador» (model/plugins.ts); también sale suelto en Datos.
  { kind: 'num-contador', name: 'Contador que rueda', group: 'Datos', text: '', second: '$', hint: 'El símbolo ($, €, %, +…)', value: 1000, valueName: 'Hasta', settle: 2.2, zoom: 0.7, seconds: 4, every: 2, style: 'antes', styles: COUNTER_SIDES, colors: ['#3aa0ff', '#ffffff', '#111111'] },
  { kind: 'tx-caen', name: 'Letras que caen con estela', group: 'Textos', text: 'Tu texto', zoom: 0.62, seconds: 5, every: 2.8, colors: ['#3aa0ff', '#ffffff', '#111111'] },
  { kind: 'tx-teclea', name: 'Tecleo con cursor de color', group: 'Textos', text: 'Tu texto', zoom: 0.62, seconds: 5, colors: ['#39ff14', '#ffffff', '#111111'] },
  { kind: 'cl-cursor', name: 'Cursor que recorre la pantalla', group: 'Clics', text: '', zoom: 0.8, seconds: 5, every: 1.3, style: 'mac', styles: CURSOR_STYLES },
  { kind: 'car-curva', name: 'Carrusel en curva', group: 'Carruseles', text: '', zoom: 0.9, seconds: 8, every: 1.4, photos: 'si', colors: ['#3aa0ff', '#ffffff', '#111111'] },
]

export const REEL_UI_KINDS = REEL_UI_KIT.map((k) => k.kind)
