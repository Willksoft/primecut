/**
 * Los idiomas de la web. El español va sin prefijo (/descargar) y el inglés con /en (/en/download); el proxy traduce
 * las direcciones en inglés a las carpetas de app/[lang], que se llaman en español.
 */
export const idiomas = ['es', 'en'] as const
export type Idioma = (typeof idiomas)[number]
export const idiomaPorDefecto: Idioma = 'es'

export const esIdioma = (valor: string): valor is Idioma => (idiomas as readonly string[]).includes(valor)

/** Cookie que recuerda el idioma elegido con el selector; manda sobre el del navegador. */
export const COOKIE_IDIOMA = 'idioma'

/** Para `lang`, Open Graph y `toLocaleString`. */
export const locales: Record<Idioma, { html: string; og: string }> = {
  es: { html: 'es', og: 'es_419' },
  en: { html: 'en', og: 'en_US' },
}

/** Lo mismo dicho en los dos idiomas, para textos sueltos: `t(lang, { es: 'Hola', en: 'Hello' })`. */
export const t = <T,>(lang: Idioma, textos: Record<Idioma, T>): T => textos[lang]
