/**
 * El catálogo de elementos animados (se dibujan en media/elements.ts). Todos usan los
 * mismos tres colores, así cada uno vale en cualquier combinación de acento y tema.
 */

export interface ElementKind {
  kind: string
  name: string
  category: string
  text: string
  second?: string
  value?: number
  /** Segundos hasta quedarse quieto; sin ellos, no para. */
  settle?: Settle
  /** Cuánto se amplía en la miniatura. */
  zoom: number
  y?: number
}

/** Fijo, o según lo que haya que escribir o enumerar. */
type Settle = number | ((text: string, second: string, value: number) => number)
const lines = (value: string) => value.split('\n').filter((l) => l.trim()).length

const make = (category: string, rows: [kind: string, name: string, zoom: number, settle: Settle | undefined, text: string, second?: string, value?: number][]): ElementKind[] =>
  rows.map(([kind, name, zoom, settle, text, second, value]) => ({ kind, name, category, zoom, settle, text, ...(second !== undefined ? { second } : {}), ...(value !== undefined ? { value } : {}) }))

export const ELEMENTS: ElementKind[] = [
  ...make('Botones', [
    ['subscribe', 'Suscribirse', 1.9, 2.2, 'Suscribirse', 'Suscrito'],
    ['like', 'Me gusta', 2.4, 1.8, '', undefined, 1250],
    ['follow', 'Seguir', 2.2, 2, 'Seguir', 'Siguiendo'],
    ['download', 'Descargar', 1.8, 2.8, 'Descargar', 'Listo'],
    ['toggle', 'Interruptor de ajustes', 1.4, 1.4, 'Modo automático'],
    ['cta', 'Botón de llamada a la acción', 1.7, undefined, 'Compra ahora'],
    ['buy', 'Precio y comprar', 1.5, 1.4, 'Comprar', '$29'],
    ['play', 'Botón de play', 2.1, undefined, ''],
  ]),
  ...make('Tarjetas', [
    ['notify', 'Notificación', 1.4, 1, 'Nuevo pedido', 'Acaban de comprar en tu tienda'],
    ['bubble', 'Mensaje que escribe', 1.4, (text) => 1.3 + text.length / 30, '¡Hola! ¿En qué puedo ayudarte?'],
    ['comment', 'Comentario', 1.3, 2, '@maria', '¡Me encantó este video!'],
    ['review', 'Reseña con estrellas', 1.4, 2.2, 'Excelente servicio, lo recomiendo.', 'Carlos P.', 5],
    ['profile', 'Perfil', 1.5, 2, 'Valeria Ríos', 'Creadora de contenido', 12500],
    ['price', 'Plan y precio', 1.2, (_, second) => 0.6 + lines(second) * 0.3, 'Plan Pro', '$19\nVideos sin límite\nExporta en 4K\nSin marca de agua'],
    ['product', 'Producto', 1.3, 1.4, 'Audífonos Studio', '$49'],
    ['quote', 'Cita', 1.3, 1.6, 'La creatividad es la inteligencia divirtiéndose.', 'Albert Einstein'],
    ['date', 'Fecha del evento', 1.7, 1.2, 'DIC', 'Gran lanzamiento', 15],
    ['search', 'Buscador que escribe', 1.2, (text) => 1.1 + text.length / 16, 'cómo editar videos', 'cómo editar videos rápido\ncómo editar videos en el móvil\ncómo editar videos gratis'],
  ]),
  ...make('Gráficas', [
    ['linechart', 'Línea que sube', 1.2, 2, 'Ingresos', '10, 22, 18, 40, 35, 62, 80'],
    ['area', 'Área', 1.2, 2, 'Visitas', '30, 28, 45, 40, 58, 66, 72'],
    ['gauge', 'Velocímetro de aguja', 1.6, 2, 'Rendimiento', undefined, 82],
    ['stat', 'Dato destacado', 1.6, 2, 'Crecimiento', '+', 37],
    ['versus', 'Comparación', 1.2, 2, 'Antes|Después', undefined, 35],
    ['pie', 'Pastel', 1.5, 1.8, 'Reparto', '45, 30, 15, 10'],
    ['ranking', 'Podio', 1.4, 2, 'Top 3', 'Ana, Luis, Eva'],
  ]),
  ...make('Texto', [
    ['underline', 'Título subrayado', 1.4, 1.2, 'Idea principal'],
    ['wordboxes', 'Palabras en cajas', 1.3, (text) => 0.5 + text.trim().split(/\s+/).length * 0.4, 'Rápido fácil gratis'],
    ['strike', 'Tachado y nuevo', 1.6, 2, '$99', '$49'],
    ['badge', 'Sello NUEVO', 2.2, 1, 'NUEVO'],
    ['outline', 'Título en contorno', 1.4, 1.4, 'OFERTA'],
    ['gradient', 'Título en degradado', 1.4, undefined, 'Increíble'],
    ['countdown', 'Cuenta atrás', 2, (_, __, value) => Math.max(1, Math.min(9, value)) + 0.5, '¡Ya!', undefined, 3],
    ['steps', 'Pasos numerados', 1.2, (_, second) => 0.5 + lines(second) * 0.5, 'Cómo funciona', 'Sube tu video\nElige el estilo\nExporta'],
    ['typewriter', 'Máquina de escribir (elemento)', 1.3, (text) => 0.8 + text.length / 14, 'Había una vez una idea…'],
  ]),
  ...make('Redes', [
    ['heartburst', 'Corazones', 1.4, undefined, ''],
    ['views', 'Contador de vistas', 1.8, 2.2, 'vistas', undefined, 48200],
    ['sharerow', 'Compartir', 1.5, 1.6, 'Compártelo'],
    ['handle', 'Tu usuario', 1.8, 1.2, '@valeriarios', 'instagram'],
    ['live', 'En vivo', 2.2, undefined, 'EN VIVO'],
  ]),
  ...make('Señalar', [
    ['arrow', 'Flecha dibujada', 1.8, 1, 'Mira esto'],
    ['scribble', 'Rodear a mano', 1.6, 1.2, ''],
    ['spotlight', 'Foco que late', 2, undefined, ''],
    ['brackets', 'Encuadre', 1.4, 1, 'Detalle'],
    ['tooltip', 'Globo de ayuda', 1.9, 1, 'Haz clic aquí'],
    ['magnifier', 'Lupa', 1.7, 1.4, ''],
  ]),
  ...make('Cargando', [
    ['spinner', 'Círculo girando', 2.4, undefined, 'Cargando'],
    ['loadingdots', 'Tres puntos', 2.8, undefined, ''],
    ['stepper', 'Progreso por pasos', 1.3, 3, 'Pedido', 'Pagado\nEnviado\nEntregado'],
    ['success', 'Listo', 2.2, 1.4, '¡Completado!'],
    ['failure', 'Error', 2.2, 1.4, 'Algo falló'],
  ]),
  ...make('Decoración', [
    ['confetti', 'Confeti de celebración', 1, 3, ''],
    ['sparkles', 'Destellos', 1.4, undefined, ''],
    ['sunburst', 'Rayos', 1.2, undefined, ''],
    ['equalizer', 'Ondas de sonido', 1.6, undefined, ''],
    ['orbit', 'Puntos en órbita', 1.6, undefined, ''],
    ['floaters', 'Figuras flotando', 1, undefined, ''],
    ['frame', 'Marco de pantalla', 1, 1.2, ''],
    ['divider', 'Línea que se abre', 1.4, 1, ''],
  ]),
]

