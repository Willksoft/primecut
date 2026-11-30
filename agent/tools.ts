/**
 * Las órdenes, una sola vez: el servidor MCP las ofrece como herramientas y la consola como
 * comandos. Cada una recibe un objeto con sus datos y devuelve algo que se puede escribir en JSON.
 */
import * as core from './core.ts'

type Schema = Record<string, unknown>
export interface Tool {
  name: string
  description: string
  properties: Record<string, Schema>
  required?: string[]
  run: (args: any) => unknown
}

const string = (description: string) => ({ type: 'string', description })
const number = (description: string) => ({ type: 'number', description })
const boolean = (description: string) => ({ type: 'boolean', description })
const list = (description: string) => ({ type: 'array', items: { type: 'string' }, description })

const project = string('Ruta del archivo .primecut')
const layer = number('Número de capa, como lo da primecut_ver (empieza en 1)')

const CHANGE: Record<string, Schema> = {
  en: number('Segundo en que entra'),
  segundos: number('Cuánto dura'),
  pista: number('Pista: 1 a 16 por encima del video; -1 a -16 para sonido'),
  texto: string('Texto principal'),
  segundoTexto: string('Segundo texto; las líneas se separan con salto de línea (ver primecut_pieza)'),
  colores: list('Colores #rrggbb, en el orden de la pieza'),
  x: number('Centro horizontal, 0 a 1'),
  y: number('Centro vertical, 0 a 1'),
  tamano: number('Escala de la pieza (1 = como viene); en un texto, alto de letra de 0 a 1'),
  velocidad: number('Velocidad de la animación (1 = normal)'),
  valor: number('El número que pide la pieza, si lo tiene'),
  fotos: list('Rutas de fotos para la pieza'),
  logo: string('Ruta de tu logo (SVG, PNG, WebP, AVIF, JPG); vacío lo quita'),
  colorLogo: string('Pintar el logo de este color #rrggbb; vacío lo deja como es'),
  app: string('App de un aviso (ver primecut_catalogo con apps)'),
  opacidad: number('0 a 1'),
  filtro: string('Nombre de un filtro o LUT; vacío lo quita'),
  efectos: list('Nombres de efectos'),
  volumen: number('0 a 2'),
}

/** Los nombres en español pasan a los del núcleo. */
const change = (a: any): core.Change => {
  const out: core.Change = {
    at: a.en, seconds: a.segundos, lane: a.pista, text: a.texto, second: a.segundoTexto, colors: a.colores, x: a.x, y: a.y,
    size: a.tamano, speed: a.velocidad, value: a.valor, images: a.fotos, logo: a.logo, logoColor: a.colorLogo, app: a.app,
    opacity: a.opacidad, filter: a.filtro, effects: a.efectos, volume: a.volumen,
  }
  return Object.fromEntries(Object.entries(out).filter(([, v]) => v !== undefined))
}

const edit = <T>(path: string, work: (s: core.Session) => T): T & { proyecto: ReturnType<typeof core.describe> } => {
  const s = core.load(path)
  const result = work(s)
  core.save(s)
  return { ...(result as T), proyecto: core.describe(s) }
}

