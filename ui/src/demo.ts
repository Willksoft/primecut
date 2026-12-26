/**
 * Demo web: la misma interfaz servida en la web (primecutpro.app/demo), sin la aplicación de Windows detrás.
 * Se edita con archivos del propio equipo y se exporta grabando el visor; no se guardan proyectos.
 * Se construye con `npm run build:demo` (ver tools/demo-web.mjs).
 */
export const demo = import.meta.env?.VITE_DEMO === '1'

/** Dónde se baja la aplicación completa. */
export const DESCARGAR = 'https://primecutpro.app/descargar'

/** Lo que la demo no hace y la aplicación sí, para decirlo igual en todos los sitios. */
export const SOLO_EN_LA_APP = 'guardar videos, exportar en 4K y a toda velocidad, subtítulos automáticos, voz, sonidos y el agente de IA'

/** El lado corto de la pantalla. En una pestaña abierta de fondo el navegador puede decir 0: ahí no se sabe, y no es un teléfono. */
const lado = (typeof screen !== 'undefined' && Math.min(screen.width, screen.height)) || 1080

/** Un teléfono (no una tableta): la demo tiene ahí su propia disposición (ver styles/35-telefono.css). */
export const phone = demo && lado < 600

/**
 * En un teléfono la demo usa su ancho real con la disposición de teléfono. En una tableta se dibuja como en una pantalla
 * de 1280 px y el navegador la encaja entera: con su ancho real los paneles del editor de escritorio se pisan.
 */
export function fitSmallScreen(): void {
  if (!demo || lado >= 900) return
  const viewport = document.querySelector('meta[name="viewport"]')
  if (!phone) return void viewport?.setAttribute('content', 'width=1280')
  document.documentElement.classList.add('phone')
  viewport?.setAttribute('content', 'width=device-width, initial-scale=1, viewport-fit=cover')
}
