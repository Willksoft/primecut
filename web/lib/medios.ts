/** El clip animado de cada función: la web enseña la aplicación en movimiento, no capturas quietas. */
import agente from '../public/media/funciones/agente.json'

export interface Medio {
  src: string
  poster: string
  ancho: number
  alto: number
}

const clip = (ruta: string, ancho: number, alto: number): Medio => ({ src: `/media/${ruta}.mp4`, poster: `/media/${ruta}.jpg`, ancho, alto })

/** Por función (el `slug` de lib/contenido.ts). Los de /media/funciones los graban tools/tutoriales/agente.mjs, exportar.mjs y espacios.mjs. */
export const medios: Record<string, Medio> = {
  'editor-de-video': clip('hero', 1920, 1174),
  'motion-graphics': clip('tutoriales/piezas-animadas', 1600, 900),
  plantillas: clip('tutoriales/usar-una-plantilla', 1600, 900),
  'alternativa-a-after-effects': clip('tutoriales/animar-entrada-y-salida', 1600, 900),
  'tipografia-cinetica': clip('tutoriales/texto-animado', 1600, 900),
  'intros-y-logos-animados': clip('modulos/graficos', 748, 1146),
  'anuncios-para-redes': clip('animaciones/oferta', 960, 540),
  'transiciones-y-plugins': clip('tutoriales/transiciones', 1600, 900),
  'animacion-3d': clip('modulos/camaras', 748, 1146),
  'subtitulos-automaticos': clip('modulos/subtitulos', 748, 1146),
  'editar-por-el-texto': clip('avanzado/tomas', 1280, 800),
  'color-y-efectos': clip('tutoriales/color-y-luts', 1600, 900),
  'quitar-fondo': clip('avanzado/quitar-fondo', 540, 960),
  'tapar-y-seguir': clip('avanzado/tapar-zona', 1280, 800),
  'agentes-de-ia': clip('funciones/agente', 1600, 1000),
  'exportar-video': clip('funciones/exportar', 940, 800),
  'clips-cortos': clip('avanzado/clips-cortos', 1280, 800),
  espacios: clip('funciones/espacios', 1440, 900),
}

export function medioDe(slug: string): Medio {
  const m = medios[slug]
  if (!m) throw new Error(`La función «${slug}» no tiene clip en lib/medios.ts`)
  return m
}

/** El segundo del clip del agente en que empieza cada pantalla: bienvenida, trabajando y listo. */
export const capitulosAgente = Object.fromEntries(agente.marcas.map((m) => [m.id, m.t])) as Record<'bienvenida' | 'trabajando' | 'listo', number>