export const TOOLS: Tool[] = [
  {
    name: 'primecut_catalogo',
    description:
      'Busca en el catálogo de Prime Cut Pro: piezas animadas (por palabras y grupo), grupos, estilos de texto, apps de avisos, filtros y efectos, y sonidos de la biblioteca del usuario. Úsalo antes de añadir nada para no inventar nombres.',
    properties: {
      que: { type: 'string', enum: ['piezas', 'grupos', 'estilos', 'apps', 'filtros', 'sonidos'], description: 'Qué listar (por defecto, piezas)' },
      buscar: string('Palabras a buscar'),
      grupo: string('Solo un grupo de piezas, p. ej. Cristal o Notificaciones'),
      limite: number('Máximo de resultados (60)'),
    },
    run: (a) => {
      const limit = a.limite ?? 60
      if (a.que === 'grupos') return core.groups()
      if (a.que === 'estilos') return core.textStyles()
      if (a.que === 'apps') return core.notificationApps()
      if (a.que === 'filtros') return core.looks(a.buscar ?? '', limit)
      if (a.que === 'sonidos') return core.sounds().filter((s) => !a.buscar || `${s.carpeta} ${s.nombre}`.toLowerCase().includes(String(a.buscar).toLowerCase())).slice(0, limit)
      return core.catalog(a.buscar ?? '', a.grupo ?? '', limit)
    },
  },
  {
    name: 'primecut_pieza',
    description: 'Detalle de una pieza: textos por defecto, qué es el segundo texto, colores, duración y si admite logo o fotos.',
    properties: { tipo: string('Tipo de la pieza, p. ej. nt-stack') },
    required: ['tipo'],
    run: (a) => core.pieceInfo(a.tipo),
  },
  {
    name: 'primecut_plantillas',
    description: 'Lista los proyectos listos para usar (plantillas) con su id, formato y duración.',
    properties: {},
    run: () => core.readyProjects(),
  },
  {
    name: 'primecut_nuevo',
    description: 'Crea un proyecto vacío (.primecut) con un lienzo negro.',
    properties: {
      proyecto: project,
      nombre: string('Nombre del proyecto'),
      formato: { type: 'string', enum: ['16:9', '9:16', '1:1', '4:5'], description: 'Proporción (16:9)' },
      segundos: number('Duración inicial (10)'),
      sobrescribir: boolean('Permitir reemplazar un archivo que ya existe'),
    },
    required: ['proyecto'],
    run: (a) => core.describe(core.newProject(a.proyecto, { name: a.nombre, format: a.formato, seconds: a.segundos, overwrite: a.sobrescribir })),
  },
  {
    name: 'primecut_desde_plantilla',
    description: 'Crea un proyecto a partir de uno listo, con todas sus piezas y su audio si está en la biblioteca.',
    properties: { id: string('Id del proyecto listo (ver primecut_plantillas)'), proyecto: project, nombre: string('Nombre'), fotos: list('Fotos propias'), sobrescribir: boolean('Permitir reemplazar') },
    required: ['id', 'proyecto'],
    run: (a) => {
      const made = core.fromTemplate(a.id, a.proyecto, { name: a.nombre, photos: a.fotos, overwrite: a.sobrescribir })
      return { ...core.describe(made.session), audiosQueFaltan: made.sinAudio }
    },
  },
  {
    name: 'primecut_ver',
    description: 'Resume un proyecto: pista principal, capas numeradas con sus textos y archivos que faltan.',
    properties: { proyecto: project },
    required: ['proyecto'],
    run: (a) => core.describe(core.load(a.proyecto)),
  },
  {
    name: 'primecut_agregar_pieza',
    description: 'Añade una pieza animada del catálogo (con su sonido, si tiene uno en la biblioteca).',
    properties: { proyecto: project, tipo: string('Tipo de pieza'), ...CHANGE, sonido: boolean('Poner su sonido (sí por defecto)') },
    required: ['proyecto', 'tipo'],
    run: (a) => edit(a.proyecto, (s) => core.addPiece(s, a.tipo, { ...change(a), sound: a.sonido })),
  },
  {
    name: 'primecut_agregar_texto',
    description: 'Añade un texto con uno de los estilos de la aplicación.',
    properties: { proyecto: project, estilo: string('Id del estilo (title)'), ...CHANGE },
    required: ['proyecto', 'texto'],
    run: (a) => edit(a.proyecto, (s) => core.addText(s, a.texto, { ...change(a), style: a.estilo })),
  },
  {
    name: 'primecut_agregar_medio',
    description: 'Añade un video, foto o sonido del equipo: a la pista principal, encima o en audio.',
    properties: {
      proyecto: project,
      archivo: string('Ruta del archivo'),
      donde: { type: 'string', enum: ['principal', 'encima', 'audio'], description: 'Por defecto: audio si es sonido; si no, encima' },
      en: number('Segundo en que entra (no aplica a la principal)'),
      segundos: number('Cuánto usar'),
      volumen: number('0 a 2'),
    },
    required: ['proyecto', 'archivo'],
    run: (a) => edit(a.proyecto, (s) => core.addMedia(s, a.archivo, { at: a.en, seconds: a.segundos, track: a.donde, volume: a.volumen })),
  },
  {
    name: 'primecut_cambiar',
    description: 'Cambia una capa: tiempos, textos, colores, posición, logo, fotos, filtro o efectos.',
    properties: { proyecto: project, capa: layer, ...CHANGE },
    required: ['proyecto', 'capa'],
    run: (a) => edit(a.proyecto, (s) => (core.updateLayer(s, a.capa, change(a)), {})),
  },
  {
    name: 'primecut_quitar',
    description: 'Quita una capa (y el sonido atado a ella).',
    properties: { proyecto: project, capa: layer },
    required: ['proyecto', 'capa'],
    run: (a) => edit(a.proyecto, (s) => (core.removeLayer(s, a.capa), {})),
  },
  {
    name: 'primecut_logo',
    description: 'Pone tu logo en todas las piezas del proyecto que enseñan una marca.',
    properties: { proyecto: project, logo: string('Ruta del logo'), colorLogo: string('Color #rrggbb para pintarlo') },
    required: ['proyecto', 'logo'],
    run: (a) =>
      edit(a.proyecto, (s) => ({ piezasCambiadas: core.setLogo(s, a.logo, a.colorLogo) })),
  },
  {
    name: 'primecut_duracion',
    description: 'Cambia cuánto dura el proyecto (el lienzo).',
    properties: { proyecto: project, segundos: number('Duración total') },
    required: ['proyecto', 'segundos'],
    run: (a) => edit(a.proyecto, (s) => (core.setDuration(s, a.segundos), {})),
  },
  {
    name: 'primecut_abrir',
    description: 'Abre el proyecto en la aplicación Prime Cut Pro (se abre una copia en «Tus proyectos»). Ahí se ve y se exporta el video.',
    properties: { proyecto: project },
    required: ['proyecto'],
    run: (a) => core.openInApp(a.proyecto),
  },
]

/** Comprueba lo básico de lo que llega antes de ejecutar. */
export function call(name: string, args: Record<string, unknown> = {}): unknown {
  const tool = TOOLS.find((t) => t.name === name)
  if (!tool) throw new core.UsageError(`No existe la orden «${name}».`)
  for (const key of Object.keys(args))
    if (!(key in tool.properties)) throw new core.UsageError(`«${name}» no tiene el dato «${key}».`)
  for (const key of tool.required ?? [])
    if (args[key] === undefined || args[key] === '') throw new core.UsageError(`Falta «${key}».`)
  for (const [key, value] of Object.entries(args)) {
    const type = tool.properties[key].type
    const ok = value === undefined || (type === 'array' ? Array.isArray(value) && value.every((v) => typeof v === 'string') : type === 'number' ? Number.isFinite(value) : typeof value === type)
    if (!ok) throw new core.UsageError(`«${key}» tiene que ser de tipo ${type}.`)
  }
  return tool.run(args)
}
