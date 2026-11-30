/**
 * Miles de piezas listas: cada animación con sus acabados y letras, y con los textos de
 * muchos tipos de negocio. Son combinaciones de las animaciones base, y se retocan igual.
 */
import { dataPresets, elementColorPresets, lowerPresets, scenePresets } from './bulk-presets.ts'
import { APPS, SKINS } from './apps.ts'
import { COUNTRY_CODES, countryName } from './geo.ts'
import { MAP_STYLES, MAP_THEMES } from './kit-maps.ts'
import { CALENDAR_THEMES, CHAT_THEMES, GLOW_THEMES, TEXT_PAINTS } from './kit-extra.ts'
import { KIT, type KitKind } from './kit.ts'
import { FACES, LOOKS } from './looks.ts'
import type { Preset } from './presets.ts'

interface Business {
  name: string
  headline: string
  line: string
  brand: string
  url: string
  action: string
  prompt: string
  product: string
  price: string
  old: string
  items: [string, string, string, string, string]
}

const b = (name: string, headline: string, line: string, brand: string, url: string, action: string, prompt: string, product: string, price: string, old: string, items: Business['items']): Business => ({
  name, headline, line, brand, url, action, prompt, product, price, old, items,
})

export const BUSINESSES: Business[] = [
  b('Restaurante', 'Sabor que vuelve', 'Hecho al momento', 'La Brasa', 'labrasa.com', 'Reservar', 'Un anuncio para el plato del día', 'Parrillada', '$18', '$24', ['Carnes', 'Pastas', 'Ensaladas', 'Postres', 'Bebidas']),
  b('Moda', 'Estrena estilo', 'Nueva colección', 'Norte', 'norte.shop', 'Ver colección', 'Fotos de mi nueva colección', 'Chaqueta', '$59', '$89', ['Camisas', 'Vestidos', 'Calzado', 'Bolsos', 'Gorras']),
  b('Gimnasio', 'Hoy empiezas', 'Entrena sin excusas', 'Fuerza', 'fuerza.fit', 'Probar gratis', 'Un video para mi clase de hoy', 'Plan mensual', '$29', '$45', ['Pesas', 'Cardio', 'Yoga', 'Boxeo', 'Nado']),
  b('Aplicación', 'Todo en un toque', 'Rápida y sencilla', 'Fluye', 'fluye.app', 'Descargar', 'Una demo corta de mi aplicación', 'Plan Pro', '$9', '$15', ['Tareas', 'Notas', 'Agenda', 'Pagos', 'Chat']),
  b('Curso', 'Aprende haciendo', 'A tu ritmo', 'Aula Viva', 'aulaviva.com', 'Inscribirme', 'Un anuncio para mi curso', 'Curso completo', '$49', '$120', ['Diseño', 'Video', 'Ventas', 'Inglés', 'Código']),
  b('Inmobiliaria', 'Tu casa te espera', 'Visítala esta semana', 'Hogar Real', 'hogarreal.com', 'Agendar visita', 'Un recorrido por la casa', 'Apartamento', '$95,000', '$110,000', ['3 habitaciones', '2 baños', 'Terraza', 'Parqueo', 'Piscina']),
  b('Belleza', 'Brilla tú', 'Cuidado que se nota', 'Aura', 'aura.beauty', 'Pedir cita', 'Antes y después de un tratamiento', 'Sérum', '$22', '$30', ['Facial', 'Uñas', 'Cabello', 'Masaje', 'Cejas']),
  b('Viajes', 'Vámonos', 'Playa en oferta', 'Rumbo', 'rumbo.travel', 'Cotizar', 'Un video de la playa al atardecer', 'Fin de semana', '$199', '$260', ['Punta Cana', 'Samaná', 'Cancún', 'Madrid', 'Lima']),
  b('Música', 'Suena nuevo', 'Ya disponible', 'Onda', 'onda.music', 'Escuchar', 'Una portada animada para mi canción', 'Álbum', '$10', '$14', ['Sencillo', 'Álbum', 'En vivo', 'Remix', 'Acústico']),
  b('Tecnología', 'El futuro hoy', 'Más rápido que nunca', 'Nexo', 'nexo.tech', 'Comprar', 'Un anuncio para mis auriculares', 'Auriculares', '$79', '$119', ['Batería', 'Cámara', 'Pantalla', 'Memoria', 'Sonido']),
  b('Mascotas', 'Los consentidos', 'Baño y corte', 'Huellitas', 'huellitas.pet', 'Agendar', 'Un video de mi perro feliz', 'Alimento', '$25', '$32', ['Baño', 'Corte', 'Vacunas', 'Juguetes', 'Paseos']),
  b('Cafetería', 'Huele a café', 'Recién tostado', 'Grano', 'grano.cafe', 'Pedir ahora', 'Un anuncio del café de la mañana', 'Café en grano', '$12', '$16', ['Espresso', 'Latte', 'Frío', 'Moca', 'Té']),
  b('Eventos', 'Te esperamos', 'Cupos limitados', 'Encuentro', 'encuentro.live', 'Conseguir boleto', 'La invitación a mi evento', 'Entrada', '$15', '$25', ['Charlas', 'Talleres', 'Música', 'Comida', 'Premios']),
  b('Tienda en línea', 'Envío gratis', 'Solo esta semana', 'Cesta', 'cesta.store', 'Comprar', 'Un video con mis ofertas', 'Combo', '$35', '$50', ['Hogar', 'Cocina', 'Oficina', 'Juegos', 'Deporte']),
]

