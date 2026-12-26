/**
 * Las órdenes, una sola vez: el servidor MCP las ofrece como herramientas y la consola como
 * comandos. Cada una recibe un objeto con sus datos y devuelve algo que se puede escribir en JSON.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import * as core from './core.ts'
import { followUp, protect } from './pendiente.ts'
import { fail, str, num, optStr, optNum, optBool, optStrings, optNumbers, optOneOf, optNumOrStr, optObjects, objects_, mixedOrObjects, optRecord, string, number, boolean, list, numbers, objects, project, layerRefs, INSIDE, edit, type Args, type Schema, type Tool } from './toolkit.ts'
import { layerRef } from './lenient.ts'
import { filmedScreen, NOTA_PANTALLA } from './pantalla.ts'
export type { Args, Tool } from './toolkit.ts'
import * as mine from './biblioteca.ts'
import * as plugins from './plugins.ts'
import * as letras from './tools-letras.ts'
import { analyze } from './reference.ts'
import { isModelName } from '../ui/src/model/model3d.ts'
import { applyLayers, fotosDePieza, materialFrom, specOf, vocabulary, insideOf } from './layers.ts'
import * as live from './live.ts'
import type { Item } from '../ui/src/model/connected.ts'
import { point } from '../ui/src/model/ramp.ts'
import { resolveTool, tidy } from './lenient.ts'
import { variants } from './variants.ts'
import * as paquete from './paquete.ts'
import * as intercambio from './intercambio.ts'
import * as remoteSounds from './remoteSounds.ts'
import { brand } from './brand.ts'
import { diagnose } from './doctor.ts'
import { estimate } from './estimate.ts'
import { bring } from './fetch.ts'
import { fit } from './ajustar.ts'
import { cadence } from './cadencia.ts'
import { compare, fidelity } from './comparar.ts'
import { versions } from './history.ts'
import { review } from './review.ts'
import { measure } from './measure.ts'
import { crearPieza } from './ownpiece.ts'
import { follow } from './track.ts'
import { muestra } from './sample.ts'
import { projectSheet } from './render.ts'
import { summarize } from './summary.ts'
import { removeBackground } from './cutout.ts'
import { coloresDelLogo, logoSinFondo } from './logo-fondo.ts'
import { ACCIONES, runActions } from './task.ts'
import * as video from './video.ts'
import { compactCatalog } from './catalog-compact.ts'
import { search as searchCatalog } from '../ui/src/model/search.ts'
import { reference as referenceList, referenceOf as referenceDetail } from './tool-guide.ts'
import { TOOLS_INTERFAZ } from './tools-interfaz.ts'
import { TOOLS_SVG } from './tools-svg.ts'
import { gateTool } from './mcp-compact.ts'
import { idioma } from './idioma.ts'
import { TOOLS_ESTUDIAR } from './tools-estudiar.ts'
import { TOOLS_ANIMAR } from './tools-animar.ts'
import { TOOLS_INTRO } from './tools-intro.ts'
import { TOOLS_LOTTIE } from './tools-lottie.ts'
import { TOOLS_WEB } from './tools-web.ts'
import { TOOLS_SERVIDOR } from './tools-servidor.ts'
import { TOOLS_TABLEROS } from './tools-tableros.ts'
import { TOOLS_CODIGO } from './tools-codigo.ts'

const source = { ...string('Ruta del video de referencia'), aliases: ['referencia'] }
const crop = string('Zona del video que interesa: «x,y,ancho,alto» de 0 a 1 (p. ej. si el video va dentro de un marco)')

const SKILL_FOLDER = join(core.ROOT, 'agent', 'skills', 'primecut')
const SKILL_FOLDER_EN = join(core.ROOT, 'agent', 'skills', 'primecut-en')

/** Cada «.md» de la carpeta es un tema; «guia» es la skill entera. */
const GUIDE_FILES: Record<string, string> = {
  guia: 'SKILL.md',
  ...Object.fromEntries((existsSync(SKILL_FOLDER) ? readdirSync(SKILL_FOLDER) : []).filter((f) => f.endsWith('.md') && f !== 'SKILL.md').map((f) => [f.slice(0, -3), f])),
}

/** La lista corta: una línea por orden. El detalle (datos y tipos), solo cuando se pide esa orden. */
export const reference = (): string => referenceList(TOOLS)

/** El detalle de una orden, escrito a partir de la propia orden: no puede quedarse atrás. */
export const referenceOf = (name: string): string => referenceDetail(TOOLS, name)

/** El texto de una guía, sin su cabecera y con los saltos de línea de siempre (git los cambia al bajar en Windows). */
const guideText = (file: string): string => readFileSync(file, 'utf8').replace(/\r\n/g, '\n').replace(/^---[\s\S]*?---\s*/, '')

const GUIDE = (topic = 'guia', herramienta?: string, piezas?: string) => {
  if (topic === 'herramientas') return herramienta ? referenceOf(herramienta) : reference()
  if (topic === 'piezas') return core.piecesGuide(piezas)
  // En inglés (PRIMECUT_IDIOMA=en) sale la guía traducida si la hay; si no, la española.
  const english = idioma() === 'en' ? join(SKILL_FOLDER_EN, GUIDE_FILES[topic] ?? `${topic}.md`) : ''
  if (english && existsSync(english)) return guideText(english)
  const file = join(SKILL_FOLDER, GUIDE_FILES[topic] ?? `${topic}.md`)
  // «ampliar» y «desarrollo» son para quien tiene el código: la aplicación instalada no los trae.
  if (!existsSync(file)) throw new core.UsageError(`La guía «${topic}» solo viene con el código de Prime Cut Pro. Se buscó en ${file}.`)
  return guideText(file)
}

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
  fotos: list('Fotos de la pieza: rutas del equipo o del catálogo («muestra:nombre», «mi-img:nombre»)'),
  logo: string('Ruta de tu logo (SVG, PNG, WebP, AVIF, JPG); vacío lo quita'),
  colorLogo: string('Pintar el logo de este color #rrggbb; vacío lo deja como es'),
  app: string('App de un aviso (ver primecut_catalogo con apps)'),
  codigo: string('El guion de una pieza propia (ver primecut_guia, tema «crear»); vacío lo quita'),
  opacidad: number('0 a 1'),
  filtro: string('Nombre de un filtro o LUT; vacío lo quita'),
  efectos: {
    type: 'array',
    items: { anyOf: [{ type: 'string' }, { type: 'object' }] },
    description: 'Nombres de efectos, o { efecto, fuerza 0-1, velocidad, color, zona: { forma: todo|lineal|radial|franja|baldosas, x, y, angulo, desde, suavidad, invertir, desvanecer }, ajustes: { "Núm. de estrías": 1.5 } (multiplica cada número del efecto, 1 = como viene), valores: { "Longitud": 60, "Dirección": 45 } (los controles con nombre de los efectos «Pro · …», en las unidades del panel; primecut_catalogo los lista), apagado: true (el ojo: sigue en la lista pero no se ve) }',
  },
  volumen: number('0 a 2'),
  balance: number('Balance del sonido: -1 todo a la izquierda, 0 centrado, 1 todo a la derecha'),
  estela: number('Desenfoque de movimiento de toda la capa: 0 sin él, 1 normal, hasta 6 (estelas largas). Vale para claves, animaciones y piezas'),
}

/** Los nombres en español pasan a los del núcleo. */
const change = (a: Args): core.Change => {
  const out: core.Change = {
    at: optNum(a.en, 'en'), seconds: optNum(a.segundos, 'segundos'), lane: optNum(a.pista, 'pista'), text: optStr(a.texto, 'texto'), second: optStr(a.segundoTexto, 'segundoTexto'), colors: optStrings(a.colores, 'colores'), x: optNum(a.x, 'x'), y: optNum(a.y, 'y'),
    size: optNum(a.tamano, 'tamano'), speed: optNum(a.velocidad, 'velocidad'), value: optNum(a.valor, 'valor'), images: a.fotos === undefined ? undefined : fotosDePieza(optStrings(a.fotos, 'fotos')), logo: optStr(a.logo, 'logo'), logoColor: optStr(a.colorLogo, 'colorLogo'), app: optStr(a.app, 'app'),
    opacity: optNum(a.opacidad, 'opacidad'), filter: optStr(a.filtro, 'filtro'), effects: mixedOrObjects(a.efectos, 'efectos'), volume: optNum(a.volumen, 'volumen'), pan: optNum(a.balance, 'balance'), code: optStr(a.codigo, 'codigo'),
    estela: optNum(a.estela, 'estela'),
  }
  return Object.fromEntries(Object.entries(out).filter(([, v]) => v !== undefined))
}

/**
 * Una búsqueda sin nada en una lista del catálogo (rellenos, formas…): lo que hay en ella y las piezas que sí lo
 * tienen. En la prueba «Widgets», «malla» en rellenos no devolvía nada y la IA concluyó que no había degradado en
 * malla, aunque la pieza nv-mesh lo es.
 */
function nothingIn(what: string, wanted: string, all: unknown[]) {
  const pieces = core.catalog(wanted, '', 3)
  const sure = pieces.nota ? [] : pieces.piezas.map((p) => ({ tipo: p.tipo, nombre: p.nombre }))
  return {
    total: 0,
    nota: `Nada en «${what}» tiene «${wanted}».${sure.length ? ' En las piezas sí: ponla con {"tipo":"pieza","pieza":tipo}.' : ' Prueba otra palabra o mira la lista entera.'}`,
    ...(sure.length ? { piezas: sure } : {}),
    hay: all.length <= 40 ? all : `${all.length}: pídela sin «buscar»`,
  }
}

