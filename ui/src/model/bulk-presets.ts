/**
 * Miles de datos, rótulos, elementos y escenas listos: cada animación con muchos temas de
 * contenido y de color. Se retocan igual que cualquier pieza.
 */
import { ACCENTS, ELEMENTS, palette, THEMES } from './elements.ts'
import { KIT } from './kit.ts'
import type { Preset } from './presets.ts'

const l = (...lines: string[]) => lines.join('\n')

/** Colores de datos y rótulos: acento, panel y tinta. */
export const BOLD_THEMES: [id: string, name: string, colors: [string, string, string]][] = [
  ['lima', 'Lima', ['#c6f432', '#ffffff', '#111312']],
  ['azul', 'Azul', ['#0a84ff', '#ffffff', '#0b1426']],
  ['rosa', 'Rosa', ['#ff3d81', '#ffffff', '#2a0614']],
  ['naranja', 'Naranja', ['#ff7a45', '#fff6ee', '#2a1204']],
  ['violeta', 'Violeta', ['#8b5cf6', '#f6f2ff', '#180d33']],
  ['noche', 'Noche', ['#37e8de', '#14202e', '#ffffff']],
  ['negro', 'Negro y oro', ['#ffd76a', '#141416', '#ffffff']],
  ['rojo', 'Rojo', ['#ff3b30', '#1b1b1f', '#ffffff']],
]

/** [tema, título, nombres de lo que se mide]. */
const TOPICS: [id: string, title: string, labels: string][] = [
  ['ventas', 'Ventas por mes', 'Ene Feb Mar Abr May Jun'],
  ['redes', 'Seguidores por red', 'Instagram TikTok YouTube Facebook X Otras'],
  ['trafico', 'De dónde vienen', 'Búsqueda Redes Directo Anuncios Correo Otros'],
  ['productos', 'Lo más vendido', 'Camisas Gorras Bolsos Zapatos Relojes Gafas'],
  ['platos', 'Platos favoritos', 'Pizza Tacos Pasta Parrilla Ensalada Postre'],
  ['bebidas', 'Lo que más piden', 'Café Jugos Batidas Té Agua Refrescos'],
  ['paises', 'Ventas por país', 'RD México Colombia España Perú Chile'],
  ['ciudades', 'Clientes por ciudad', 'Capital Santiago Romana Higüey Vega Samaná'],
  ['edades', 'Edad del público', '13-17 18-24 25-34 35-44 45-54 55+'],
  ['dias', 'Mejor día', 'Lun Mar Mié Jue Vie Sáb'],
  ['horas', 'A qué hora compran', '8h 11h 14h 17h 20h 23h'],
  ['cursos', 'Cursos más tomados', 'Diseño Video Ventas Inglés Código Foto'],
  ['gym', 'Clases con más gente', 'Pesas Cardio Yoga Boxeo Baile Nado'],
  ['viajes', 'Destinos preferidos', 'Playa Montaña Ciudad Crucero Campo Nieve'],
  ['musica', 'Géneros más oídos', 'Bachata Merengue Urbano Pop Rock Salsa'],
  ['gastos', 'En qué se gasta', 'Renta Comida Luz Transporte Equipo Otros'],
  ['ahorro', 'Cómo va el ahorro', 'Ene Mar May Jul Sep Nov'],
  ['app', 'Descargas', 'Sem1 Sem2 Sem3 Sem4 Sem5 Sem6'],
  ['soporte', 'Motivos de consulta', 'Envíos Pagos Cambios Tallas Cuenta Otros'],
  ['encuesta', '¿Qué prefieres?', 'Precio Calidad Rapidez Diseño Trato Garantía'],
  ['equipo', 'Tareas por persona', 'Ana Luis Marta Pedro Sofi Juan'],
  ['proyectos', 'Avance de proyectos', 'Web App Marca Video Tienda Campaña'],
  ['inmuebles', 'Propiedades vendidas', 'Casas Aptos Villas Locales Solares Naves'],
  ['salud', 'Hábitos de la semana', 'Agua Sueño Pasos Ejercicio Fruta Lectura'],
]

/** Números que parecen de verdad, siempre los mismos para el mismo tema. */
const value = (topic: number, i: number) => 20 + Math.floor(Math.abs(Math.sin(topic * 12.9 + i * 4.7)) * 78)