const l = (...lines: string[]) => lines.join('\n')
const kinds = (group: KitKind['group']) => KIT.filter((k) => k.group === group)
const face = (id: string) => FACES.find((f) => f[0] === id)![1]

type Content = Pick<Preset, 'text' | 'second' | 'value'>

function textFor(kind: string, x: Business): Content {
  const three = l(x.headline, x.line, x.brand)
  const one: Record<string, string> = {
    'tx-rotator': l('Ven por', ...x.items.slice(0, 3)),
    'tx-pan': `${x.headline} con ${x.brand}`,
    'tx-karaoke': `${x.line} en ${x.brand}`,
    'tx-wave': x.headline,
    'tx-underline': x.line,
    'tx-circled': l(x.line, x.headline),
    'tx-strike': l(`${x.price} de más`, `Solo ${x.price}`),
    'tx-number': 'clientes felices',
    'tx-outlinefill': x.brand,
    'tx-marquee': l(x.brand, x.line),
    'tx-bigsmall': l(x.brand, 'ahora', x.action, 'en', x.url),
  }
  return { text: one[kind] ?? three, ...(kind === 'tx-number' ? { value: 1200 + x.name.length * 700 } : {}) }
}

function screenFor(kind: string, x: Business): Content {
  const map: Record<string, Content> = {
    'sc-chat': { text: l(`HOLA, ¿QUÉ CREAMOS PARA ${x.brand.toUpperCase()}?`, x.prompt) },
    'sc-generate': { text: l(x.prompt, 'Generar', `¿${x.headline}?`) },
    'sc-picker': { text: '', second: l(...x.items, x.brand, x.name, x.product, x.line), value: 1 },
    'sc-generating': { text: l('Preparando…', '¡Listo!') },
    'sc-ladder': { text: x.headline },
    'sc-orbit': { text: x.brand },
    'sc-list': { text: x.name, second: l(...x.items) },
    'sc-social': { text: `${x.headline} en` },
    'sc-app': { text: x.url },
    'sc-cta': { text: l(x.brand, x.action, x.url) },
    'sc-home': { text: l('9:41', x.headline), second: l(x.line, `${x.brand}: ${x.action}`, x.items[0], x.items[1]) },
    'sc-dashboard': { text: `Resumen de ${x.brand}`, second: l(`Ventas|${x.price}0`, `${x.items[0]}|842`, 'Visitas|31200') },
    'sc-shop': { text: l(x.product, x.price, x.action) },
    'sc-profile': { text: l(`@${slug(x.brand).replace(/-/g, '')}`, x.line, 'Seguir'), value: 1200 + x.name.length * 2300 },
    'sc-music': { text: l(x.headline, x.brand) },
    'sc-map': { text: l(x.brand, x.line) },
    'sc-calendar': { text: l('Diciembre', x.action, '¡Listo!'), value: 5 + x.name.length },
    'sc-messages': { text: x.brand, second: l(`Hola, ¿tienen ${x.product.toLowerCase()}?`, `¡Sí! ${x.line}`, '¿Cuánto cuesta?', `${x.price}, y te lo apartamos`) },
    'sc-payment': { text: l(x.price, 'Pagar ahora', '¡Pago recibido!') },
    'sc-video': { text: l(x.headline, x.brand) },
    'sc-search': { text: x.product.toLowerCase(), second: l(`${x.product}|${x.price}`, `${x.items[0]}|${x.old}`, `${x.items[1]}|${x.price}`) },
    'sc-onboarding': { text: l(x.headline, x.line, x.action) },
    'sc-install': { text: l(x.brand, 'Instalar', 'Abrir') },
    'sc-pricing': { text: `Planes de ${x.brand}`, second: l('Básico|$0', `Plus|${x.price}`, `Total|${x.old}`) },
    'sc-testimonials': { text: '', second: l(`${x.headline}, genial|Ana`, `${x.line}|Luis`, `Volveré a ${x.brand}|Marta`, 'Lo recomiendo|José') },
    'sc-tasks': { text: l('Por hacer', 'En marcha', 'Listo'), second: l(...x.items.slice(0, 4)) },
  }
  return map[kind]
}