export const TOOLS: Tool[] = [
  {
    name: 'primecut_guia',
    description:
      'Al empezar un video de motion graphics lee SOLO el tema «recrear»: el recorrido exacto (analizar → medir → muestrario → capas por escena → seguir → comparar → revisar), las unidades, las trampas y lo que está prohibido. Los demás temas son de consulta: «estandares» (tiempos y composición), «lecciones» (errores reales, cuando algo sale raro), «piezas» y «formato». «herramientas» da una línea por orden y su detalle solo con herramienta: nombre.',
    properties: {
      tema: { type: 'string', enum: [...new Set([...Object.keys(GUIDE_FILES), 'piezas', 'herramientas', 'ampliar', 'desarrollo'])], description: 'Qué leer: recrear (empieza por aquí si vas a recrear), crear (si falta una pieza y hay que dibujarla con un guion), guia (método general), estandares, lecciones, piezas (índice por familias; con «grupo» o «buscar», solo esa familia), formato, problemas, herramientas (lista corta o detalle con «herramienta»), sonidos y, con el código, ampliar y desarrollo' },
      herramienta: string('Con tema «herramientas»: el nombre de la orden cuyo detalle quieres (p. ej. primecut_capas)'),
      grupo: string('Con tema «piezas»: una familia del índice (p. ej. Cristal)'),
      buscar: string('Con tema «piezas»: palabras del tipo, nombre o familia (p. ej. orbe)'),
    },
    run: (a) => {
      const topic = optStr(a.tema, 'tema') ?? 'guia'
      const family = optStr(a.grupo, 'grupo') ?? optStr(a.buscar, 'buscar')
      return { [topic]: GUIDE(topic, optStr(a.herramienta, 'herramienta'), family) }
    },
  },
  {
    name: 'primecut_analizar_video',
    description: 'Primer paso para recrear un video de referencia: medidas, duración, segundos donde corta, golpes de sonido y una hoja de cuadros con su segundo. Si el video graba una pantalla (solo cambia una zona), da esa zona y los cortes de dentro («pantallaGrabada»).',
    properties: { video: source, recorte: crop, cuantos: number('Cuadros en la hoja (24)') },
    required: ['video'],
    run: (a) => {
      const info = video.videoInfo(str(a.video, 'video'))
      const sheet = video.sheet(str(a.video, 'video'), { crop: optStr(a.recorte, 'recorte'), count: optNum(a.cuantos, 'cuantos'), width: 220 })
      // Una pantalla grabada solo corta por dentro: se dicen su zona y sus cortes.
      const screen = optStr(a.recorte, 'recorte') ? undefined : filmedScreen(str(a.video, 'video'))
      const filmed = screen ? { pantallaGrabada: { zona: { x: screen.zona.x, y: screen.zona.y, ancho: screen.zona.ancho, alto: screen.zona.alto }, recorte: screen.recorte, cortesDentro: screen.cortes, nota: NOTA_PANTALLA } } : {}
      return { ...info, cortes: video.cuts(str(a.video, 'video'), optStr(a.recorte, 'recorte')), ...filmed, golpesDeSonido: info.audio ? video.hits(str(a.video, 'video')) : [], segundosDeLaHoja: sheet.segundos, imagenes: sheet.imagenes }
    },
  },
  {
    name: 'primecut_cuadros_video',
    description:
      'Hoja de cuadros de un tramo del video de referencia, para medir posiciones, tamaños y movimientos. Cada cuadro lleva su número y su segundo exactos. Para una transición o un gesto, «cadaCuadros» 1 (todos los cuadros entre desde y hasta); para medir cada imagen una vez, los «cuadros» que da primecut_cadencia.',
    properties: {
      video: source, desde: number('Segundo inicial'), hasta: number('Segundo final'), cada: number('Un cuadro cada tantos segundos'),
      cadaCuadros: number('O uno de cada tantos cuadros entre desde y hasta (1 = todos)'), cuadros: numbers('O los números de cuadro exactos (desde 0)'),
      segundos: numbers('O los segundos exactos'), recorte: crop, ancho: number('Ancho de cada cuadro en píxeles (270)'), columnas: number('Cuadros por fila (6)'),
    },
    required: ['video'],
    run: (a) =>
      video.sheet(str(a.video, 'video'), {
        from: optNum(a.desde, 'desde'), to: optNum(a.hasta, 'hasta'), every: optNum(a.cada, 'cada'), stepFrames: optNum(a.cadaCuadros, 'cadaCuadros'), frames: optNumbers(a.cuadros, 'cuadros'),
        times: optNumbers(a.segundos, 'segundos'), crop: optStr(a.recorte, 'recorte'), width: optNum(a.ancho, 'ancho'), columns: optNum(a.columnas, 'columnas'),
      }),
  },
  {
    name: 'primecut_cadencia',
    description:
      'Qué cuadros del video traen una imagen nueva y cuántos dura cada una. Muchos videos de 60 cuadros por segundo están animados a 12, 16 o 24 imágenes por segundo, y cada escena lleva su ritmo: así se sabe qué cuadros medir (uno por imagen; todos en las transiciones) y dónde van las claves (al empezar cada imagen, quietas hasta la siguiente). Da también los cortes y los tramos quietos.',
    properties: {
      video: source, desde: number('Segundo inicial (0)'), hasta: number('Segundo final (el del video)'), recorte: crop,
      umbral: number('Parte de los píxeles que tiene que cambiar para contar como imagen nueva (0,001)'),
    },
    required: ['video'],
    run: (a) => cadence(str(a.video, 'video'), { desde: optNum(a.desde, 'desde'), hasta: optNum(a.hasta, 'hasta'), recorte: optStr(a.recorte, 'recorte'), umbral: optNum(a.umbral, 'umbral') }),
  },
  {
    name: 'primecut_ajustar',
    description:
      'Ajusta con números lo que se ve en cuadros exactos de la referencia, en las unidades de las capas: «degradado» da las paradas de color de una zona y las bandas que lo montan (con varios cuadros, cuánto se estira y se desplaza, ya en claves); «circulo», centro y radio a subpíxel de un círculo o una esfera, lo difuminado de su borde y su relleno en tres colores; «lineas», las líneas finas de una retícula con su opacidad y su largo; «bordes», los saltos de color de una franja (el borde de una tarjeta) con su desenfoque. Mejor que medir a ojo en la hoja.',
    properties: {
      que: { type: 'string', enum: ['degradado', 'circulo', 'lineas', 'bordes'], description: 'Qué ajustar' },
      video: source,
      cuadros: numbers('Números de cuadro exactos (desde 0); con varios, uno por imagen (los de primecut_cadencia)'),
      segundos: numbers('O segundos'),
      zona: string('Dónde mirar: «x,y,ancho,alto» de 0 a 1 (todo el cuadro si no se dice). Para un degradado, una franja sin nada delante; para un borde, una franja estrecha que lo cruce'),
      direccion: string('vertical (de arriba abajo, la de siempre) u horizontal: hacia dónde cambia el degradado o se recorren los bordes; en «lineas», las líneas que se buscan (sin ella, las dos)'),
      canal: string('luz (la de siempre), rojo, verde o azul: el que más separa el borde de lo que lo rodea'),
      tolerancia: number('Degradado: cuánto puede apartarse cada tramo, de 0 a 255 (2)'),
      maximo: number('Degradado: bandas como mucho (12)'),
      umbral: number('Contraste mínimo de una línea o un borde, de 0 a 255 (líneas 3, bordes 16; en un círculo, la pendiente mínima)'),
      grosor: number('Líneas: grosor máximo en píxeles (3)'),
      curva: string('Con varios cuadros, cómo pasan sus claves de uno a otro: mantener (la de siempre: cada imagen quieta hasta la siguiente, para los cuadros de primecut_cadencia) o constante (repartido, si mediste cuadros sueltos de un movimiento continuo)'),
    },
    required: ['que', 'video'],
    run: (a) =>
      fit(str(a.video, 'video'), {
        que: str(a.que, 'que'), cuadros: optNumbers(a.cuadros, 'cuadros'), segundos: optNumbers(a.segundos, 'segundos'), zona: optStr(a.zona, 'zona'), direccion: optStr(a.direccion, 'direccion'),
        canal: optStr(a.canal, 'canal'), tolerancia: optNum(a.tolerancia, 'tolerancia'), maximo: optNum(a.maximo, 'maximo'), umbral: optNum(a.umbral, 'umbral'), grosor: optNum(a.grosor, 'grosor'),
        curva: optStr(a.curva, 'curva'),
      }),
  },
  {
    name: 'primecut_medir',
    description: 'Mide lo que se distingue del fondo en un segundo de la referencia (video o imagen): para cada elemento, centro x e y, ancho y alto en fracción del ALTO, color medio y dominante, esquinas estimadas y si parece círculo, tarjeta, línea o texto. Devuelve también una hoja con las cajas numeradas. Sin dependencias: píxeles con FFmpeg.',
    properties: {
      referencia: string('Ruta del video o de la imagen de referencia'),
      video: source,
      en: number('Segundo del video (0 por defecto)'),
      recorte: crop,
      areaMinima: number('Parte mínima del cuadro que ocupa un elemento (0,0003 por defecto)'),
      maximo: number('Cuántos elementos devolver (30 por defecto; máximo 60)'),
    },
    run: (a) => {
      const reference = optStr(a.referencia, 'referencia') ?? optStr(a.video, 'video') ?? fail('Falta «referencia»: di la ruta del video o de la imagen.')
      return measure(reference, { en: optNum(a.en, 'en'), recorte: optStr(a.recorte, 'recorte'), areaMinima: optNum(a.areaMinima, 'areaMinima'), maximo: optNum(a.maximo, 'maximo') })
    },
  },
  {
    name: 'primecut_seguir',
    description: 'Sigue un elemento de un video cuadro a cuadro (coincidencia de plantilla a varias escalas, sin dependencias) y devuelve claves listas para pegar en una capa (en, x, y, escala, opacidad), simplificadas donde la interpolación lineal ya explica el movimiento. Avisa desde qué segundo lo pierde.',
    properties: {
      video: source,
      desde: number('Segundo inicial (0 por defecto)'),
      hasta: number('Segundo final (el del video por defecto)'),
      recuadro: { type: 'object', description: 'El elemento al empezar, como en una capa: { x, y, ancho, alto } (x e y centro, 0 a 1; ancho y alto en fracción del ALTO)' },
      errorMaximo: number('Error que se permite al simplificar las claves (0,005 por defecto)'),
      escalas: numbers('Escalas a probar, p. ej. 0.7 y 1.5 (por defecto 0,7 a 1,5)'),
      busqueda: number('Parte del ancho donde buscar alrededor de la posición anterior (0,18 por defecto)'),
    },
    required: ['video', 'recuadro'],
    run: (a) => {
      const given = a.recuadro
      if (given === undefined || typeof given !== 'object' || given === null || Array.isArray(given)) fail('«recuadro» tiene que ser un objeto {x, y, ancho, alto}.')
      const box = given as Record<string, unknown>
      return follow(str(a.video, 'video'), {
        desde: optNum(a.desde, 'desde'),
        hasta: optNum(a.hasta, 'hasta'),
        recuadro: { x: optNum(box.x, 'recuadro.x'), y: optNum(box.y, 'recuadro.y'), ancho: optNum(box.ancho, 'recuadro.ancho'), alto: optNum(box.alto, 'recuadro.alto') },
        errorMaximo: optNum(a.errorMaximo, 'errorMaximo'),
        escalas: optNumbers(a.escalas, 'escalas'),
        busqueda: optNum(a.busqueda, 'busqueda'),
      })
    },
  },
  {
    name: 'primecut_color',
    description: 'El color exacto de uno o varios puntos del video de referencia en un segundo.',
    properties: { video: source, en: { ...number('Segundo'), aliases: ['segundo'] }, puntos: list('Puntos «x,y» de 0 a 1'), recorte: crop },
    required: ['video', 'en', 'puntos'],
    run: (a) => {
      // También vale cada punto como pareja [x, y].
      const points = Array.isArray(a.puntos) ? a.puntos.map((p) => (Array.isArray(p) ? p.join(',') : p)) : a.puntos
      return video.colorsAt(str(a.video, 'video'), num(a.en, 'en'), optStrings(points, 'puntos') ?? fail('Falta «puntos».'), optStr(a.recorte, 'recorte'))
    },
  },
  {
    name: 'primecut_audio_del_video',
    description: 'Guarda el audio del video de referencia en un archivo, para ponerlo como capa de sonido. El audio ajeno es para uso propio.',
    properties: { video: source, destino: { ...string('Dónde guardarlo (.m4a), junto al proyecto'), aliases: ['salida', 'rutaSalida'] } },
    required: ['video', 'destino'],
    run: (a) => video.extractAudio(str(a.video, 'video'), str(a.destino, 'destino')),
  },
  {
    name: 'primecut_capas',
    description:
      'Crea, cambia y quita muchas capas de una vez, con todas sus propiedades: formas, textos, fotos, videos, sonidos, piezas y capas de ajuste, con materiales (metal, cristal), fotogramas clave, propiedades, colores que cambian, máscaras, croma, fusión, color, velocidad y transiciones. Ver el formato en primecut_guia. Las nuevas se apilan en el orden dado (primero lo de debajo); el orden también se dice con «encima»/«debajo» y, si una pista está ocupada o no vale, la capa va sola a la libre cercana y se avisa.',
    properties: { proyecto: project, capas: objects('Lista de capas; «editar»: número o nombre para cambiar una que ya está'), reemplazar: boolean('Quitar antes todas las capas'), dentro: INSIDE, probar: boolean('Solo comprobar: aplica la lista y dice si valdría o qué falla, pero NO guarda nada. Úsalo con listas grandes antes de aplicarlas') },
    required: ['proyecto', 'capas'],
    run: (a) => {
      const s = core.load(str(a.proyecto, 'proyecto'))
      const inner = optStr(a.dentro, 'dentro') === undefined ? undefined : insideOf(s, optStr(a.dentro, 'dentro'))
      const done = applyLayers(inner?.session ?? s, objects_(a.capas, 'capas'), { replace: optBool(a.reemplazar, 'reemplazar') })
      inner?.close()
      if (optBool(a.probar, 'probar')) return { ...done, probado: true, nota: 'Vale. No se guardó nada: repite sin «probar» para aplicarlo.' }
      core.save(s)
      return { ...done, segundos: core.seconds(s), capas: s.items.length, pistaMasAlta: Math.max(0, ...s.items.map((i) => i.lane)) }
    },
  },
  {
    name: 'primecut_ajustes',
    description: 'Cambia el nombre, el formato, la duración, la resolución o los fotogramas por segundo de un proyecto.',
    properties: { proyecto: project, nombre: string('Nombre'), formato: { type: 'string', enum: ['16:9', '9:16', '1:1', '4:5'] }, segundos: number('Duración'), fps: number('24, 25, 30, 50 o 60; 0 = como los videos'), resolucion: number('720, 1080, 1440 o 2160; 0 = como viene'), desenfoque: number('Desenfoque de movimiento de todo el proyecto: 0 a 2 (1 = como siempre)'), marcadores: objects('Lista de { en, nombre }; sustituye a los que haya') },
    required: ['proyecto'],
    run: (a) => edit(str(a.proyecto, 'proyecto'), (s) => (core.settings(s, { name: optStr(a.nombre, 'nombre'), format: optStr(a.formato, 'formato'), seconds: optNum(a.segundos, 'segundos'), fps: optNum(a.fps, 'fps'), resolution: optNum(a.resolucion, 'resolucion'), blur: optNum(a.desenfoque, 'desenfoque'), markers: optObjects(a.marcadores, 'marcadores') }), {})),
  },
  {
    name: 'primecut_ver_cuadros',
    description: 'MIRA cómo queda el proyecto: la aplicación pinta los segundos pedidos (sin exportar el video) y devuelve una hoja de imágenes.',
    properties: { proyecto: project, segundos: numbers('Segundos exactos'), desde: number('O un tramo: inicio'), hasta: number('Fin'), cuantos: number('Cuántos repartir (9)'), ancho: number('Ancho de cada cuadro (260)'), columnas: number('Cuadros por fila (6)') },
    required: ['proyecto'],
    run: (a) => projectSheet(str(a.proyecto, 'proyecto'), { times: optNumbers(a.segundos, 'segundos'), from: optNum(a.desde, 'desde'), to: optNum(a.hasta, 'hasta'), count: optNum(a.cuantos, 'cuantos') ?? 9, width: optNum(a.ancho, 'ancho') ?? 260, columns: optNum(a.columnas, 'columnas') }),
  },
  {
    name: 'primecut_comparar',
    description:
      'Filas con el cuadro del original, tu proyecto (en el instante exacto en que lo pinta la exportación) y su diferencia (blanco = distinto), con diferencia media y SSIM. Con «zona» amplía la misma parte de los dos y dice cuánto «mover» lo tuyo (x e y en unidades de capa, a subpíxel) para que caiga en el original: ciñe la zona a una sola cosa. «cuadros»: cuadros exactos del original.',
    properties: {
      proyecto: project, video: source, cuadros: numbers('Números de cuadro exactos del original (desde 0)'), segundos: numbers('O segundos exactos'),
      desde: number('O un tramo: inicio'), hasta: number('Fin'), cada: number('Un cuadro cada tantos segundos del tramo'), cuantos: number('Cuántas parejas repartir (9)'),
      zona: { type: 'string', description: 'La parte que ampliar: «x,y,ancho,alto» de 0 a 1 del cuadro (0.25,0.3,0.5,0.4)' },
      tinta: boolean('Con «zona» ceñida a un texto sobre fondo liso: mide su tinta en los dos y da por cuánto multiplicar su «letra», cuánto moverlo y si es más ancho o grueso'),
      diferencia: boolean('Añadir la imagen de la diferencia (sí por defecto)'), recorte: crop, ancho: number('Ancho de cada imagen (320 en horizontal, 200 en vertical)'),
    },
    required: ['proyecto', 'video'],
    run: (a) =>
      compare(str(a.proyecto, 'proyecto'), str(a.video, 'video'), {
        frames: optNumbers(a.cuadros, 'cuadros'), times: optNumbers(a.segundos, 'segundos'), from: optNum(a.desde, 'desde'), to: optNum(a.hasta, 'hasta'), every: optNum(a.cada, 'cada'),
        count: optNum(a.cuantos, 'cuantos'), zone: optStr(a.zona, 'zona'), difference: optBool(a.diferencia, 'diferencia'), crop: optStr(a.recorte, 'recorte'), width: optNum(a.ancho, 'ancho'),
        ink: optBool(a.tinta, 'tinta'),
      }),
  },
  {
    name: 'primecut_catalogo',
    description:
      'Busca en el catálogo de Prime Cut Pro: piezas animadas (por palabras y grupo), grupos, estilos de texto, apps de avisos, filtros y efectos, y sonidos de la biblioteca del usuario. Úsalo antes de añadir nada para no inventar nombres.',
    properties: {
      que: { type: 'string', enum: ['piezas', 'grupos', 'estilos', 'apps', 'filtros', 'sonidos', 'formas', 'animaciones', 'fuentes', 'fotos', 'rellenos', 'curvas', 'materiales', 'transiciones', 'fusiones', 'mascaras', 'animacionesDeClip', 'curvasDeVelocidad', 'curvasDeMovimiento', 'propiedadesAnimables', 'numerosDeEfecto', 'plantillasDeSubtitulos', 'recorridos', 'animacionesDeLetras', 'animadores', 'biblioteca', 'camaras'], description: 'Qué listar (por defecto, piezas)' },
      buscar: string('Palabras a buscar'),
      grupo: string('Solo un grupo de piezas, p. ej. Cristal o Notificaciones'),
      limite: number('Máximo de resultados (60)'),
      completo: boolean('Devolver todo sin recortar (por defecto, compacto: menos de 6.000 caracteres y dice cuántos faltan)'),
    },
    run: (a) => {
      const limit = optNum(a.limite, 'limite') ?? 60
      const what = optStr(a.que, 'que') ?? 'piezas'
      const answer = (value: unknown) => (optBool(a.completo, 'completo') ? value : compactCatalog(value))
      if (what === 'fuentes') {
        // No se vuelcan cientos de nombres: se dice cuántas hay, se busca y se recorta.
        const all = vocabulary.fuentes() as { fuente: string; nombre: string; grupo?: string }[]
        const wanted = (optStr(a.buscar, 'buscar') ?? '').trim().toLowerCase()
        const matched = wanted ? all.filter((f) => `${f.fuente} ${f.nombre} ${f.grupo ?? ''}`.toLowerCase().includes(wanted)) : all
        const shown = matched.slice(0, limit)
        return answer({
          total: all.length,
          mostradas: shown.length,
          fuentes: shown,
          ...(wanted ? { buscar: wanted } : {}),
          uso: 'sys:Nombre es una instalada; web:familia:latin:400-700:Nombre, de Google Fonts; own:…, una importada. «pesos» y «cursiva» son los que trae de verdad. Las del grupo «De los proyectos» ya las usan los proyectos listos («proyectos», y «pesosUsados» con que se usan): si la referencia se parece a uno de ellos, empieza por esas.',
        })
      }
      if (what in vocabulary) {
        const found = (vocabulary as Record<string, () => unknown>)[what]()
        const buscar = optStr(a.buscar, 'buscar')
        if (buscar === undefined || !Array.isArray(found)) return answer(found)
        const text = (entry: unknown) => (typeof entry === 'string' ? entry : JSON.stringify(entry))
        const hits = searchCatalog(found, buscar, text).items.slice(0, limit)
        return answer(hits.length ? hits : nothingIn(what, buscar, found))
      }
      if (optStr(a.que, 'que') === 'grupos') return answer(core.groups())
      if (optStr(a.que, 'que') === 'estilos') return answer(core.textStyles())
      if (optStr(a.que, 'que') === 'apps') return answer(core.notificationApps())
      if (optStr(a.que, 'que') === 'filtros') return answer((mine.loadMine(), core.looks(optStr(a.buscar, 'buscar') ?? '', limit)))
      if (optStr(a.que, 'que') === 'sonidos') return answer(core.sounds().filter((s) => !optStr(a.buscar, 'buscar') || `${s.carpeta} ${s.nombre}`.toLowerCase().includes(String(optStr(a.buscar, 'buscar')).toLowerCase())).slice(0, limit))
      return answer(core.catalog(optStr(a.buscar, 'buscar') ?? '', optStr(a.grupo, 'grupo') ?? '', limit))
    },
  },
  {
    name: 'primecut_muestrario',
    description: 'Una sola hoja con hasta 12 piezas dibujadas por la aplicación (sin ventana) sobre un fondo elegible y con su id debajo. Elige por la vista, no por el nombre. Con «buscar» toma las piezas del catálogo que coincidan.',
    properties: {
      piezas: { type: 'array', items: { anyOf: [{ type: 'string' }, { type: 'object' }] }, description: 'Hasta 12 piezas: el tipo, o { tipo, colores, texto, diseno }' },
      buscar: string('O una palabra del catálogo (p. ej. orbe, esfera, burbuja)'),
      fondo: string('Color #rrggbb o negro, blanco, gris, azul o claro (por defecto, casi negro)'),
      formato: { type: 'string', enum: ['16:9', '9:16', '1:1', '4:5'], description: 'Formato de la hoja (16:9)', aliases: ['format'] },
      columnas: number('Cuántas por fila (3)'),
    },
    run: (a) => {
      if (a.piezas !== undefined && !Array.isArray(a.piezas)) fail('«piezas» tiene que ser una lista.')
      return muestra({
        piezas: a.piezas as unknown[] | undefined,
        buscar: optStr(a.buscar, 'buscar'),
        fondo: optStr(a.fondo, 'fondo'),
        formato: optStr(a.formato, 'formato'),
        columnas: optNum(a.columnas, 'columnas'),
      })
    },
  },
  {
    name: 'primecut_pieza',
    description: 'Detalle de una pieza: textos por defecto, qué es el segundo texto, colores, duración y si admite logo o fotos.',
    properties: { tipo: string('Tipo de la pieza, p. ej. nt-stack') },
    required: ['tipo'],
    run: (a) => core.pieceInfo(str(a.tipo, 'tipo')),
  },
  {
    name: 'primecut_plantillas',
    description: 'Lista las plantillas listas para usar (módulo «Plantillas») con su id, formato y duración.',
    properties: {},
    run: () => (mine.loadMine(), core.readyProjects()),
  },
  {
    name: 'primecut_nuevo',
    description: 'Crea un proyecto vacío (.primecut) con su fondo negro por defecto (no es ningún archivo: crece con lo que pongas encima).',
    properties: {
      proyecto: project,
      nombre: string('Nombre del proyecto'),
      formato: { type: 'string', enum: ['16:9', '9:16', '1:1', '4:5'], description: 'Proporción (16:9)' },
      segundos: number('Duración inicial (10)'),
      sobrescribir: boolean('Permitir reemplazar un archivo que ya existe'),
    },
    required: ['proyecto'],
    run: (a) => core.describe(core.newProject(str(a.proyecto, 'proyecto'), { name: optStr(a.nombre, 'nombre'), format: optStr(a.formato, 'formato'), seconds: optNum(a.segundos, 'segundos'), overwrite: optBool(a.sobrescribir, 'sobrescribir') })),
  },
  {
    name: 'primecut_desde_plantilla',
    description: 'Crea un proyecto a partir de uno listo, con todas sus piezas y su audio si está en la biblioteca.',
    properties: { id: string('Id de la plantilla (ver primecut_plantillas)'), proyecto: project, nombre: string('Nombre'), fotos: list('Fotos propias'), sobrescribir: boolean('Permitir reemplazar') },
    required: ['id', 'proyecto'],
    run: (a) => {
      mine.loadMine()
      const own = String(str(a.id, 'id')).startsWith('mi-') ? mine.projectFromTemplate(String(str(a.id, 'id')), core.projectPath(str(a.proyecto, 'proyecto')), { name: optStr(a.nombre, 'nombre'), overwrite: optBool(a.sobrescribir, 'sobrescribir') }) : null
      if (own) return { ...core.describe(core.load(own.file)), ...(own.faltan.length ? { sinArchivo: own.faltan, aviso: 'Faltan esos videos, sonidos o fotos de la biblioteca: importa el paquete .zip.' } : {}) }
      const made = core.fromTemplate(str(a.id, 'id'), str(a.proyecto, 'proyecto'), { name: optStr(a.nombre, 'nombre'), photos: optStrings(a.fotos, 'fotos'), overwrite: optBool(a.sobrescribir, 'sobrescribir') })
      return { ...core.describe(made.session), audiosQueFaltan: made.sinAudio }
    },
  },
  {
    name: 'primecut_ver',
    description:
      'Resume un proyecto sin llenar el contexto: pista principal, número de capas por tipo y una fila corta por capa (tiempos, pista y qué es). Con «capa» (o «capas», varias de una vez), todos sus detalles; con «desde»/«hasta», solo el tramo. Para ver el dibujo, primecut_ver_cuadros.',
    properties: { proyecto: project, capa: layerRef, capas: layerRefs, dentro: INSIDE, desde: number('Solo las capas que se ven desde este segundo'), hasta: number('Solo las capas que se ven hasta este segundo') },
    required: ['proyecto'],
    run: (a) => {
      const s = core.load(str(a.proyecto, 'proyecto'))
      const at = optStr(a.dentro, 'dentro') === undefined ? s : insideOf(s, optStr(a.dentro, 'dentro')).session
      const detail = (what: number | string) => specOf(at, core.layerNumber(at, what))
      const several = Array.isArray(a.capas) ? a.capas.map((x) => optNumOrStr(x, 'capas')!) : optStrings(a.capas, 'capas')
      if (several?.length) return { capas: several.map(detail) }
      const wanted = optNumOrStr(a.capa, 'capa')
      if (wanted !== undefined) return detail(wanted)
      const seen = summarize(at, { desde: optNum(a.desde, 'desde'), hasta: optNum(a.hasta, 'hasta') })
      // Dentro de un compuesto la principal puede ser solo el fondo que se pone para mirar.
      return optStr(a.dentro, 'dentro') === undefined ? seen : { ...seen, dentroDe: String(optStr(a.dentro, 'dentro')), principal: seen.principal.filter((c) => !('fondo' in c)) }
    },
  },
  {
    name: 'primecut_agregar_pieza',
    description: 'Añade una pieza animada del catálogo (con su sonido, si tiene uno en la biblioteca).',
    properties: { proyecto: project, tipo: string('Tipo de pieza'), ...CHANGE, sonido: boolean('Poner su sonido (sí por defecto)') },
    required: ['proyecto', 'tipo'],
    run: (a) => edit(str(a.proyecto, 'proyecto'), (s) => core.addPiece(s, str(a.tipo, 'tipo'), { ...change(a), sound: optBool(a.sonido, 'sonido') })),
  },
  {
    name: 'primecut_agregar_texto',
    description: 'Añade un texto con uno de los estilos de la aplicación.',
    properties: { proyecto: project, estilo: string('Id del estilo (title)'), ...CHANGE },
    required: ['proyecto', 'texto'],
    run: (a) => edit(str(a.proyecto, 'proyecto'), (s) => core.addText(s, str(a.texto, 'texto'), { ...change(a), style: optStr(a.estilo, 'estilo') })),
  },
  {
    name: 'primecut_agregar_medio',
    description: 'Añade un video, foto, sonido o modelo 3D (.glb, .gltf, .obj, .stl) del equipo: a la pista principal, encima o en audio.',
    properties: {
      proyecto: project,
      archivo: string('Ruta del archivo'),
      donde: { type: 'string', enum: ['principal', 'encima', 'audio'], description: 'Por defecto: audio si es sonido; si no, encima' },
      en: number('Segundo en que entra (no aplica a la principal)'),
      segundos: number('Cuánto usar'),
      volumen: number('0 a 2'),
      desde: number('Segundo del archivo desde el que se usa (recorta el principio)'),
    },
    required: ['proyecto', 'archivo'],
    run: (a) => edit(str(a.proyecto, 'proyecto'), (s) => isModelName(str(a.archivo, 'archivo')) ? applyLayers(s, [{ modelo3d: a.archivo, ...(a.en !== undefined ? { en: a.en } : {}), ...(a.segundos !== undefined ? { segundos: a.segundos } : {}) }]) : core.addMedia(s, str(a.archivo, 'archivo'), { at: optNum(a.en, 'en'), seconds: optNum(a.segundos, 'segundos'), track: optOneOf(a.donde, ['principal', 'encima', 'audio'] as const, 'donde'), volume: optNum(a.volumen, 'volumen'), from: optNum(a.desde, 'desde') })),
  },
  {
    name: 'primecut_cambiar',
    description: 'Cambia una capa: tiempos, textos, colores, posición, logo, fotos, filtro o efectos.',
    properties: { proyecto: project, capa: layerRef, ...CHANGE },
    required: ['proyecto', 'capa'],
    run: (a) => edit(str(a.proyecto, 'proyecto'), (s) => (core.updateLayer(s, core.layerNumber(s, optNumOrStr(a.capa, 'capa') ?? fail('Falta «capa».')), change(a)), {})),
  },
  {
    name: 'primecut_crear_pieza',
    description:
      'Crea una pieza propia: un guion en JavaScript que dibuja el cuadro y se guarda en el proyecto. Solo si el catálogo y el muestrario no tienen lo que hace falta. Antes de guardar lo prueba en varios segundos: errores con línea y columna, pasos, los ajustes que declara y avisos (no dibujó nada, se sale del cuadro, no declara ajustes). «ajustes» {nombre: valor} fija sus controles sin reescribir el código; «ver» añade la hoja de cuadros de la aplicación; «guardarComo» la deja en la biblioteca. Para cambiar una: {proyecto, editar: capa, codigo} o {proyecto, editar: capa, ajustes}. Guía: primecut_guia, tema «crear».',
    properties: {
      proyecto: project,
      nombre: string('Nombre de la capa'),
      codigo: string('El guion completo; también puede venir en «archivo» (.js)'),
      archivo: string('Ruta de un archivo .js con el guion'),
      editar: { ...layerRef, description: 'La pieza propia que cambiar en vez de crear otra: su nombre (no cambia al mover capas) o su número de primecut_ver' },
      texto: string('Texto principal (variable «texto»)'),
      segundoTexto: string('Segundo texto (variable «segundo»)'),
      colores: list('Colores #rrggbb (variable «colores»; el primero es «color»)'),
      valor: number('Número de la capa (variable «valor»)'),
      fotos: list('Fotos: rutas del equipo o del catálogo («muestra:nombre», primecut_catalogo que: fotos; «mi-img:nombre» de la biblioteca). El guion las pide con foto(i, x, y, w, h, radio)'),
      en: number('Segundo en que entra'),
      hasta: number('Segundo en que termina'),
      x: number('Centro horizontal, 0 a 1 (0,5 no desplaza)'),
      y: number('Centro vertical, 0 a 1 (0,5 no desplaza)'),
      tamano: number('Escala de la pieza (1 = como viene)'),
      detras: boolean('Ponerla detrás de la persona recortada'),
      ver: numbers('Segundos que quieres ver dibujados por la aplicación'),
      guardarComo: string('Nombre para guardarla también en la biblioteca propia'),
      ajustes: { type: 'object', description: 'Valores de los controles de la pieza: {nombre del ajuste: valor}. También sirve con «editar» sin mandar el código.' },
      pista: number('Pista de la capa, como en primecut_capas'),
      estela: number('Desenfoque de movimiento: 0 sin él, 1 normal, hasta 6 (estelas largas). Las piezas propias traen 3'),
      claves: { type: 'array', items: { type: 'object' }, description: 'Fotogramas clave de la capa, como en primecut_capas: [{en, x, y, escala, giro, opacidad}] en segundos del video' },
    },
    required: ['proyecto'],
    run: (a) =>
      crearPieza({
        proyecto: str(a.proyecto, 'proyecto'),
        nombre: optStr(a.nombre, 'nombre'),
        codigo: optStr(a.codigo, 'codigo'),
        archivo: optStr(a.archivo, 'archivo'),
        editar: optNumOrStr(a.editar, 'editar'),
        texto: optStr(a.texto, 'texto'),
        segundoTexto: optStr(a.segundoTexto, 'segundoTexto'),
        colores: optStrings(a.colores, 'colores'),
        valor: optNum(a.valor, 'valor'),
        fotos: optStrings(a.fotos, 'fotos'),
        en: optNum(a.en, 'en'),
        hasta: optNum(a.hasta, 'hasta'),
        x: optNum(a.x, 'x'),
        y: optNum(a.y, 'y'),
        tamano: optNum(a.tamano, 'tamano'),
        detras: optBool(a.detras, 'detras'),
        ver: optNumbers(a.ver, 'ver'),
        guardarComo: optStr(a.guardarComo, 'guardarComo'),
        ajustes: optRecord(a.ajustes, 'ajustes'),
        pista: optNum(a.pista, 'pista'),
        claves: optObjects(a.claves, 'claves'),
        estela: optNum(a.estela, 'estela'),
      }),
  },
  {
    name: 'primecut_quitar',
    description: 'Quita capas (y el sonido atado a ellas), por número o por nombre. Varias de una vez con «capas»: así no se descuadra la numeración.',
    properties: { proyecto: project, capa: layerRef, capas: layerRefs },
    required: ['proyecto'],
    run: (a) => edit(str(a.proyecto, 'proyecto'), (s) => ({ quitadas: core.removeLayers(s, [...(a.capa === undefined ? [] : [optNumOrStr(a.capa, 'capa')!]), ...(optStrings(Array.isArray(a.capas) ? a.capas.map(String) : a.capas, 'capas') ?? [])]) })),
  },
  {
    name: 'primecut_logo',
    description:
      'Pone (o reemplaza) tu logo en todas las piezas del proyecto que enseñan una marca, intros incluidas. Con «coloresDelLogo» las piezas toman también sus colores: el del logo de acento y, en las intros, fondo y texto que lo dejen leer.',
    properties: {
      proyecto: project,
      logo: string('Ruta del logo'),
      colorLogo: string('Color #rrggbb para pintarlo'),
      coloresDelLogo: boolean('Que las piezas tomen los colores del logo (no)'),
    },
    required: ['proyecto', 'logo'],
    run: (a) =>
      edit(str(a.proyecto, 'proyecto'), (s) => {
        const paleta = optBool(a.coloresDelLogo, 'coloresDelLogo') ? coloresDelLogo(str(a.logo, 'logo')) : undefined
        return { piezasCambiadas: core.setLogo(s, str(a.logo, 'logo'), optStr(a.colorLogo, 'colorLogo'), paleta), ...(paleta ? { coloresDelLogo: paleta.colors } : {}) }
      }),
  },
  {
    name: 'primecut_logo_sin_fondo',
    description:
      'Prepara un logo en JPG o con fondo liso (blanco, negro o de color) para ponerlo sobre cualquier fondo: lo deja en PNG transparente, recortado y con la orilla suave, y dice sus colores y sobre qué fondo se lee. Quita el fondo desde los bordes (letras blancas dentro de una forma se quedan; «huecos»: true quita también lo encerrado de ese color, como el hueco de una «O»). Si el fondo es una foto, no lo toca y lo dice. Úsalo antes de poner un logo que no sea PNG transparente o SVG, y usa la ruta que devuelve.',
    properties: {
      archivo: string('Ruta del logo'),
      salida: string('Dónde dejar el PNG (por defecto al lado, «…-sin-fondo.png»)'),
      tolerancia: number('Cuánto se puede parecer un color al fondo para quitarse, 5–120 (40)'),
      huecos: boolean('También lo encerrado del color del fondo'),
    },
    required: ['archivo'],
    run: (a) => logoSinFondo(str(a.archivo, 'archivo'), optStr(a.salida, 'salida'), optNum(a.tolerancia, 'tolerancia'), optBool(a.huecos, 'huecos')),
  },
  {
    name: 'primecut_duracion',
    description: 'Cambia cuánto dura el proyecto (el fondo negro por defecto); con videos en la principal solo se puede alargar.',
    properties: { proyecto: project, segundos: number('Duración total') },
    required: ['proyecto', 'segundos'],
    run: (a) => edit(str(a.proyecto, 'proyecto'), (s) => (core.setDuration(s, num(a.segundos, 'segundos')), {})),
  },
  {
    name: 'primecut_proyectos',
    description: 'Los proyectos de «Tus proyectos» de la persona, con su ruta, para abrirlos y editarlos. No cambies uno que tenga abierto en la aplicación: al guardarse sola, lo pisaría; pídele que vuelva al inicio.',
    properties: { buscar: string('Parte del nombre') },
    run: (a) => core.userProjects(optStr(a.buscar, 'buscar')),
  },
  {
    name: 'primecut_paquete',
    description:
      'Un proyecto ENTERO en un solo archivo, para abrirlo en cualquier equipo: un .primecutpack (un .zip normal) con proyecto.primecut y la carpeta Medios con los videos, sonidos y fotos que usa; las rutas del proyecto pasan a ser «Medios/…», sin nada de tu equipo. accion: info {proyecto} (cuántos archivos y cuánto ocuparía); exportar {proyecto, archivo} (crea el paquete; el proyecto es la ruta .primecut, no «abierto»: sácala de primecut_proyectos y pídele a la persona que lo tenga guardado); importar {archivo} (saca los archivos a Documentos/Prime Cut Pro/Paquetes y deja el proyecto en «Tus proyectos», con la ruta lista para editarlo). Solo se sacan el proyecto y archivos sueltos de Medios, nunca nada ejecutable. Pasa de 4 GB solo desde la aplicación («Exportar empaquetado»), no desde aquí. La persona lo hace también con Configuración → Proyecto → «Exportar empaquetado», y lo abre con «Abrir archivo».',
    properties: { accion: { type: 'string', enum: ['info', 'exportar', 'importar'] }, proyecto: string('Ruta del .primecut'), archivo: { ...string('El paquete: .primecutpack (o .zip)'), aliases: ['salida', 'destino'] } },
    required: ['accion'],
    run: (a) => {
      if (str(a.accion, 'accion') === 'importar') return paquete.unpack(String(optStr(a.archivo, 'archivo') ?? ''))
      if (!optStr(a.proyecto, 'proyecto') || optStr(a.proyecto, 'proyecto') === 'abierto') throw new core.UsageError('Dame la ruta del archivo .primecut (mira primecut_proyectos).')
      if (str(a.accion, 'accion') === 'info') return paquete.info(String(optStr(a.proyecto, 'proyecto')))
      if (str(a.accion, 'accion') === 'exportar') return paquete.pack(String(optStr(a.proyecto, 'proyecto')), String(optStr(a.archivo, 'archivo') ?? ''))
      throw new core.UsageError('accion: info, exportar o importar.')
    },
  },
  {
    name: 'primecut_intercambio',
    description:
      'Pasa un proyecto a otros editores o trae un montaje de ellos. accion: guardar {proyecto, formato: xml|edl, archivo?} escribe un XML de Final Cut 7 (Premiere, DaVinci) o una EDL CMX 3600; viajan cortes, pistas, velocidad, volumen y marcadores, NO textos, piezas, efectos ni color (lo dice en «noViaja»). traer {archivo, proyecto?, fps?} crea un .primecut nuevo desde un .xml o .edl; «fps» solo hace falta para una EDL (30 si no se dice). Nunca sobrescribe. La persona lo hace en Configuración → Proyecto → «Otros editores».',
    properties: { accion: { type: 'string', enum: ['guardar', 'traer'] }, proyecto: string('Ruta del .primecut'), formato: { type: 'string', enum: ['xml', 'edl'] }, archivo: string('El .xml o .edl'), fps: number('Fotogramas por segundo de la EDL') },
    required: ['accion'],
    run: (a) => {
      const what = str(a.accion, 'accion')
      if (what === 'traer') return intercambio.traer(str(a.archivo, 'archivo'), optStr(a.proyecto, 'proyecto'), optNum(a.fps, 'fps'))
      if (what !== 'guardar') throw new core.UsageError('accion: guardar o traer.')
      const proyecto = str(a.proyecto, 'proyecto')
      if (proyecto === 'abierto') throw new core.UsageError('Dame la ruta del archivo .primecut (mira primecut_proyectos).')
      return intercambio.guardar(proyecto, optStr(a.formato, 'formato') === 'edl' ? 'edl' : 'xml', optStr(a.archivo, 'archivo'))
    },
  },
  {
    name: 'primecut_acciones',
    description: `Hace en el proyecto lo que solo sabe hacer la aplicación, en orden, con las mismas funciones que sus botones. Cada acción es {"accion": "nombre", ...datos}. «capa» es un número de primecut_ver o su nombre; «principal», el número de clip de la pista principal. Si una falla, no se guarda nada. Tarda: la aplicación trabaja fuera de la pantalla. Acciones: ${Object.entries(ACCIONES).map(([name, help]) => `${name} — ${help}`).join(' ')}`,
    properties: { proyecto: project, acciones: objects('Lista de acciones'), minutos: number('Tiempo máximo (60)') },
    required: ['proyecto', 'acciones'],
    run: (a) => runActions(str(a.proyecto, 'proyecto'), objects_(a.acciones, 'acciones'), { minutes: optNum(a.minutos, 'minutos') }),
  },
  {
    name: 'primecut_quitar_fondo',
    description:
      'Separa a una persona del fondo en un video o una foto, con el pelo y las manos suaves, sin internet (modelo MODNet en la CPU). «estado»: qué clips están analizados. «quitar»: analiza (la aplicación, unos minutos: un video de 40 s a 30 cuadros tarda de 5 a 15 en un portátil normal) y deja la persona recortada. «analizar»: analiza pero la imagen se ve entera (para poner capas detrás de ella). «ponerFondo»: vuelve a ver el fondo sin repetir el análisis. «ajustar»: borde (contraer -100 a 100, suavizar, plumado, halo 0 a 100). «descartar»: quita el análisis. Para que un texto, una forma, una pieza o una foto pase POR DETRÁS de la persona, usa en esa capa «detras»: true (o el nombre de la capa recortada) con primecut_capas. Ver el resultado: primecut_ver_cuadros; con la cuadrícula como fondo del visor se ven los bordes.',
    properties: {
      proyecto: project,
      accion: { type: 'string', enum: ['estado', 'quitar', 'analizar', 'ponerFondo', 'ajustar', 'descartar'], description: 'Qué hacer (estado)' },
      capa: { type: 'string', description: 'Número (de primecut_ver) o nombre de la capa con el video o la foto' },
      principal: number('O el número de clip de la pista principal'),
      detalle: number('Cuánto ve el modelo: 192 a 640 (352 normal; más es más fino y más lento)'),
      contraer: number('-100 contrae el borde, 100 lo expande'),
      suavizar: number('0 a 100: redondea el borde'),
      plumado: number('0 a 100: borde difuminado'),
      halo: number('0 a 100: limpia el color del fondo que se cuela en los bordes'),
      minutos: number('Tiempo máximo del análisis (90)'),
    },
    required: ['proyecto'],
    run: (a) =>
      removeBackground({
        proyecto: str(a.proyecto, 'proyecto'),
        accion: optStr(a.accion, 'accion'),
        capa: optNumOrStr(a.capa, 'capa'),
        principal: optNum(a.principal, 'principal'),
        detalle: optNum(a.detalle, 'detalle'),
        contraer: optNum(a.contraer, 'contraer'),
        suavizar: optNum(a.suavizar, 'suavizar'),
        plumado: optNum(a.plumado, 'plumado'),
        halo: optNum(a.halo, 'halo'),
        minutos: optNum(a.minutos, 'minutos'),
      }),
  },
  {
    name: 'primecut_exportar',
    description: 'Exporta el video del proyecto a un archivo, solo si la persona lo pide. Nunca sobrescribe: lo numera.',
    properties: {
      proyecto: project,
      carpeta: { ...string('Dónde guardarlo (por defecto, «exportado» junto al proyecto)'), aliases: ['destino', 'salida'] },
      nombre: string('Nombre del archivo, sin extensión'),
      preajuste: string('youtube, reels, cuadrado, audio, sinRecodificar, instantaneo, proresAlfa, webmAlfa o pngAlfa'),
      formato: string('mp4, mov, mkv, webm, avi, mxf, gif, png (secuencia), mp3, m4a, wav, flac u opus'),
      calidad: string('alta, media o ligera'),
      ancho: number('Píxeles'),
      alto: number('Píxeles'),
      fps: number('Cuadros por segundo'),
      desde: number('Segundo inicial, para sacar un tramo'),
      hasta: number('Segundo final del tramo'),
      transparente: boolean('Fondo transparente (ProRes 4444, WebM VP9 o secuencia PNG)'),
      hdr: boolean('Conservar el HDR (HEVC 10 bits)'),
      sonoridad: number('LUFS, -30 a -5 (-14 redes, -23 TV)'),
      canales: string('«5.1»'),
      minutos: number('Tiempo máximo (60)'),
    },
    required: ['proyecto'],
    run: (a) => {
      const { proyecto: _project, minutos: _minutes, desde: _from, hasta: _to, ...rest } = a
      const proyecto = str(a.proyecto, 'proyecto')
      const desde = optNum(a.desde, 'desde')
      const hasta = optNum(a.hasta, 'hasta')
      const minutos = optNum(a.minutos, 'minutos')
      const range = desde !== undefined || hasta !== undefined ? { tramo: [desde ?? 0, hasta ?? core.seconds(core.load(proyecto))] } : {}
      return runActions(proyecto, [{ accion: 'exportar', ...rest, ...range }], { minutes: minutos })
    },
  },
  {
    name: 'primecut_variantes',
    description:
      'Hace varias versiones de un proyecto desde una tabla: cada fila es un video nuevo con otros textos. Las columnas son nombres de capa («Titular», «Bajada») y «Capa.color» cambia su color; una columna «archivo» da el nombre de cada versión. La tabla va en «filas» o en un .csv (primera fila: los nombres de capa) o .json. Los originales no se tocan: salen en la carpeta «variantes» junto al proyecto.',
    properties: {
      proyecto: string('Ruta del archivo .primecut con las capas ya nombradas'),
      filas: objects('Filas: {"Titular": "Hola", "Bajada": "…"}'),
      tabla: string('O un archivo .csv o .json con las filas'),
      carpeta: string('Dónde dejar las versiones (por defecto, «variantes» junto al proyecto)'),
    },
    required: ['proyecto'],
    run: (a) => variants(str(a.proyecto, 'proyecto'), optStr(a.tabla, 'tabla'), optObjects(a.filas, 'filas'), optStr(a.carpeta, 'carpeta')),
  },
  {
    name: 'primecut_diagnostico',
    description:
      'LLÁMALA si algo no responde o antes de empezar en un equipo nuevo: comprueba Node, FFmpeg, curl, la aplicación, la conexión con la ventana abierta, las carpetas y los editores conectados, y dice para qué sirve cada cosa y cómo arreglar lo que falla. Si te sale un error que no entiendes, mira también primecut_guia con tema «problemas».',
    properties: {},
    run: () => diagnose(),
  },
  {
    name: 'primecut_revisar',
    description:
      'REVISA el proyecto y te da una lista de problemas con su arreglo. Sin «referencia» dibuja los textos y avisa de los que no se leen sobre su fondo (unos segundos). Con «referencia» dibuja el proyecto y lo compara con el video (cerca de un minuto): textos que faltan, no se leen o van a destiempo; tamaños, sitios, huecos y fondos distintos, con sus medidas. Repítela tras corregir (hasta cuatro vueltas; mientras no apruebe, las demás órdenes te lo recuerdan). Además: archivos que faltan, capas que pasan del final o empiezan después, textos fuera del cuadro, muy pequeños o pegados al borde, capas repetidas o con el mismo nombre, capas de ajuste vacías, cortes secos, entradas sin animación y fotos que son un recorte del video de referencia (con «referencia»). Hazlo antes de dar un video por terminado y después de mirar los cuadros: encuentra lo que el ojo no ve en una hoja. «aprobado» es verdadero si no hay errores ni avisos (las notas son opinión).',
    properties: { proyecto: project, referencia: { ...string('Ruta del video de referencia: comprueba sus textos y que ninguna foto sea un recorte de él'), aliases: ['video'] }, textos: boolean('Con referencia, comparar los textos (sí por defecto)'), composicion: boolean('Con referencia, comparar tamaños, sitios y fondos (sí por defecto)'), lectura: boolean('Sin referencia, dibujar y comprobar que cada texto se lee sobre su fondo (sí por defecto)') },
    required: ['proyecto'],
    run: (a) => review(str(a.proyecto, 'proyecto'), { referencia: optStr(a.referencia, 'referencia'), textos: optBool(a.textos, 'textos'), composicion: optBool(a.composicion, 'composicion'), lectura: optBool(a.lectura, 'lectura') }),
  },
  {
    name: 'primecut_fidelidad',
    description:
      'Mide con NÚMEROS cuánto se parece tu proyecto a un video de referencia: SSIM y diferencia media en cada cuadro (cuadro exacto del original contra tu proyecto en el instante en que lo pinta la exportación), las medias, un veredicto y los tres cuadros peores, que son los que hay que corregir primero (míralos luego con primecut_comparar y sus «cuadros»). Sin decir cuántos, mira dos por segundo (de 12 a 40).',
    properties: {
      proyecto: project, video: source, cuadros: numbers('Números de cuadro exactos del original (desde 0)'), segundos: numbers('O segundos exactos'), desde: number('O un tramo: inicio'), hasta: number('Fin'),
      cada: number('Un cuadro cada tantos segundos del tramo'), cuantos: number('Cuántos repartir (dos por segundo, de 12 a 40)'), recorte: crop,
      zona: { type: 'string', description: 'Medir solo esta parte de los dos: «x,y,ancho,alto» de 0 a 1 del cuadro del proyecto' },
    },
    required: ['proyecto', 'video'],
    run: (a) =>
      fidelity(str(a.proyecto, 'proyecto'), str(a.video, 'video'), {
        frames: optNumbers(a.cuadros, 'cuadros'), times: optNumbers(a.segundos, 'segundos'), from: optNum(a.desde, 'desde'), to: optNum(a.hasta, 'hasta'), every: optNum(a.cada, 'cada'),
        count: optNum(a.cuantos, 'cuantos'), crop: optStr(a.recorte, 'recorte'), zone: optStr(a.zona, 'zona'),
      }),
  },
  {
    name: 'primecut_versiones',
    description:
      'Historial de un proyecto: cada cambio guarda antes una copia sola (hasta 40). accion «listar» las muestra (1 = la anterior al último cambio); «guardar» crea una con nombre (etiqueta) que no se borra sola; «restaurar» vuelve a una (por número, id o etiqueta; lo de ahora se guarda antes); «comparar» dice qué capas se añadieron, quitaron o cambiaron entre una versión y el proyecto, o entre dos (con). Úsalo antes de un cambio grande o si algo salió peor. En el proyecto abierto, la persona deshace con Ctrl+Z (primecut_en_vivo, «deshacer»).',
    properties: {
      proyecto: string('Ruta del archivo .primecut'),
      accion: { type: 'string', enum: ['listar', 'guardar', 'restaurar', 'comparar'], description: 'Qué hacer (por defecto, listar)' },
      version: string('Una versión: número de la lista, id, parte de su etiqueta o «ultima» (por defecto)'),
      con: string('Para comparar: la otra versión; sin ella, el proyecto como está ahora'),
      etiqueta: string('Para guardar: cómo llamarla'),
    },
    required: ['proyecto'],
    run: (a) => versions(str(a.proyecto, 'proyecto'), { accion: optStr(a.accion, 'accion'), version: optStr(a.version, 'version'), con: optStr(a.con, 'con'), etiqueta: optStr(a.etiqueta, 'etiqueta') }),
  },
  {
    name: 'primecut_traer',
    description:
      'Descarga a una carpeta una foto, logo, video, sonido, fuente o tabla desde una dirección directa de internet (https), y te da su ruta para usarla en las capas. Solo medios: rechaza programas, páginas web y direcciones del propio equipo o de su red. Trae solo lo que la persona pidió o permitió y que se pueda usar; di de dónde lo sacaste. Va a «Recursos» junto a los proyectos si no dices otra carpeta; nunca pisa un archivo.',
    properties: { url: string('Dirección directa del archivo (https://…)'), nombre: string('Cómo llamarlo, sin extensión'), carpeta: { ...string('Dónde guardarlo'), aliases: ['destino'] } },
    required: ['url'],
    run: (a) => bring(str(a.url, 'url'), { nombre: optStr(a.nombre, 'nombre'), carpeta: optStr(a.carpeta, 'carpeta') }),
  },
  {
    name: 'primecut_marca',
    description:
      'Kit de marca, guardado una vez para todos los proyectos: colores, color de texto, fuente, logo y tono. accion «listar» las que hay; «ver»; «guardar» (crea o cambia solo lo que digas); «borrar»; «aplicar» a un proyecto: las piezas con colores usan la paleta en su orden, los textos sueltos la fuente y el color de texto, y las piezas con marca su logo. Mira antes si la persona ya tiene una (listar) en vez de preguntarle los colores.',
    properties: {
      accion: { type: 'string', enum: ['listar', 'ver', 'guardar', 'aplicar', 'borrar'], description: 'Qué hacer (por defecto, listar)' },
      nombre: string('Nombre de la marca'),
      colores: list('Paleta #rrggbb'),
      colorTexto: string('Color de los textos sueltos'),
      fuente: string('Fuente del catálogo (primecut_catalogo, «fuentes»)'),
      logo: string('Ruta del logo'),
      tono: string('Cómo habla y se ve la marca'),
      proyecto: string('Para aplicar: ruta del .primecut, o «abierto»'),
    },
    run: (a) => brand(a),
  },
  {
    name: 'primecut_estimar',
    description: 'Calcula cuánto tardaría exportar el proyecto, SIN exportar: el orden de magnitud, qué capas son las más caras y cómo bajarlo. Úsalo antes de exportar algo largo o con muchos efectos.',
    properties: { proyecto: project, ancho: number('Píxeles, si no es el del proyecto'), alto: number('Píxeles') },
    required: ['proyecto'],
    run: (a) => estimate(str(a.proyecto, 'proyecto'), { ancho: optNum(a.ancho, 'ancho'), alto: optNum(a.alto, 'alto') }),
  },
  {
    name: 'primecut_lote',
    description:
      'Exporta VARIOS proyectos uno tras otro con los mismos ajustes: una lista de rutas, o todos los .primecut de una carpeta (por ejemplo, las versiones que dejó primecut_variantes). Hazlo solo cuando la persona lo pida. Si uno falla, sigue con los demás y lo dice. Nunca sobrescribe.',
    properties: {
      proyectos: list('Rutas de los proyectos'),
      carpeta: string('O una carpeta con proyectos'),
      destino: { ...string('Dónde dejar los videos (por defecto, «exportado» junto a cada proyecto)'), aliases: ['salida'] },
      preajuste: string('youtube, reels, cuadrado, audio, sinRecodificar o instantaneo'),
      formato: string('mp4, mov, mkv, webm, avi, mxf, gif, mp3, m4a, wav, flac u opus'),
      calidad: string('alta, media o ligera'),
      ancho: number('Píxeles'),
      alto: number('Píxeles'),
      fps: number('Cuadros por segundo'),
      minutos: number('Tiempo máximo por proyecto (60)'),
    },
    run: (a) => {
      const { proyectos: _projects, carpeta: _folder, destino: _target, minutos: _minutes, ...rest } = a
      const proyectos = optStrings(a.proyectos, 'proyectos')
      const carpeta = optStr(a.carpeta, 'carpeta')
      const destino = optStr(a.destino, 'destino')
      const minutos = optNum(a.minutos, 'minutos')
      const files = [...(proyectos ?? []), ...(carpeta ? core.projectsIn(carpeta) : [])]
      if (!files.length) throw new core.UsageError('Dame «proyectos» o una «carpeta» que tenga proyectos.')
      if (files.length > 50) throw new core.UsageError('Máximo 50 proyectos de una vez.')
      return files.map((file) => {
        try {
          return { proyecto: file, resultado: runActions(file, [{ accion: 'exportar', ...(destino ? { carpeta: destino } : {}), ...rest }], { minutes: minutos }) }
        } catch (error) {
          return { proyecto: file, error: (error as Error).message }
        }
      })
    },
  },
  {
    name: 'primecut_referencia',
    description:
      'Lee una imagen de referencia (una foto, una captura o un cuadro de video) y dice con números cómo recrearla: la paleta con sus porcentajes, el fondo, el acento y el segundo acento, si es oscura, dónde está la luz, el degradado de la biblioteca que más se le parece (con su material listo para pasarlo a una capa: material {tipo, diseno, color, color2, color3}) y los colores del texto. Con «guardar» (un nombre) deja ese degradado en la biblioteca propia, para pedirlo luego por su id. Para recrear una tipografía mira también la imagen y usa primecut_catalogo «fuentes».',
    properties: {
      imagen: string('Ruta de la imagen (o de un video: se lee su primer cuadro)'),
      colores: number('Cuántos colores buscar en la paleta (3 a 12; 6 por defecto)'),
      guardar: string('Nombre con el que guardar el degradado en la biblioteca propia'),
    },
    required: ['imagen'],
    run: (a) => {
      const found = analyze(core.file(str(a.imagen, 'imagen')), optNum(a.colores, 'colores') ?? 6)
      if (!optStr(a.guardar, 'guardar')) return found
      const material = materialFrom(found.degradado.material, undefined)!
      return { ...found, guardado: mine.saveMaterial(String(optStr(a.guardar, 'guardar')), material) }
    },
  },
  {
    name: 'primecut_biblioteca',
    description:
      'La biblioteca propia: todo lo que se guarda para volver a usarlo sin tocar el código, y que se exporta e importa como UN solo archivo JSON (versión 2). Está en Documentos/Prime Cut Pro/Biblioteca propia y se sincroniza con la aplicación abierta (si tiene Configuración → Agentes encendido). Qué guarda: materiales y acabados (degradados con tus colores), estilos de texto con su fusión, estilos de varios textos, elementos y TRANSICIONES (grupos de capas: textos, formas, piezas y capas de ajuste con efectos de cámara/brillo/desenfoque), movimientos de entrada, efectos (varios juntos), preajustes de clip, curvas de velocidad y plantillas (proyectos enteros: lo dibujado, sus fotos y sus videos y sonidos, que viajan en el paquete .zip). accion: listar; importarLetra {archivo} (una letra .ttf/.otf/.woff/.woff2 a tu biblioteca; devuelve su «fuente»); guardarMaterial {nombre, material: {tipo, diseno, color, color2, color3, …}}; guardarAcabado {nombre, colores: [#rrggbb hasta 4], relleno?, resplandor?: {color, tamano, fuerza}}; guardarEstiloDeTextos {nombre, proyecto, capas: [2 a 4 capas de texto]}; guardarEstiloDeTexto {nombre, proyecto, capa} (con su fusión: sale en «estiloDeProyecto»); guardarElemento {nombre, proyecto, capas, grupo?: Fondos|Interfaz|Textos|Transiciones}; guardarTransicion {nombre, proyecto, capas} (capas de ajuste y velos; se pone con {"elemento": id, "en": segundo}); guardarMovimiento {nombre, proyecto, capa} (sus claves del primer segundo y medio; sale como «trayecto»); guardarEfecto {nombre, proyecto, capa}; guardarPreajuste {nombre, proyecto, capa}; guardarCurva {nombre, puntos: [posición, velocidad, posición, velocidad…] (números seguidos, la posición de 0 a 1), curvatura?: [un número de -1 a 1 por punto]} (se pide con {"curvaDeVelocidad":"mi-…"}); guardarEfectoNuevo {nombre, parametros: {zoom: "1 + 0.3 * a * beat(t, 0.7, 5)", flash: "…"}} (un EFECTO NUEVO sin código: cada número del efecto con su fórmula en t y a; funciones sin cos tan abs sign floor ceil round sqrt exp log fract saw tri min max pow atan2 step clamp mix si hash beat; vale en la vista previa y en la exportación como los de fábrica, se pone con {"efectos":[{"efecto":"a-mi-…"}]}); guardarImagen {nombre, archivo} (una foto tuya que viaja dentro de la biblioteca y se pide con {"foto":"mi-img:…"}; las plantillas y elementos que guardas la llevan solas); guardarPlantilla {nombre, proyecto, nota?} (sale con primecut_plantillas y primecut_desde_plantilla); guardarMedio {nombre, archivo} (un video, sonido o foto grande: se copia a la carpeta «medios» de la biblioteca; guardarPlantilla ya copia solo los que use el proyecto, y desde_plantilla los trae); importar {archivo} (suma la biblioteca de otra persona o IA: un .json o un paquete .zip con sus videos y sonidos); exportar {archivo} (deja TODO para pasarlo: con extensión .zip o .primecutlib sale un paquete con biblioteca.json y medios/ con los videos, sonidos y fotos; con .json, solo la biblioteca); quitar {id o nombre}. Sonidos bajo demanda: un catálogo «sonidos-remotos.json» dice qué sonidos hay sin tenerlos; listarSonidos {buscar?, categoria?, limite?} devuelve los que faltan y las categorías con cuántos y su peso, y descargarSonidos {ids?, categoria?} baja esos ids (el «file» del catálogo) o una categoría entera a la biblioteca normal de sonidos; el catálogo se busca en PRIMECUT_REMOTE_SOUNDS o en la carpeta de sonidos y solo se aceptan https (o http en localhost/127.0.0.1), nombres seguros y tamaño y sha256 comprobados; un sonido ya descargado no se vuelve a bajar; importarCarpetaSonidos {carpeta} copia a la biblioteca los audios de una carpeta y sus subcarpetas, una categoría por carpeta (sin el número inicial), sin pisar lo que ya está. Lo guardado sale en los catálogos (primecut_catalogo «biblioteca», «transiciones», «materiales», «recorridos») y en la aplicación (Texto, Materiales, Animaciones, Plantillas y Gráficos → De plantillas). Todo lo que entra por fuera se revisa: sin fotos, videos ni rutas de tu equipo.',
    properties: {
      accion: { type: 'string', enum: ['listar', 'importarLetra', 'guardarMaterial', 'guardarAcabado', 'guardarEstiloDeTextos', 'guardarEstiloDeTexto', 'guardarElemento', 'guardarTransicion', 'guardarMovimiento', 'guardarEfecto', 'guardarPreajuste', 'guardarCurva', 'guardarEfectoNuevo', 'guardarImagen', 'guardarMedio', 'guardarPlantilla', 'importar', 'exportar', 'quitar', 'listarSonidos', 'descargarSonidos', 'importarCarpetaSonidos'] },
      nombre: string('Cómo se llama lo que se guarda'),
      material: { type: 'object', description: 'El material: tipo (cristal, liquido, metal, degradado, borde…), diseno, color, color2, color3 y sus números' },
      colores: { type: 'array', items: { type: 'string' }, description: 'Los colores #rrggbb del acabado (de uno a cuatro)' },
      parametros: { type: 'object', description: 'Un efecto nuevo: cada número del efecto (zoom, dx, dy, angle, blur, flash, dark, saturation, contrast, hue, fish, zblur, chroma, wave…) con su fórmula en t (segundos) y a (intensidad 0..1), p. ej. {"zoom": "1 + 0.3 * a * beat(t, 0.7, 5)"}' },
      relleno: string('El relleno de la forma del acabado (angulo, radial…)'),
      resplandor: { type: 'object', description: 'Resplandor del acabado: {color, tamano, fuerza}' },
      puntos: { type: 'array', items: { type: 'number' }, description: 'Puntos de la curva de velocidad como pares seguidos: posición (0 a 1), velocidad, posición, velocidad…' },
      curvatura: { type: 'array', items: { type: 'number' }, description: 'Opcional, un número por punto: cuánto se dobla el tramo que empieza ahí (-1 a 1; 0 suave, positivo cambia de golpe al principio, negativo se dispara al final)' },
      grupo: { type: 'string', enum: ['Fondos', 'Interfaz', 'Textos', 'Transiciones'], description: 'Dónde sale el elemento en Gráficos → De plantillas' },
      proyecto: project,
      capa: string('La capa: su nombre o su número (como en primecut_ver)'),
      capas: { type: 'array', items: { anyOf: [{ type: 'number' }, { type: 'string' }] }, description: 'Las capas (nombres o números)' },
      nota: string('Una frase que describe la plantilla'),
      archivo: { ...string('Ruta del archivo JSON a importar o exportar, o de la letra que se importa'), aliases: ['salida'] },
      id: string('El id o nombre de lo que se quita (mira «listar»)'),
      buscar: string('En los sonidos bajo demanda, texto a buscar en el grupo o el nombre'),
      categoria: string('En los sonidos bajo demanda, solo una categoría (su nombre exacto, como sale en «listarSonidos»)'),
      limite: number('En los sonidos bajo demanda, cuántos devolver (60 por defecto; de 1 a 500)'),
      ids: list('En los sonidos bajo demanda, ids (el «file» del catálogo) que se descargan'),
      carpeta: string('En importarCarpetaSonidos, la carpeta del equipo con los audios (también sus subcarpetas)'),
    },
    required: ['accion'],
    run: (a) => {
      const action = String(str(a.accion, 'accion'))
      if (action === 'listarSonidos') {
        return remoteSounds.listRemote({ buscar: optStr(a.buscar, 'buscar'), categoria: optStr(a.categoria, 'categoria'), limite: optNum(a.limite, 'limite') })
      }
      if (action === 'descargarSonidos') {
        return remoteSounds.downloadRemote({ ids: optStrings(a.ids, 'ids'), categoria: optStr(a.categoria, 'categoria'), limite: optNum(a.limite, 'limite') })
      }
      if (action === 'importarCarpetaSonidos') {
        return remoteSounds.importSoundFolder(String(optStr(a.carpeta, 'carpeta') ?? fail('Falta «carpeta»: di qué carpeta del equipo importar.')))
      }
      if (action === 'listar') return mine.listMine()
      if (action === 'importarLetra') {
        const file = core.file(String(optStr(a.archivo, 'archivo') ?? fail('Falta «archivo»: la ruta de la letra.')))
        return { ...letras.importFont(file), uso: 'Pon ese «fuente» en una capa de texto o en «fuente» de una pieza. Sale en primecut_catalogo con que "fuentes".' }
      }
      if (action === 'quitar') return mine.removeMine(String(optStr(a.id, 'id') ?? optStr(a.nombre, 'nombre') ?? ''))
      if (action === 'guardarMaterial') return mine.saveMaterial(String(optStr(a.nombre, 'nombre') ?? ''), materialFrom(a.material, undefined) ?? fail('Falta «material».'))
      if (action === 'guardarAcabado') {
        const glow = a.resplandor as { color?: string; tamano?: number; fuerza?: number } | undefined
        return mine.saveFinish(String(optStr(a.nombre, 'nombre') ?? ''), {
          colors: (a.colores ?? []) as string[],
          ...(optStr(a.relleno, 'relleno') ? { paint: String(optStr(a.relleno, 'relleno')) } : {}),
          ...(glow?.color ? { glow: { color: glow.color, size: glow.tamano ?? 0.03, strength: glow.fuerza ?? 0.6 } } : {}),
        })
      }
      if (action === 'guardarCurva') {
        const flat = ((a.puntos ?? []) as number[]).map(Number)
        const bends = ((a.curvatura ?? []) as number[]).map(Number)
        return mine.saveCurve(String(optStr(a.nombre, 'nombre') ?? ''), Array.from({ length: Math.floor(flat.length / 2) }, (_, n) => point(flat[2 * n], flat[2 * n + 1], bends[n])))
      }
      if (action === 'importar') return mine.importFile(String(optStr(a.archivo, 'archivo') ?? fail('Falta «archivo».')))
      if (action === 'exportar') return mine.exportFile(String(optStr(a.archivo, 'archivo') ?? fail('Falta «archivo».')))
      if (action === 'guardarEfectoNuevo') return mine.saveNewEffect(String(optStr(a.nombre, 'nombre') ?? ''), (a.parametros ?? fail('Falta «parametros».')) as Record<string, string>)
      if (action === 'guardarMedio') return mine.saveMedia(String(optStr(a.nombre, 'nombre') ?? ''), core.file(String(optStr(a.archivo, 'archivo') ?? fail('Falta «archivo».'))))
      if (action === 'guardarImagen') return mine.saveImage(String(optStr(a.nombre, 'nombre') ?? ''), core.file(String(optStr(a.archivo, 'archivo') ?? fail('Falta «archivo».'))))
      if (action === 'guardarPlantilla') return mine.saveProject(String(optStr(a.nombre, 'nombre') ?? ''), String(optStr(a.nota, 'nota') ?? ''), core.file(str(a.proyecto, 'proyecto')))
      const session = core.load(core.file(str(a.proyecto, 'proyecto')))
      const ordered = core.ordered(session)
      const pick = (which: number | string): Item => (typeof which === 'number' || /^\d+$/.test(String(which)) ? ordered[Number(which) - 1] : session.items.find((i) => i.name === which)) ?? fail(`No encuentro la capa «${which}».`)
      const many = () => ((a.capas ?? []) as (number | string)[]).map(pick)
      const one = () => pick(String(optStr(a.capa, 'capa') ?? (a.capas as (number | string)[] | undefined)?.[0] ?? fail('Falta «capa».')))
      if (action === 'guardarEstiloDeTextos') return mine.savePack(String(optStr(a.nombre, 'nombre') ?? ''), many())
      if (action === 'guardarEstiloDeTexto') return mine.saveTextStyle(String(optStr(a.nombre, 'nombre') ?? ''), one())
      if (action === 'guardarElemento') return mine.saveElement(String(optStr(a.nombre, 'nombre') ?? ''), (['Fondos', 'Interfaz', 'Textos', 'Transiciones'].includes(String(optStr(a.grupo, 'grupo'))) ? optStr(a.grupo, 'grupo') : 'Interfaz') as 'Interfaz', many(), session.format === 'auto' ? '16:9' : String(session.format))
      if (action === 'guardarTransicion') return mine.saveElement(String(optStr(a.nombre, 'nombre') ?? ''), 'Transiciones', many(), session.format === 'auto' ? '16:9' : String(session.format))
      if (action === 'guardarMovimiento') return mine.saveMove(String(optStr(a.nombre, 'nombre') ?? ''), one())
      if (action === 'guardarEfecto') return mine.saveEffect(String(optStr(a.nombre, 'nombre') ?? ''), one())
      if (action === 'guardarPreajuste') return mine.savePreset(String(optStr(a.nombre, 'nombre') ?? ''), one())
      return fail('«accion» no válida: mira la descripción de la herramienta.')
    },
  },
  {
    name: 'primecut_plugins',
    description:
      'Plugins: herramientas automatizadas con ajustes y vista previa (módulo «Plugins» de la aplicación). Acciones: listar (los de serie y los propios); ver {plugin} (sus ajustes, valores posibles y lo que hace); probar {plugin, ajustes} (en qué capa, capa nueva o transición se convierte); crear {definicion} (un plugin nuevo: va a la biblioteca propia y sale en la aplicación; el formato está en primecut_guia tema «plugins»); instalar {archivo} (los de un .pcp o .json que te pasen); exportar {plugin, archivo} (lo guarda como .pcp, el formato propio: con doble clic se instala; o como .json si la ruta lo pide); quitar {plugin} (uno propio). La carpeta «Plugins» de Documentos también instala: cada .pcp o .json que se copie ahí sale en «listar». Un plugin lleva autor y version («1.2»): al instalar uno con el mismo id, se avisa de la actualización. En capas.json se usa con {"plugin":"id","ajustesDelPlugin":{…}}: si crea una capa, esa capa; si cambia una capa, junto con «editar»; si es una transición, con «principal».',
    properties: {
      accion: { type: 'string', enum: ['listar', 'ver', 'probar', 'crear', 'instalar', 'exportar', 'quitar'] },
      archivo: string('Con instalar: el .pcp (o .json) del plugin; con exportar: dónde guardarlo (.pcp, o .json; sin ruta, «id.pcp» aquí)'),
      plugin: string('El id o el nombre del plugin (mira «listar»)'),
      ajustes: { type: 'object', description: 'Valores de sus ajustes por id, p. ej. {"direccion":"left","duracion":1.2}' },
      definicion: { type: 'object', description: 'El plugin nuevo: {id, nombre, grupo, descripcion, ajustes: [{id, tipo, nombre, valor, opciones, min, max, paso, unidad, si}], acciones: [{si, capa | nuevaCapa | corte}]}' },
    },
    required: ['accion'],
    run: (a) => {
      const action = String(str(a.accion, 'accion'))
      if (action === 'listar') return plugins.listPlugins()
      if (action === 'ver') return plugins.describePlugin(plugins.findPlugin(optStr(a.plugin, 'plugin') ?? fail('Falta «plugin».')))
      if (action === 'probar') return plugins.tryPlugin(optStr(a.plugin, 'plugin') ?? fail('Falta «plugin».'), a.ajustes)
      if (action === 'crear') return plugins.savePlugin(a.definicion ?? fail('Falta «definicion»: el plugin entero en JSON.'))
      if (action === 'instalar') return plugins.installPluginFile(optStr(a.archivo, 'archivo'))
      if (action === 'exportar') return plugins.exportPluginFile(optStr(a.plugin, 'plugin') ?? fail('Falta «plugin».'), optStr(a.archivo, 'archivo'))
      if (action === 'quitar') {
        const id = String(optStr(a.plugin, 'plugin') ?? fail('Falta «plugin».'))
        if (!mine.readMine().plugins.some((p) => p.id === id)) fail(plugins.folderPlugins().some((p) => p.id === id) ? `«${id}» está en la carpeta Plugins (${plugins.pluginFolder()}): para quitarlo, borra su .json.` : `«${id}» no es un plugin propio: los de serie no se quitan.`)
        return mine.removeMine(id)
      }
      return fail('«accion» no válida: listar, ver, probar, crear, instalar, exportar o quitar.')
    },
  },
  {
    name: 'primecut_en_vivo',
    description:
      'Maneja la aplicación que la persona tiene abierta (necesita Configuración → Agentes encendido). Órdenes: estado (dice también fondoVisor: negro o cuadricula, el fondo que se ve en el visor; se cambia pulsando «Fondo negro» o «Transparencia (cuadrícula)» y es solo de la vista; y distribucion, la de la ventana); distribucion {id} (sin id dice la de ahora y las que hay; con id la cambia: classic, rail, railRight, reels, reelsRight, mirror o focus; «reels» y «reelsRight» ponen el visor vertical a todo lo alto a un lado, con el inspector en el centro; las de barra llevan Inicio, Configuración, Importar y Guardar en la columna de módulos; es solo de la vista y la persona la ve en el botón junto a «Agentes»); captura (ves la ventana); controles (botones y campos visibles); pulsar {nombre, n}; clic, doble, derecho {x, y}; arrastrar {x, y, aX, aY}; rueda {x, y, cuanto: puntos, + hacia abajo} para ver lo que no cabe; escribir {texto}; tecla {texto: «Ctrl+Z», «Space»…}; ir {en}; reproducir; pausar; seleccionar {capas, principal} (vacío quita); deshacer; rehacer; guardar; proyectos; abrir {id}; nuevo {nombre}; abrirArchivo {ruta}; importar {rutas} (mete archivos en el proyecto sin ventanas de Windows). Para exportar usa primecut_exportar con proyecto «abierto». Para cambiar el montaje usa las demás herramientas con proyecto «abierto»: es más exacto que hacer clic. Las coordenadas son puntos de la captura.',
    properties: {
      orden: { type: 'string', enum: ['estado', 'captura', 'controles', 'pulsar', 'clic', 'doble', 'derecho', 'arrastrar', 'rueda', 'escribir', 'tecla', 'distribucion', 'ir', 'reproducir', 'pausar', 'seleccionar', 'deshacer', 'rehacer', 'guardar', 'proyectos', 'abrir', 'nuevo', 'abrirArchivo', 'importar'] },
      x: number('Punto de la captura'),
      y: number('Punto de la captura'),
      aX: number('Hasta dónde arrastrar'),
      aY: number('Hasta dónde arrastrar'),
      cuanto: number('Cuánto desplaza la rueda, en puntos'),
      nombre: string('Nombre del control (pulsar) o del proyecto nuevo'),
      n: number('Cuál, si hay varios iguales (desde 1)'),
      texto: string('Lo que se escribe, o la tecla'),
      en: number('Segundo'),
      capas: { type: 'array', items: { anyOf: [{ type: 'number' }, { type: 'string' }] }, description: 'Números o nombres de capa' },
      principal: number('Clip de la pista principal'),
      id: string('Proyecto (ver orden «proyectos») o distribución (orden «distribucion»)'),
      ruta: string('Archivo .primecut (abrirArchivo)'),
      rutas: list('Videos, fotos o sonidos para importar'),
    },
    required: ['orden'],
    run: (a) => live.command({ ...a, orden: str(a.orden, 'orden') }),
  },
  {
    name: 'primecut_abrir',
    description: 'Abre el proyecto en la aplicación Prime Cut Pro (se abre una copia en «Tus proyectos») para que la persona lo vea y lo retoque.',
    properties: { proyecto: project },
    required: ['proyecto'],
    run: (a) => core.openInApp(str(a.proyecto, 'proyecto')),
  },
  ...TOOLS_INTERFAZ,
  ...TOOLS_SVG,
  ...TOOLS_ESTUDIAR,
  ...TOOLS_ANIMAR,
  ...TOOLS_INTRO,
  ...TOOLS_LOTTIE,
  ...TOOLS_WEB,
  ...TOOLS_TABLEROS,
  ...TOOLS_SERVIDOR,
  ...TOOLS_CODIGO((proyecto) => call('primecut_exportar', { proyecto })),
  gateTool(
    () => TOOLS,
    (name, args) => call(name, args),
  ),
]

