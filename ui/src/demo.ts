/**
 * Demo web: la misma interfaz servida en la web (primecutpro.vercel.app/demo), sin la aplicación de Windows detrás.
 * Se edita con archivos del propio equipo y se exporta grabando el visor; no se guardan proyectos.
 * Se construye con `npm run build:demo` (ver tools/demo-web.mjs).
 */
export const demo = import.meta.env?.VITE_DEMO === '1'

/** Dónde se baja la aplicación completa. */
export const DESCARGAR = 'https://primecutpro.vercel.app/descargar'

/** Lo que la demo no hace y la aplicación sí, para decirlo igual en todos los sitios. */
export const SOLO_EN_LA_APP = 'guardar proyectos, exportar en 4K y a toda velocidad, subtítulos automáticos, voz, sonidos y el agente de IA'

/**
 * En un móvil la demo se dibuja como en una pantalla de 1280 px de ancho y el navegador la encaja entera: se ve todo,
 * en pequeño, y se acerca pellizcando. Con su ancho real (375 px) los paneles del editor no caben y se pisan.
 */
export function fitSmallScreen(): void {
  if (!demo || Math.min(screen.width, screen.height) >= 900) return
  document.querySelector('meta[name="viewport"]')?.setAttribute('content', 'width=1280')
}