/** Cada pantalla de cada negocio, con cuatro maneras de filmarla. */
const TAKES: [id: string, name: string, camera: string, back: string][] = [
  ['acerca', 'cámara que se acerca, luces borrosas', 'camara', 'luces'],
  ['recorre', 'cámara que recorre, tu foto borrosa', 'paneo', 'foto'],
  ['golpe', 'zoom a un detalle, color', 'punto', 'color'],
  ['rodea', 'cámara que rodea', 'orbita', ''],
]
const filmed = (): Preset[] =>
  BUSINESSES.flatMap((x) =>
    kinds('Pantallas').flatMap((k) => {
      const content = screenFor(k.kind, x)
      return content
        ? TAKES.map(([id, name, camera, back]): Preset => ({ id: `m-${k.kind}-${slug(x.name)}-${id}`, name: `${k.name} · ${name}`, family: x.name, kind: k.kind, design: '', camera, back, ...content }))
        : []
    }),
  )

function morphFor(kind: string, x: Business): Content {
  const map: Record<string, Content> = {
    'mf-pill': { text: l(x.action, x.line) },
    'mf-search': { text: x.prompt.toLowerCase() },
    'mf-loader': { text: l(x.action, '¡Hecho!') },
    'mf-logo': { text: x.brand },
    'mf-shapes': { text: l(...x.items) },
    'mf-blob': { text: l(x.headline, x.line, x.brand) },
    'mf-chart': { text: x.name.toLowerCase(), second: '24,41,36,68,82' },
    'mf-notify': { text: l(x.headline, x.url) },
    'mf-fab': { text: l(...x.items.slice(0, 4)) },
    'mf-full': { text: x.headline },
    'mf-like': { text: '', value: 900 + x.brand.length * 640 },
    'mf-split': { text: l(...x.items.slice(0, 3)) },
    'mf-grid': { text: '' },
    'mf-resize': { text: l(x.brand, x.line, x.action, x.headline) },
    'mf-dots': { text: l(x.brand.toUpperCase(), x.action.toUpperCase().split(' ')[0]) },
  }
  return map[kind]
}

