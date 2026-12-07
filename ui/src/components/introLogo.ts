/** Intro al abrir la aplicación, la misma de la web (web/components/introLogo.ts): tiempos y colores del degradado de PRO. */
import { DEGRADADO_HOLO } from '../marca'

/**
 * Tiempos de la intro (s), como el vidrio líquido de la web: aparece una gota y crece como una burbuja que refracta el
 * logo hasta ocupar toda la ventana; luego el logo se aleja y vuela a su sitio en la portada.
 */
export const GOTA = 0.3
export const VIDRIO_FUERA = 2.6
export const FIN_VIDRIO = 2.9
/** Cuándo empieza el vuelo del logo a la portada y cuánto dura (alejarse y desplazarse). */
export const VUELO = 3.3
export const DURACION_VUELO = 1.6

/** Degradado de la etiqueta PRO, el mismo de --holo (styles/00-base.css). */
export const DEGRADADO = DEGRADADO_HOLO