/** Comprueba lo básico de lo que llega antes de ejecutar. */
/** Lo que no tiene sentido sobre el proyecto abierto. */
const NOT_OPEN: Record<string, string> = {
  primecut_nuevo: 'Para crear uno en la aplicación: primecut_en_vivo con orden «nuevo».',
  primecut_desde_plantilla: 'Crea la plantilla en un archivo y ábrela con primecut_en_vivo, orden «abrirArchivo».',
  primecut_abrir: 'Ya está abierto.',
  primecut_versiones: 'En el proyecto abierto se deshace con Ctrl+Z: primecut_en_vivo con orden «deshacer».',
  primecut_lote: 'Pásame las rutas de los archivos, no «abierto».',
}

/**
 * Los últimos proyectos con que se trabajó en este proceso (el servidor MCP vive toda la sesión). Si una orden llega
 * sin «proyecto», el error dice cuál era: en la prueba «Widgets», DeepSeek lo olvidó dos veces dentro de primecut_mas.
 */
const recent: string[] = []

function tidied(tool: Tool, args: unknown): Args {
  try {
    const given = tidy(tool, args)
    const file = typeof given.proyecto === 'string' ? given.proyecto.trim() : ''
    if (file) recent.splice(0, recent.length, file, ...recent.filter((f) => f !== file).slice(0, 2))
    return given
  } catch (e) {
    if (!(e instanceof core.UsageError) || !/^Falta «proyecto»/.test(e.message) || !recent.length) throw e
    throw new core.UsageError(`${e.message} ${recent.length > 1 ? 'Los últimos' : 'El último'} con que trabajaste: ${recent.map((f) => `«${f}»`).join(', ')}.`)
  }
}