function clickFor(kind: string, x: Business): Content | null {
  const map: Record<string, Content> = {
    'cl-button': { text: l(x.action, '¡Listo!') },
    'cl-menu': { text: x.name, second: l(...x.items.slice(0, 4)) },
    'cl-check': { text: '', second: l(...x.items.slice(0, 4)) },
    'cl-hover': { text: '', second: l(...x.items.slice(0, 3)) },
    'cl-scroll': { text: '', second: l(...x.items, x.product) },
    'cl-multi': { text: '', second: l(...x.items.slice(0, 4)) },
    'cl-toggle': { text: x.line },
    'cl-slider': { text: x.items[0] },
    'cl-select': { text: `${x.headline}: ${x.line.toLowerCase()}` },
    'cl-drag': { text: x.action },
  }
  return map[kind] ?? null
}

function productFor(k: KitKind, x: Business): Content {
  const [a, c, d, e] = x.items
  const second: Record<string, string> = {
    'prod-card': l(x.price, x.action, '¡Añadido!'),
    'prod-sale': l(x.price, x.old, 'OFERTA'),
    'prod-row': l(`${a}|${x.price}`, `${c}|${x.old}`, `${d}|${x.price}`),
    'prod-spec': l(a, c, d, e),
    'prod-cart': l('Añadido al carrito', x.price),
    'prod-versus': l(`${a}|${x.price}`, `${c}|${x.old}`),
    'prod-colors': l(x.price, a, c, d, e),
    'prod-hero': l('Nuevo', x.price, x.action),
    'prod-deal': l(x.price, `${x.brand.toUpperCase().replace(/\s+/g, '')}20`),
    'prod-flashsale': l('2x1', x.line),
    'prod-pricetag': l(x.price, x.old),
    'prod-menu': l(`${a}|${x.price}`, `${c}|${x.old}`, `${d}|${x.price}`, `${e}|${x.old}`),
    'prod-bundle': l('Lleva 3, paga 2', x.price),
    'prod-reviewphoto': l(`${x.headline}: volveré seguro.`, `Cliente de ${x.brand}`),
    'prod-size': l('S', 'M', 'L', 'XL'),
    'prod-turntable': l(x.price, x.action),
    'prod-hotspots': l(a, c, d, e),
    'prod-countdown': l(x.price, x.old, 'La oferta termina en'),
    'prod-gift': l(x.price, x.line),
    'prod-rating': l(`«${x.headline}, lo recomiendo»`, `Cliente de ${x.brand}`),
    'prod-lookbook': l(`${a}|${x.price}`, `${c}|${x.old}`, `${d}|${x.price}`),
    'prod-banner': l('-40%', x.action),
    'prod-slider': l('Antes', 'Después'),
  }
  return { text: k.kind === 'prod-versus' ? '' : x.product, second: second[k.kind] ?? k.second, ...(k.value !== undefined ? { value: k.value } : {}) }
}

/** Acento, panel y tinta de cada juego de colores. */
const PALETTES: [id: string, name: string, colors: string[]][] = [
  ['lima', 'Lima', ['#c6f432', '#ffffff', '#111312']],
  ['azul', 'Azul', ['#2f80ed', '#ffffff', '#0d1f3c']],
  ['coral', 'Coral', ['#ff6b4a', '#fff7f2', '#3a1409']],
  ['violeta', 'Violeta', ['#9b6bff', '#ffffff', '#1e1140']],
]
const CURTAIN_COLORS: [string, string[]][] = [
  ['Lima', ['#c6f432', '#ffffff', '#111312']], ['Azul', ['#2f80ed', '#ffffff', '#08142b']], ['Coral', ['#ff6b4a', '#ffffff', '#2a0f08']],
  ['Violeta', ['#9b6bff', '#ffffff', '#170d2a']], ['Rosa', ['#ff5fa2', '#ffffff', '#2a0b1a']], ['Menta', ['#3fe0b0', '#ffffff', '#04211b']],
  ['Ámbar', ['#ffc247', '#ffffff', '#2b1d02']], ['Rojo', ['#ff3b3b', '#ffffff', '#240606']], ['Negro', ['#111312', '#ffffff', '#c6f432']],
  ['Blanco', ['#ffffff', '#111312', '#2f80ed']],
]

const slug = (value: string) => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-')