function dataContent(kind: string, topic: number): { second?: string; value?: number } {
  const labels = TOPICS[topic][2].split(' ')
  const pairs = (n = 5) => l(...labels.slice(0, n).map((name, i) => `${name}|${value(topic, i)}`))
  const parts = (n: number, k: number) => l(...labels.slice(0, n).map((name, i) => `${name}|${Array.from({ length: k }, (_, j) => value(topic + j, i + j)).join(',')}`))
  switch (kind) {
    case 'data-race':
    case 'data-columns':
    case 'data-radar':
      return { second: pairs(kind === 'data-columns' || kind === 'data-radar' ? 6 : 5) }
    case 'data-donutlegend':
      return { second: pairs(4) }
    case 'data-lines':
      return { second: l(`Este año|${labels.map((_, i) => value(topic, i)).join(',')}`, `Año pasado|${labels.map((_, i) => Math.round(value(topic, i) * 0.7)).join(',')}`) }
    case 'data-stacked':
      return { second: parts(4, 3) }
    case 'data-people':
      return { second: `elige ${labels[0].toLowerCase()}`, value: value(topic, 1) }
    case 'data-delta':
      return { second: l(`+${value(topic, 2) / 2} %`, 'frente al mes pasado'), value: value(topic, 0) * 640 }
    case 'data-goal':
      return { second: l('10000', 'RD$'), value: value(topic, 3) * 100 }
    case 'data-funnel':
      return { second: l(`Visitas|${value(topic, 0) * 140}`, `Interesados|${value(topic, 1) * 52}`, `Carrito|${value(topic, 2) * 21}`, `Compras|${value(topic, 3) * 8}`) }
    case 'data-table':
      return { second: l('Opción|Valor|Estado', ...labels.slice(0, 3).map((name, i) => `${name}|${value(topic, i)}|Activo`)) }
    case 'data-ranking':
      return { second: l(...labels.slice(0, 5).map((name, i) => `${name}|${9800 - i * 1100 - value(topic, i)}`)) }
    case 'data-bigstats':
      return { second: l(`${value(topic, 0)} %|${labels[0]}`, `${value(topic, 1)} k|${labels[1]}`, `${value(topic, 2)}|${labels[2]}`) }
    case 'data-dotmap':
      return { second: l('Santo Domingo', 'Madrid', 'Bogotá', 'Nueva York') }
    case 'data-steps':
      return { second: l(...labels.slice(0, 3).map((name, i) => `${i + 1}|${name}`)) }
    case 'data-calendarmark':
      return { second: `Día de ${labels[topic % labels.length].toLowerCase()}`, value: (value(topic, 1) % 28) + 1 }
    default:
      return {}
  }
}

export function dataPresets(): Preset[] {
  const kinds = KIT.filter((k) => k.group === 'Datos')
  return BOLD_THEMES.flatMap(([theme, themeName, colors]) =>
    TOPICS.flatMap(([topic, title], t) =>
      kinds.map((k): Preset => ({
        id: `m-${k.kind}-${topic}-${theme}`,
        family: themeName,
        kind: k.kind,
        design: '',
        colors,
        name: `${title} · ${k.name} · ${themeName}`,
        text: k.kind === 'data-calendarmark' ? k.text : title,
        ...dataContent(k.kind, t),
      })),
    ),
  )
}

const PEOPLE =
  'Camila Peralta|Directora creativa;Rafael Guzmán|Fotógrafo;Yesenia Mejía|Productora;Marcos Jiménez|Editor de video;Paola Almonte|Diseñadora;' +
  'Andrés Féliz|Chef;Laura Reyes|Entrenadora;José Medina|Periodista;Sofía Castillo|Presentadora;Daniel Núñez|Ingeniero;Carolina Díaz|Doctora;' +
  'Luis Santana|Abogado;María Rosario|Maestra;Pedro Valdez|Arquitecto;Ana Batista|Psicóloga;Carlos Tejada|Emprendedor;Elena Cabrera|Nutricionista;' +
  'Miguel Ortiz|Músico;Valeria Cruz|Estilista;Héctor Polanco|Agente inmobiliario;Gabriela Soto|Veterinaria;Iván Brito|Piloto;' +
  'Natalia Vargas|Escritora;Óscar Lantigua|Barista;Rosa Inoa|Directora;Samuel Paulino|Programador;Tania Abreu|Ilustradora;Víctor Mateo|Locutor;' +
  'Wendy Acosta|Organizadora de eventos;Julio Rincón|Entrevistado'

const NEWS = ['Estreno hoy', 'Última hora', 'En directo', 'Nuevo episodio', 'Oferta especial', 'Hoy a las 8', 'No te lo pierdas', 'Cupos limitados', 'Ya disponible', 'Gran sorteo']
const PLACES = ['Zona Colonial', 'Punta Cana', 'Jarabacoa', 'Las Terrenas', 'Puerto Plata', 'Santiago', 'La Romana', 'Bayahibe', 'Constanza', 'Barahona']