export function call(name: string, args: unknown = {}): unknown {
  const tool = TOOLS.find((t) => t.name === resolveTool(name, TOOLS.map((x) => x.name)))!
  const given = tidied(tool, args)
  // Un fallo ajeno al uso (un error del código) también llega con la orden que lo causó.
  const explained = (e: unknown): never => {
    if (e instanceof core.UsageError) throw e
    throw new core.UsageError(`«${tool.name}» falló por dentro: ${(e as Error).message}. Revisa los datos que mandaste; si son correctos, es un fallo de Prime Cut Pro: cuéntaselo a la persona.`)
  }
  const guarded = <T>(run: () => T): T => {
    try {
      return run()
    } catch (e) {
      return explained(e)
    }
  }
  const run = (data: typeof given) => {
    protect(tool.name, data)
    const out = tool.run(data)
    // Alguna orden responde en diferido (arrancar el servidor del navegador): quien llama la espera.
    return out instanceof Promise ? out.then((result) => followUp(tool.name, data, result), explained) : followUp(tool.name, data, out)
  }
  if (typeof given.proyecto !== 'string' || given.proyecto.trim().toLowerCase() !== live.OPEN) return guarded(() => run(given))
  if (NOT_OPEN[tool.name]) throw new core.UsageError(NOT_OPEN[tool.name])
  if (tool.name === 'primecut_ajustes' && given.nombre !== undefined) throw new core.UsageError('El nombre del proyecto abierto se lo cambia la persona.')
  return guarded(() => live.onOpen((file) => run({ ...given, proyecto: file })))
}