function textPresets(): Preset[] {
  return kinds('Textos').flatMap((k) =>
    LOOKS.flatMap(([look, lookName]) =>
      FACES.slice(0, 8).map(([font]): Preset => ({
        id: `m-${k.kind}-${look || 'limpio'}-${font || 'dm'}`,
        name: `${k.name} · ${face(font)}`,
        family: lookName,
        kind: k.kind,
        design: look,
        font,
        text: k.text,
        ...(k.value !== undefined ? { value: k.value } : {}),
        ...(k.second !== undefined ? { second: k.second } : {}),
      })),
    ),
  )
}

/** Los textos de cada negocio, con las mismas animaciones. */
function textByBusiness(): Preset[] {
  return BUSINESSES.flatMap((x) =>
    kinds('Textos').map((k): Preset => ({ id: `m-${k.kind}-${slug(x.name)}`, name: `${k.name} · ${x.name}`, family: `Para: ${x.name}`, kind: k.kind, design: '', ...textFor(k.kind, x) })),
  )
}

function themed(group: KitKind['group'], content: (kind: string, x: Business) => Content | null, fonts: string[]): Preset[] {
  return BUSINESSES.flatMap((x) =>
    kinds(group).flatMap((k) => {
      const made = content(k.kind, x)
      if (!made) return []
      return fonts.map((font): Preset => ({
        id: `m-${k.kind}-${slug(x.name)}-${font || 'dm'}`,
        name: font ? `${k.name} · ${face(font)}` : k.name,
        family: x.name,
        kind: k.kind,
        design: '',
        font,
        ...made,
      }))
    }),
  )
}

const curtainPresets = (): Preset[] =>
  CURTAIN_COLORS.flatMap(([name, colors]) =>
    kinds('Cortinas').map((k): Preset => ({ id: `m-${k.kind}-${slug(name)}`, name: `${k.name} · ${name}`, family: name, kind: k.kind, design: '', text: k.text, colors, ...(k.icon ? { icon: k.icon } : {}) })),
  )

const productPresets = (): Preset[] =>
  BUSINESSES.flatMap((x) =>
    kinds('Productos').flatMap((k) =>
      PALETTES.map(([id, name, colors]): Preset => ({ id: `m-${k.kind}-${slug(x.name)}-${id}`, name: `${k.name} · ${name}`, family: x.name, kind: k.kind, design: '', colors, ...productFor(k, x) })),
    ),
  )

/** Cada carrusel con el título de cada negocio y un marco distinto. */
const carouselPresets = (): Preset[] =>
  BUSINESSES.flatMap((x, n) =>
    kinds('Carruseles').map((k, i): Preset => {
      const frames = ['', 'blanco', 'color', 'doble', 'neon', 'cristal', 'sombra', 'negro', 'capsula']
      const design = k.glass ? '' : frames[(i + n) % frames.length]
      return {
        id: `m-${k.kind}-${slug(x.name)}`,
        name: `${k.name} · ${x.name}`,
        family: x.name,
        kind: k.kind,
        design,
        text: x.headline,
        // Los que usan el segundo texto para otra cosa conservan el suyo.
        second: k.kind === 'car-compare' ? 'Antes\nDespués' : k.second ? k.second : l(...x.items),
      }
    }),
  )