function lowerContent(kind: string, i: number, name: string, role: string): { text: string; second?: string; value?: number } {
  const news = NEWS[i % NEWS.length]
  const place = PLACES[i % PLACES.length]
  const handle = `@${name.split(' ')[0].toLowerCase()}`
  switch (kind) {
    case 'low-split':
      return { text: `EPISODIO ${i + 1}`, second: role }
    case 'low-neon':
      return { text: news.toUpperCase(), second: `desde ${place}` }
    case 'low-ticker':
      return { text: 'AHORA', second: l(news, NEWS[(i + 3) % NEWS.length], NEWS[(i + 6) % NEWS.length]) }
    case 'low-score':
      return { text: news, second: l(`${place.slice(0, 5).toUpperCase()}|${i % 5}`, `VISITA|${(i + 2) % 4}`, `${40 + i}:00`) }
    case 'low-location':
      return { text: place, second: 'República Dominicana' }
    case 'low-corner':
      return { text: news.toUpperCase().slice(0, 14) }
    case 'low-breaking':
      return { text: news, second: `${name}: ${role.toLowerCase()}` }
    case 'low-handles':
      return { text: 'Sígueme', second: l(`camera|${handle}`, `video|${name}`, `globe|${handle.slice(1)}.com`) }
    case 'low-chapter':
      return { text: news, second: `Capítulo ${i + 1}`, value: i + 1 }
    case 'low-quote':
      return { text: ['Hecho es mejor que perfecto', 'Empieza hoy', 'Menos es más', 'Sigue creando', 'Cada día cuenta'][i % 5], second: name }
    case 'low-timer':
      return { text: 'Quedan', value: 10 + i * 5 }
    case 'low-tag':
      return { text: name, second: role.toUpperCase() }
    default:
      return { text: name, second: role }
  }
}

export function lowerPresets(): Preset[] {
  const kinds = KIT.filter((k) => k.group === 'Rótulos')
  const people = PEOPLE.split(';').map((p) => p.split('|'))
  return BOLD_THEMES.flatMap(([theme, themeName, colors]) =>
    people.flatMap(([name, role], i) =>
      kinds.map((k): Preset => {
        const content = lowerContent(k.kind, i, name, role)
        return {
          id: `m-${k.kind}-${i}-${theme}`,
          family: themeName,
          kind: k.kind,
          design: '',
          colors,
          name: `${content.text} · ${k.name} · ${themeName}`,
          ...content,
        }
      }),
    ),
  )
}

/** Los elementos animados, cada uno en cada color y cada tema. */
export function elementColorPresets(): Preset[] {
  return THEMES.flatMap((theme) =>
    ACCENTS.flatMap(([accent, accentName]) =>
      ELEMENTS.map((e): Preset => ({
        id: `m-el-${e.kind}-${accent.slice(1)}-${theme.id}`,
        family: `Animados ${theme.name.toLowerCase()}`,
        kind: e.kind,
        design: '',
        colors: palette(accent, theme.id),
        name: `${e.name} · ${accentName} · ${theme.name}`,
        text: e.text,
        ...(e.second !== undefined ? { second: e.second } : {}),
        ...(e.value !== undefined ? { value: e.value } : {}),
      })),
    ),
  )
}

const SCENE_COLORS: [id: string, name: string, accent: string, panel: string][] = [
  ['turquesa', 'Turquesa', '#37e8de', '#0a2c3a'], ['lima', 'Lima', '#c6f432', '#14200a'], ['violeta', 'Violeta', '#b794ff', '#1c0f3a'],
  ['rosa', 'Rosa', '#ff6fb0', '#2e0a1d'], ['naranja', 'Naranja', '#ffab5e', '#2e1606'], ['azul', 'Azul', '#6cb4ff', '#08183a'],
  ['verde', 'Verde', '#5df0a0', '#062418'], ['rojo', 'Rojo', '#ff6b61', '#2c0808'], ['oro', 'Oro', '#ffd76a', '#221a06'],
  ['gris', 'Gris', '#e4e7ee', '#14161b'], ['cian', 'Cian', '#6be4ff', '#062430'], ['magenta', 'Magenta', '#f66bff', '#26062a'],
]