/** En qué grupo cae cada elemento de los de siempre (ver graphics.ts). */
export const CLASSIC: Record<string, string> = {
  type: 'Tarjetas', button: 'Botones', cursor: 'Señalar', list: 'Tarjetas', lower: 'Texto', counter: 'Gráficas', progress: 'Cargando', bars: 'Gráficas',
  donut: 'Gráficas', cascade: 'Decoración', ring: 'Decoración', cards: 'Decoración', logo: 'Texto', highlight: 'Texto', callout: 'Señalar',
}

export const CATEGORIES = ['Botones', 'Tarjetas', 'Gráficas', 'Texto', 'Redes', 'Señalar', 'Cargando', 'Decoración']

export const ACCENTS: [id: string, name: string][] = [
  ['#c6f432', 'Lima'], ['#37e8de', 'Cian'], ['#0a84ff', 'Azul'], ['#8b5cf6', 'Violeta'], ['#ff3d81', 'Rosa'],
  ['#ff453a', 'Rojo'], ['#ff7a45', 'Naranja'], ['#ffc247', 'Ámbar'], ['#30d158', 'Verde'], ['#ffffff', 'Blanco'],
]

export const THEMES: { id: string; name: string; panel: string; ink: string }[] = [
  { id: 'claro', name: 'Claro', panel: '#ffffff', ink: '#111312' },
  { id: 'oscuro', name: 'Oscuro', panel: '#17181c', ink: '#ffffff' },
  { id: 'noche', name: 'Azul noche', panel: '#0b1d36', ink: '#eaf4ff' },
  { id: 'crema', name: 'Crema', panel: '#f6eedc', ink: '#33261a' },
  { id: 'vino', name: 'Vino', panel: '#3a0d24', ink: '#ffeef5' },
]

/** [acento, panel, tinta] de un acento con un tema; sobre un tema claro el acento blanco no se vería. */
export function palette(accent: string, theme: string): [string, string, string] {
  const { panel, ink } = THEMES.find((t) => t.id === theme) ?? THEMES[0]
  const light = theme === 'claro' || theme === 'crema'
  return [accent === '#ffffff' && light ? '#111312' : accent, panel, ink]
}
