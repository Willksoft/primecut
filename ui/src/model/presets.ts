/**
 * Miles de piezas listas: cada familia (sellos, botones, cintas…) tiene varios diseños
 * y muchos textos. Se dibujan en media/presets.ts y se retocan como cualquier gráfico.
 */

export interface Preset {
  id: string
  name: string
  family: string
  kind: string
  /** Qué diseño de la familia. */
  design: string
  /** Sus colores (acento, panel y tinta) y su letra, si no son los de siempre. */
  colors?: string[]
  font?: string
  /** Movimiento de cámara y fondo desenfocado. */
  camera?: string
  back?: string
  app?: string
  text: string
  second?: string
  value?: number
  icon?: string
}

const WORDS = [
  'NUEVO', 'OFERTA', '-50%', 'GRATIS', 'HOY', 'TOP', 'VIRAL', 'EN VIVO', '2x1', 'VIP', 'PRO', 'LIMITADO', 'ÚLTIMAS', 'AGOTADO', 'EXCLUSIVO', 'PREMIUM',
  '¡WOW!', '¡MIRA!', 'TUTORIAL', 'PARTE 1', 'PARTE 2', 'FINAL', 'SECRETO', 'IMPORTANTE', 'ATENCIÓN', 'CONSEJO', 'TRUCO', 'ANTES', 'DESPUÉS', 'SÍ', 'NO',
  'GRACIAS', 'SALE', '100%', 'OFICIAL', 'RECOMENDADO',
]

const ACTIONS: [text: string, icon: string][] = [
  ['Suscribirse', 'bell'], ['Seguir', 'user-plus'], ['Comprar', 'shopping-cart'], ['Descargar', 'download'], ['Ver más', 'arrow-right'], ['Compartir', 'share-2'],
  ['Me gusta', 'heart'], ['Comentar', 'message-circle'], ['Guardar', 'bookmark'], ['Reproducir', 'play'], ['Reservar', 'calendar'], ['Registrarse', 'user-round'],
  ['Unirse', 'users'], ['Enviar', 'send'], ['Llamar', 'phone'], ['Escribir', 'pencil'], ['Visitar', 'globe'], ['Empezar', 'rocket'], ['Probar gratis', 'gift'], ['Pagar', 'credit-card'],
  ['Cómo llegar', 'map-pin'], ['Ver video', 'video'], ['Escuchar', 'headphones'], ['Abrir', 'external-link'], ['Copiar link', 'link'], ['Activar', 'zap'], ['Votar', 'thumbs-up'],
  ['Pedir ahora', 'package'], ['Ver precios', 'tag'], ['Contactar', 'mail'], ['Aprender', 'graduation-cap'], ['Jugar', 'gamepad-2'], ['Buscar', 'search'], ['Subir', 'upload'],
  ['Confirmar', 'check'], ['Cerrar', 'x'], ['Siguiente', 'chevron-right'], ['Ofertas', 'percent'], ['Mi perfil', 'circle-user-round'], ['Ayuda', 'circle-question-mark'],
]

const PHRASES = [
  '¡Hola!', '¿Sabías esto?', 'Mira esto 👀', '¡No lo puedo creer!', 'Te lo explico', 'Espera…', '¿En serio?', '¡Atención!', 'Paso a paso', 'Me encanta',
  '¿Tú qué opinas?', 'Comenta abajo', 'Sígueme', 'Guarda este video', '¡Increíble!', 'Ojo con esto', 'Así se hace', 'Antes vs. ahora', '¡Lo logramos!', 'POV',
  'Nadie te lo dice', 'El secreto es…', '¡Gracias!', 'Hasta pronto',
]

const TAGS = [
  'nuevo', 'oferta', 'viral', 'tutorial', 'receta', 'viaje', 'moda', 'música', 'deporte', 'tecnología', 'negocios', 'diseño', 'foto', 'video', 'humor',
  'mascotas', 'fitness', 'comida', 'arte', 'libros', 'cine', 'juegos', 'salud', 'belleza', 'hogar', 'autos', 'finanzas', 'estudio', 'trabajo', 'familia',
]

const PEOPLE: [name: string, role: string][] = [['Valeria Ríos', 'Diseñadora de producto']]

const named = (list: [id: string, name: string][]) => list