/** [negocio, marca, frase, pregunta, tres cosas]. */
const SCENE_TOPICS: [id: string, name: string, brand: string, line: string, ask: string, items: string][] = [
  ['restaurante', 'Restaurante', 'La Brasa', 'Sabor al momento', '¿Hay mesa para hoy?', 'Reservas Menú Pedidos'],
  ['moda', 'Moda', 'Norte', 'Estrena estilo', '¿Tienen mi talla?', 'Camisas Calzado Bolsos'],
  ['gym', 'Gimnasio', 'Fuerza', 'Hoy empiezas', '¿Qué clase hay hoy?', 'Pesas Yoga Boxeo'],
  ['app', 'Aplicación', 'Fluye', 'Todo en un toque', '¿Qué tengo pendiente?', 'Tareas Notas Agenda'],
  ['curso', 'Curso', 'Aula Viva', 'A tu ritmo', '¿Cuándo empieza el curso?', 'Video Diseño Ventas'],
  ['casas', 'Inmobiliaria', 'Hogar Real', 'Tu casa te espera', '¿Puedo ver el apartamento?', 'Casas Aptos Villas'],
  ['belleza', 'Belleza', 'Aura', 'Brilla tú', '¿Hay cita el viernes?', 'Facial Uñas Cabello'],
  ['viajes', 'Viajes', 'Rumbo', 'Vámonos', '¿Cuánto cuesta el fin de semana?', 'Playa Montaña Ciudad'],
  ['musica', 'Música', 'Onda', 'Suena nuevo', '¿Cuándo sale el álbum?', 'Sencillo Álbum Gira'],
  ['tech', 'Tecnología', 'Nexo', 'El futuro hoy', '¿Cuánto dura la batería?', 'Audio Cámara Reloj'],
  ['mascotas', 'Mascotas', 'Huellitas', 'Los consentidos', '¿Bañan perros grandes?', 'Baño Corte Vacunas'],
  ['cafe', 'Cafetería', 'Grano', 'Recién tostado', '¿Abren temprano?', 'Espresso Latte Frío'],
  ['eventos', 'Eventos', 'Encuentro', 'Cupos limitados', '¿Quedan boletos?', 'Charlas Talleres Música'],
  ['tienda', 'Tienda', 'Cesta', 'Envío gratis', '¿Llega mañana?', 'Hogar Cocina Oficina'],
  ['salud', 'Clínica', 'Vital', 'Cuidamos de ti', '¿Aceptan mi seguro?', 'Consulta Análisis Citas'],
  ['banco', 'Finanzas', 'Cuenta Clara', 'Tu dinero en orden', '¿Cuánto gasté este mes?', 'Ahorro Gastos Metas'],
]

function sceneContent(kind: string, brand: string, line: string, ask: string, items: string[], name: string): { text: string; second?: string } {
  switch (kind) {
    case 'picker':
      return { text: `${brand}`, second: l(...items, 'Pedidos', 'Reservas', 'Soporte', 'Ventas', 'Horarios') }
    case 'form':
      return { text: `Nombre|Sitio web|Objetivo|Atrás|Crear`, second: l(brand, `https://${brand.toLowerCase().replace(/ /g, '')}.com`, line) }
    case 'chatcard':
      return { text: brand, second: l(`Asistente de ${name.toLowerCase()}`, '¡Hola! ¿Cómo te ayudo?') }
    case 'orb':
      return { text: `||${brand}` }
    case 'band':
      return { text: l(...items) }
    case 'chat':
      return { text: ask, second: l('¡Claro que sí!', '¿Quieres ver los detalles?') }
    case 'shine':
      return { text: line }
    case 'calendar':
      return { text: `Tienes una cita de ${name.toLowerCase()} a las 4.`, second: l('Lun 20|Mar 21|Mié 22|Jue 23|Vie 24', `${items[0]}|4:00-5:00pm`, `${items[1]}|5:00-6:00pm`, `${items[2]}|6:00-7:00pm`) }
    case 'wire':
      return { text: brand, second: l('Español', 'Habla cuando quieras', 'Enviar mensaje') }
    case 'timeline':
      return { text: ask, second: l(line, `Hoy, 4:31 PM|*${items[0]}`, `Hoy, 5:45 PM|*${items[1]}`, `Ayer, 6:20 PM|*${items[2]}`) }
    case 'pair':
      return { text: items[0], second: items[1] }
    case 'brand':
      return { text: brand, second: line }
    default:
      return { text: '' }
  }
}

const SCENES: [kind: string, name: string][] = [
  ['picker', 'Tarjetas con selección'], ['form', 'Formulario que se rellena'], ['chatcard', 'Tarjeta que saluda'], ['orb', 'Orbe con marca'],
  ['band', 'Franja de luz'], ['chat', 'Pregunta y respuesta'], ['shine', 'Frase luminosa'], ['calendar', 'Calendario con respuesta'],
  ['wire', 'Mundo que se vuelve tarjeta'], ['timeline', 'Lista de avisos'], ['pair', 'Dos piezas que se conectan'], ['brand', 'Cierre de marca'],
]

export function scenePresets(): Preset[] {
  return SCENE_COLORS.flatMap(([color, colorName, accent, panel]) =>
    SCENE_TOPICS.flatMap(([topic, name, brand, line, ask, items]) =>
      SCENES.map(([kind, scene]): Preset => ({
        id: `m-esc-${kind}-${topic}-${color}`,
        family: colorName,
        kind,
        design: '',
        colors: [accent, panel, '#ffffff'],
        name: `${name} · ${scene} · ${colorName}`,
        ...sceneContent(kind, brand, line, ask, items.split(' '), name),
      })),
    ),
  )
}