const made = new Map<string, Preset[]>()
/** Recorridos hechos: nombre y lugares. */
const TRIPS: [name: string, places: string[]][] = [
  ['Costa este dominicana', ['Santo Domingo', 'La Romana', 'Higuey', 'Punta Cana']],
  ['Norte dominicano', ['Santo Domingo', 'La Vega', 'Santiago de los Caballeros', 'Puerto Plata']],
  ['Sur dominicano', ['Santo Domingo', 'Barahona']],
  ['Cibao', ['Santiago de los Caballeros', 'Jarabacoa', 'La Vega', 'San Francisco de Macoris', 'Samana']],
  ['Caribe', ['Santo Domingo', 'San Juan', 'La Habana', 'Kingston', 'Cancun']],
  ['Centroamérica', ['Guatemala', 'San Salvador', 'Tegucigalpa', 'Managua', 'San Jose', 'Panama']],
  ['México', ['Ciudad de Mexico', 'Guadalajara', 'Monterrey', 'Cancun']],
  ['Costa este de EE. UU.', ['Miami', 'Orlando', 'Washington', 'Nueva York', 'Boston']],
  ['Costa oeste de EE. UU.', ['San Francisco', 'Las Vegas', 'Los Angeles']],
  ['Andes', ['Bogota', 'Quito', 'Lima', 'Cusco', 'La Paz']],
  ['Cono sur', ['Santiago', 'Cordoba', 'Buenos Aires', 'Montevideo', 'Asuncion']],
  ['Brasil', ['Sao Paulo', 'Rio de Janeiro', 'Brasilia']],
  ['Colombia', ['Bogota', 'Medellin', 'Cartagena', 'Cali']],
  ['España', ['Madrid', 'Barcelona', 'Valencia', 'Sevilla', 'Malaga']],
  ['Europa clásica', ['Londres', 'Paris', 'Bruselas', 'Amsterdam', 'Berlin']],
  ['Italia', ['Milan', 'Venecia', 'Roma']],
  ['Mediterráneo', ['Barcelona', 'Roma', 'Atenas', 'Estambul']],
  ['Nórdicos', ['Copenhague', 'Oslo', 'Estocolmo', 'Helsinki']],
  ['Oriente', ['Dubai', 'Delhi', 'Bangkok', 'Singapur']],
  ['Asia del este', ['Pekin', 'Shanghai', 'Seul', 'Tokio']],
  ['Vuelta al mundo', ['Santo Domingo', 'Londres', 'Dubai', 'Tokio', 'Los Angeles', 'Nueva York']],
]

/** Cada país en tres maneras y cada color; recorridos hechos; y planos de calles distintos. */
function mapPresets(): Preset[] {
  const list: Preset[] = []
  const made = (id: string, family: string, kind: string, name: string, colors: string[], extra: Partial<Preset>): Preset => ({
    id: `m-map-${id}`,
    family,
    kind,
    name,
    design: '',
    colors,
    text: '',
    ...extra,
  })
  for (const [kind, family] of [['map-country', 'Países'], ['map-globe', 'Globos'], ['map-shape', 'Siluetas']] as const)
    for (const [theme, themeName, colors] of MAP_THEMES)
      for (const code of COUNTRY_CODES) {
        const name = countryName(code)
        list.push(made(`${kind}-${code}-${theme}`, family, kind, `${name} · ${themeName}`, colors, { text: name, second: '' }))
      }
  for (const [kind, how, family] of [['map-route', 'ruta', 'Recorridos'], ['map-flight', 'vuelos', 'Recorridos'], ['map-tour', 'viaje', 'Recorridos'], ['map-pins', 'chinchetas', 'Recorridos']] as const)
    for (const [i, [trip, places]] of TRIPS.entries())
      for (const [theme, themeName, colors] of MAP_THEMES)
        list.push(made(`${kind}-${i}-${theme}`, family, kind, `${trip}: ${how} · ${themeName}`, colors, { text: trip, second: places.join('\n') }))
  // Digitales, holográficos y con tramas.
  for (const [style, styleName] of MAP_STYLES.slice(1)) {
    const family = style === 'digital' ? 'Digitales' : style === 'holograma' ? 'Holográficos' : 'Con patrones'
    for (const [theme, themeName, colors] of MAP_THEMES.filter(([id]) => ['noche', 'oceano', 'neon', 'gris'].includes(id)))
      for (const code of COUNTRY_CODES.filter((_, i) => family !== 'Con patrones' || i < 60)) {
        const name = countryName(code)
        list.push(made(`s-${style}-${code}-${theme}`, family, 'map-country', `${name} · ${styleName} · ${themeName}`, colors, { text: name, second: '', design: style }))
      }
    for (const kind of ['map-globe', 'map-dots', 'map-route', 'map-flight', 'map-values', 'map-city'])
      list.push(made(`s-${style}-${kind}`, family, kind, `${KIT.find((k) => k.kind === kind)!.name} · ${styleName}`, MAP_THEMES[0][2], { text: KIT.find((k) => k.kind === kind)!.text, design: style }))
  }
  for (const kind of ['map-city', 'map-nearby', 'map-delivery', 'map-radar', 'map-store'])
    for (const [theme, themeName, colors] of MAP_THEMES)
      for (let seed = 1; seed <= 24; seed++) {
        const found = KIT.find((k) => k.kind === kind)!
        list.push(made(`${kind}-${seed}-${theme}`, 'Calles', kind, `${found.name} ${seed} · ${themeName}`, colors, { text: found.text, value: seed }))
      }
  return list
}

