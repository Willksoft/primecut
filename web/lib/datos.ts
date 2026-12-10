/** El contenido de la web en el idioma de la página: mismos nombres y tipos en los dos. */
import * as contenidoEs from './contenido'
import * as contenidoEn from './en/contenido'
import * as modulosEs from './modulos'
import * as modulosEn from './en/modulos'
import * as avanzadoEs from './avanzado'
import * as avanzadoEn from './en/avanzado'
import * as novedadesEs from './novedades'
import * as novedadesEn from './en/novedades'
import * as todasEs from './todas'
import * as todasEn from './en/todas'
import type { Idioma } from './i18n'

const por = <T,>(es: T, en: T) => (lang: Idioma): T => (lang === 'en' ? en : es)

export const contenido = por(contenidoEs, contenidoEn)
export const modulosDe = por(modulosEs, modulosEn)
export const avanzadoDe = por(avanzadoEs, avanzadoEn)
export const todasDe = por(todasEs, todasEn)
export const novedadesDe = por(novedadesEs, novedadesEn)