export const SEALS = named([
  ['circle', 'Círculo'], ['burst12', 'Estrella 12'], ['burst20', 'Estrella 20'], ['burst32', 'Dentado'], ['hexagon', 'Hexágono'], ['shield', 'Escudo'],
  ['diamond', 'Rombo'], ['rounded', 'Cuadrado'], ['rosette', 'Roseta'], ['ticket', 'Cupón'], ['cloud', 'Nube'], ['heart', 'Corazón'], ['star', 'Estrella'], ['drop', 'Gota'],
])
export const BUTTONS = named([
  ['solid', 'lleno'], ['outline', 'de borde'], ['3d', '3D'], ['glass', 'de cristal'], ['gradient', 'degradado'], ['neon', 'neón'], ['panel', 'con ficha'], ['sticker', 'pegatina'], ['square', 'recto'], ['round', 'con círculo'],
])
export const RIBBONS = named([['flat', 'plana'], ['fold', 'con pliegues'], ['swallow', 'de cola'], ['arch', 'curvada'], ['slant', 'inclinada'], ['double', 'doble'], ['flag', 'banderín'], ['corner', 'de esquina']])
export const LOWERS = named([
  ['bar', 'Barra al lado'], ['under', 'Línea debajo'], ['box', 'Caja'], ['split', 'Dos cajas'], ['pill', 'Pastilla'], ['block', 'Bloque de color'], ['avatar', 'Con inicial'], ['glass', 'Cristal'],
  ['slash', 'Corte inclinado'], ['frame', 'Marco'], ['top', 'Cinta arriba'], ['dots', 'Con puntos'], ['circle', 'Círculo detrás'], ['stack', 'Apiladas'], ['news', 'Noticiero'], ['tag', 'Etiqueta'],
  ['wide', 'Ancho completo'], ['minimal', 'Solo texto'], ['corners', 'Con esquinas'], ['gradient', 'Degradado'], ['double', 'Doble línea'], ['side', 'Pestaña'], ['shadow', 'Sombra dura'], ['neon', 'Neón'],
])
export const BALLOONS = named([['round', 'redondo'], ['oval', 'ovalado'], ['cloud', 'de pensar'], ['shout', 'de grito'], ['square', 'recto'], ['right', 'a la derecha'], ['top', 'con cola arriba'], ['line', 'de borde'], ['chat', 'de chat'], ['spiky', 'puntiagudo']])
export const LABELS = named([['price', 'Etiqueta colgante'], ['hash', 'Hashtag'], ['outline', 'Chip de borde'], ['dot', 'Chip con punto'], ['check', 'Chip con visto'], ['fire', 'Chip con fuego'], ['number', 'Número y texto'], ['ticket', 'Boleto']])
export const ARROWS = named([
  ['curve', 'Curva'], ['curveup', 'Curva hacia arriba'], ['straight', 'Recta'], ['wavy', 'Ondulada'], ['loop', 'Con rizo'], ['zigzag', 'En zigzag'], ['uturn', 'En U'], ['spiral', 'En espiral'],
  ['elbow', 'En codo'], ['double', 'De dos puntas'], ['dashed', 'Punteada'], ['thick', 'Gorda'],
])
export const ARROW_FINISHES = named([['plain', 'lisa'], ['glow', 'con luz'], ['outline', 'con borde'], ['chalk', 'a mano'], ['dots', 'de puntos']])
export const FRAMES = named([['line', 'Línea'], ['corners', 'Esquinas'], ['double', 'Doble'], ['dashed', 'Punteado'], ['rounded', 'Redondeado'], ['thick', 'Grueso'], ['brackets', 'Corchetes'], ['tape', 'Con cinta adhesiva'], ['polaroid', 'Foto instantánea'], ['film', 'Película']])
export const FRAME_FINISHES = named([['plain', 'liso'], ['glow', 'con luz'], ['shadow', 'con sombra'], ['two', 'a dos colores']])
export const BLOB_FINISHES = named([['solid', 'llena'], ['line', 'de borde'], ['gradient', 'degradada'], ['rings', 'en capas']])
export const RULES = named([['line', 'Línea'], ['dots', 'Puntos'], ['wave', 'Ola'], ['zigzag', 'Zigzag'], ['brush', 'Brochazo'], ['double', 'Doble'], ['diamond', 'Con rombo'], ['fade', 'Que se desvanece'], ['scribble', 'Garabato'], ['arrows', 'Con puntas']])
export const RULE_FINISHES = named([['plain', 'lisa'], ['glow', 'con luz'], ['thick', 'gruesa'], ['two', 'a dos colores']])

const slug = (text: string) => text.toLowerCase().replace(/[^a-z0-9áéíóúñ]+/g, '-')

function cross<T>(designs: [string, string][], items: T[], make: (design: string, label: string, item: T) => Preset): Preset[] {
  // Alternando diseño y texto, para que la primera página ya sea variada.
  return Array.from({ length: designs.length * items.length }, (_, n) => {
    const [design, label] = designs[n % designs.length]
    return make(design, label, items[Math.floor(n / designs.length)])
  })
}