/** Los diseños que cuentan una sola cosa: cada aplicación con sus mensajes en cada estilo. */
const SINGLE = ['nt-banner', 'nt-toast', 'nt-island', 'nt-chat', 'nt-typing', 'nt-like', 'nt-follow', 'nt-reminder']

function noticePresets(): Preset[] {
  return APPS.flatMap((app) =>
    SINGLE.flatMap((kind) => {
      const design = KIT.find((k) => k.kind === kind)!
      return app.samples.flatMap(([who, what], n) =>
        SKINS.map(([skin, skinName]): Preset => ({
          id: `m-${kind}-${app.id}-${n}-${skin}`,
          family: app.name,
          kind,
          app: app.id,
          design: skin,
          name: `${app.name} · ${design.name} · ${who} ${n + 1} · ${skinName}`,
          text: `${who}\n${what}`,
        })),
      )
    }),
  )
}

/** Cada efecto en cada pintura y color. */
function effectPresets(): Preset[] {
  return KIT.filter((k) => k.group === 'Efectos de texto').flatMap((k) =>
    TEXT_PAINTS.flatMap(([paint, paintName]) =>
      GLOW_THEMES.map(([theme, themeName, colors]): Preset => ({
        id: `m-${k.kind}-${paint}-${theme}`,
        family: paintName,
        kind: k.kind,
        design: paint,
        name: `${k.name} · ${paintName} · ${themeName}`,
        colors,
        text: k.text,
      })),
    ),
  )
}

/** Cada tarjeta, chat y calendario en cada color. */
function colored(group: string, themes: [string, string, string[]][]): Preset[] {
  return KIT.filter((k) => k.group === group).flatMap((k) =>
    themes.map(([theme, themeName, colors]): Preset => ({
      id: `m-${k.kind}-${theme}`,
      family: themeName,
      kind: k.kind,
      design: k.style ?? '',
      name: `${k.name} · ${themeName}`,
      colors,
      text: k.text,
      ...(k.second !== undefined ? { second: k.second } : {}),
      ...(k.value !== undefined ? { value: k.value } : {}),
    })),
  )
}

const builders: Record<string, () => Preset[]> = {
  Datos: dataPresets,
  'Rótulos': lowerPresets,
  Elementos: elementColorPresets,
  Escenas: scenePresets,
  'Efectos de texto': effectPresets,
  'Tarjetas con brillo': () => colored('Tarjetas con brillo', GLOW_THEMES),
  Mensajes: () => colored('Mensajes', CHAT_THEMES),
  Calendario: () => colored('Calendario', CALENDAR_THEMES),
  Notificaciones: noticePresets,
  Mapas: mapPresets,
  Textos: () => [...textByBusiness(), ...textPresets()],
  Pantallas: () => [...filmed(), ...themed('Pantallas', screenFor, ['', 'impact', 'black', 'georgia'])],
  Transforman: () => themed('Transforman', morphFor, ['', 'impact', 'black', 'trebuchet']),
  Clics: () => themed('Clics', clickFor, ['']),
  Cortinas: curtainPresets,
  Productos: productPresets,
  Carruseles: carouselPresets,
}

/** Las piezas listas de un grupo; se crean la primera vez que se miran. */
export function motionPresets(group: string): Preset[] {
  let list = made.get(group)
  if (!list) {
    list = builders[group]?.() ?? []
    made.set(group, list)
  }
  return list
}

export const MOTION_PRESET_GROUPS = Object.keys(builders)