export const PRESETS: Preset[] = [
  ...cross(SEALS, WORDS, (design, label, text) => ({ id: `seal.${design}.${slug(text)}`, name: `${label} «${text}»`, family: 'Sellos', kind: 'seal', design, text })),
  ...cross(BUTTONS, ACTIONS, (design, label, [text, icon]) => ({ id: `btn.${design}.${slug(text)}`, name: `${text}, botón ${label}`, family: 'Botones', kind: 'pillbtn', design, text, icon })),
  ...cross(RIBBONS, WORDS.slice(0, 28), (design, label, text) => ({ id: `ribbon.${design}.${slug(text)}`, name: `Cinta ${label} «${text}»`, family: 'Cintas', kind: 'ribbon', design, text })),
  ...cross(LOWERS, PEOPLE, (design, label, [text, second]) => ({ id: `lower.${design}`, name: label, family: 'Rótulos', kind: 'lowerthird', design, text, second })),
  ...cross(BALLOONS, PHRASES, (design, label, text) => ({ id: `balloon.${design}.${slug(text)}`, name: `Globo ${label} «${text}»`, family: 'Globos', kind: 'balloon', design, text })),
  ...cross(LABELS, TAGS, (design, label, tag) => ({ id: `label.${design}.${slug(tag)}`, name: `${label} «${tag}»`, family: 'Etiquetas', kind: 'label', design, text: design === 'hash' ? `#${tag}` : tag[0].toUpperCase() + tag.slice(1), value: TAGS.indexOf(tag) + 1 })),
  ...cross(ARROW_FINISHES, ARROWS, (finish, label, [design, name]) => ({ id: `arrow.${design}.${finish}`, name: `Flecha ${name.toLowerCase()} ${label}`, family: 'Flechas', kind: 'swoosh', design: `${design}.${finish}`, text: '' })),
  ...cross(FRAME_FINISHES, FRAMES, (finish, label, [design, name]) => ({ id: `frame.${design}.${finish}`, name: `Marco ${name.toLowerCase()} ${label}`, family: 'Marcos', kind: 'border', design: `${design}.${finish}`, text: '' })),
  ...cross(BLOB_FINISHES, Array.from({ length: 60 }, (_, i) => i + 1), (design, label, seed) => ({ id: `blob.${design}.${seed}`, name: `Mancha ${seed} ${label}`, family: 'Manchas', kind: 'blob', design, text: '', value: seed })),
  ...cross(RULE_FINISHES, RULES, (finish, label, [design, name]) => ({ id: `rule.${design}.${finish}`, name: `${name} ${label}`, family: 'Líneas', kind: 'rule', design: `${design}.${finish}`, text: '' })),
]

export const FAMILIES = [...new Set(PRESETS.map((p) => p.family))]

/** El dibujo de una pieza, sin lo que se cambia en ajustes (texto, acabado o semilla). */
export const shapeOfDesign = (p: Pick<Preset, 'kind' | 'design'>): string =>
  ['swoosh', 'border', 'rule'].includes(p.kind) ? p.design.split('.')[0] : p.design

/** Cada diseño una sola vez: el texto, los colores y el acabado se cambian a la derecha. */
export const DESIGNS: Preset[] = (() => {
  const seen = new Set<string>()
  return PRESETS.filter((p) => {
    const key = `${p.kind}.${shapeOfDesign(p)}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  }).map((p) => {
    // El nombre sin el texto de ejemplo: «Botón lleno» y no «Suscribirse, botón lleno».
    let name = p.name.replace(/ «[^»]*»$/, '').replace(/ (lisa|liso|llena)$/, '')
    if (p.kind === 'pillbtn') name = name.replace(/^.*, b/, 'B')
    if (p.kind === 'blob') name = name.replace(/ \d+/, '')
    return { ...p, name }
  })
})()

/** Las familias, con cuánto se amplían en la miniatura y cuándo se quedan quietas. */
export const PIECES: { kind: string; name: string; zoom: number; settle?: number }[] = [
  { kind: 'seal', name: 'Sello', zoom: 2.3, settle: 1 },
  { kind: 'pillbtn', name: 'Botón', zoom: 2, settle: 1 },
  { kind: 'ribbon', name: 'Cinta de premio', zoom: 1.4, settle: 1.2 },
  { kind: 'lowerthird', name: 'Rótulo', zoom: 1.3, settle: 1.4 },
  { kind: 'balloon', name: 'Globo', zoom: 1.6, settle: 1 },
  { kind: 'label', name: 'Etiqueta', zoom: 2.1, settle: 1 },
  { kind: 'swoosh', name: 'Flecha', zoom: 1.6, settle: 1.1 },
  { kind: 'border', name: 'Marco', zoom: 1, settle: 1.1 },
  { kind: 'blob', name: 'Mancha', zoom: 1.6 },
  { kind: 'rule', name: 'Línea', zoom: 1.35, settle: 1 },
]
