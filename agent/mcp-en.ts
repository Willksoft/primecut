/**
 * El servidor MCP en inglés (PRIMECUT_IDIOMA=en): las instrucciones de arranque y la descripción de las órdenes que
 * salen en tools/list y de cada uno de sus datos. Los nombres (órdenes, datos, temas) siguen en español porque son la
 * API. Una orden que no esté aquí sale con su texto en español; la prueba exige que las del perfil compacto estén.
 */
import type { Schema, Tool } from './toolkit.ts'
import { TOOLS_EN_RESTO } from './mcp-en-resto.ts'

export const INSTRUCTIONS_EN =
  'Creates and edits Prime Cut Pro .primecut projects and recreates reference videos as editable layers. Tool, parameter and topic names are Spanish (they are the API); descriptions are in English. If something fails or you do not know where to start, call primecut_diagnostico and read primecut_guia with tema «problemas». To recreate or build a video, read ONLY primecut_guia with tema «recrear»: the route, the units, the traps and what is forbidden. Topics «lecciones» and «estandares» are for reference when needed (Spanish). ' +
  'Search with primecut_catalogo before using a piece type, style, shape or filter; look at the sampler (primecut_muestrario) when choosing by sight. If a piece is missing, create it with primecut_crear_pieza (guide «crear»); never paste crops of the video. ' +
  'Subtitles, voice, silences, stabilizing, reversing and everything else the app does go through primecut_acciones; export (primecut_exportar) only when asked. ' +
  'With the app open and a new job, first create a new project in the window (primecut_en_vivo, order «nuevo» with a name) and work on «abierto»; never on the project the person already had open unless they ask. ' +
  'Layers are numbered as in primecut_ver and the numbering changes when you add or remove. Look at your work with primecut_ver_cuadros or primecut_comparar; exporting is done by the person in the app (primecut_abrir).'

const PROJECT = 'Path of the .primecut file, or «abierto»: the one the person has open in the app (Settings → Agents must be on)'
const VIDEO = 'Path of the reference video'
const CROP = 'Area of the video that matters: «x,y,width,height» from 0 to 1 (e.g. when the video sits inside a frame)'
const INSIDE = 'To see or change what is INSIDE a compound clip: number or name of its layer, or «principal:N»'
const OVERWRITE = 'Allow replacing a file that already exists'
const FORMAT = 'Aspect ratio (16:9, 9:16, 1:1, 4:5…)'

interface English {
  description: string
  props: Record<string, string>
}

const TOOLS_EN_PERFIL: Record<string, English> = {
  primecut_guia: {
    description:
      'When starting a motion graphics video read ONLY the topic «recrear»: the exact route (analyze → measure → sampler → layers per scene → track → compare → review), the units, the traps and what is forbidden. The other topics are for reference: «estandares» (timing and composition), «lecciones» (real mistakes, when something looks off), «piezas» and «formato». «herramientas» gives one line per tool, and its detail only with herramienta: name. In English mode «guia», «recrear» and «acciones» come in English; the rest are Spanish.',
    props: {
      tema: 'What to read: recrear (start here to recreate), crear (when a piece is missing and must be drawn with a script), guia (general method), estandares, lecciones, piezas (index by family; with «grupo» or «buscar», only that family), formato, problemas, herramientas (short list, or detail with «herramienta»), sonidos and, with the code, ampliar and desarrollo',
      herramienta: 'With tema «herramientas»: the name of the tool whose detail you want (e.g. primecut_capas)',
      grupo: 'With tema «piezas»: one family of the index (e.g. Cristal)',
      buscar: 'With tema «piezas»: words of the type, name or family (e.g. orbe)',
    },
  },
  primecut_analizar_video: {
    description: 'First step to recreate a reference video: size, duration, seconds where it cuts, sound hits and a sheet of frames with their second. If the video records a screen (only one area changes), it gives that area and the cuts inside it («pantallaGrabada»).',
    props: { video: VIDEO, recorte: CROP, cuantos: 'Frames in the sheet (24)' },
  },
  primecut_cuadros_video: {
    description: 'Sheet of frames from a stretch of the reference video, to measure positions, sizes and motion. Each frame carries its exact number and second. For a transition or a gesture, «cadaCuadros» 1 (every frame between desde and hasta); to measure each image once, the «cuadros» given by primecut_cadencia.',
    props: {
      video: VIDEO,
      desde: 'Start second',
      hasta: 'End second',
      cada: 'One frame every so many seconds',
      cadaCuadros: 'Or one of every so many frames between desde and hasta (1 = all)',
      cuadros: 'Or the exact frame numbers (from 0)',
      segundos: 'Or the exact seconds',
      recorte: CROP,
      ancho: 'Width of each frame in pixels (270)',
      columnas: 'Frames per row (6)',
    },
  },
  primecut_cadencia: {
    description: 'Which frames of the video bring a new image and how long each lasts. Many 60 fps videos are animated at 12, 16 or 24 images per second, and each scene has its own rhythm: this tells which frames to measure (one per image; all of them in transitions) and where the keys go (at the start of each image, held until the next). It also gives the cuts and the still stretches.',
    props: { video: VIDEO, desde: 'Start second (0)', hasta: 'End second (the video’s end)', recorte: CROP, umbral: 'Share of pixels that must change to count as a new image (0.001)' },
  },
  primecut_capas: {
    description: 'Creates, changes and removes many layers at once, with all their properties: shapes, texts, photos, videos, sounds, pieces and adjustment layers, with materials (metal, glass), keyframes, properties, changing colors, masks, chroma key, blending, color, speed and transitions. See the format in primecut_guia. New layers stack in the given order (bottom first); order can also be set with «encima»/«debajo» and, if a track is taken or invalid, the layer moves to the nearest free one and you are told.',
    props: {
      proyecto: PROJECT,
      capas: 'List of layers; «editar»: number or name to change one that already exists',
      reemplazar: 'Remove every layer first',
      dentro: INSIDE,
      probar: 'Check only: applies the list and says whether it would work or what fails, but saves NOTHING. Use it with big lists before applying them',
    },
  },
  primecut_ver_cuadros: {
    description: 'LOOK at how the project turns out: the app paints the requested seconds (without exporting the video) and returns a sheet of images.',
    props: { proyecto: PROJECT, segundos: 'Exact seconds', desde: 'Or a stretch: start', hasta: 'End', cuantos: 'How many to spread (9)', ancho: 'Width of each frame (260)', columnas: 'Frames per row (6)' },
  },
  primecut_comparar: {
    description: 'Rows with the original frame, your project (at the exact instant the export paints it) and their difference (white = different), with mean difference and SSIM. With «zona» it zooms into the same part of both and says how far to «mover» yours (x and y in layer units, subpixel) to land on the original: keep the zone tight around one thing. «cuadros»: exact frames of the original.',
    props: {
      proyecto: PROJECT,
      video: VIDEO,
      cuadros: 'Exact frame numbers of the original (from 0)',
      segundos: 'Or exact seconds',
      desde: 'Or a stretch: start',
      hasta: 'End',
      cada: 'One frame every so many seconds of the stretch',
      cuantos: 'How many pairs to spread (9)',
      zona: 'The part to zoom into: «x,y,width,height» from 0 to 1 of the frame (0.25,0.3,0.5,0.4)',
      tinta: 'With a «zona» tight around a text on a flat background: measures its ink in both and says by how much to multiply its «letra», how far to move it and whether it is wider or bolder',
      diferencia: 'Add the difference image (yes by default)',
      recorte: CROP,
      ancho: 'Width of each image (320 landscape, 200 portrait)',
    },
  },
  primecut_catalogo: {
    description: 'Searches the Prime Cut Pro catalog: animated pieces (by words and family), families, text styles, notification apps, filters and effects, and sounds from the user’s library. Use it before adding anything so you do not invent names.',
    props: {
      que: 'What to list (pieces by default)',
      buscar: 'Words to search',
      grupo: 'Only one family of pieces, e.g. Cristal or Notificaciones',
      limite: 'Maximum results (60)',
      completo: 'Return everything without trimming (compact by default: under 6,000 characters, and it says how many are left)',
    },
  },
  primecut_muestrario: {
    description: 'A single sheet with up to 12 pieces drawn by the app (no window) on a chosen background, with their id below. Choose by sight, not by name. With «buscar» it takes the catalog pieces that match.',
    props: {
      piezas: 'Up to 12 pieces: the type, or { tipo, colores, texto, diseno }',
      buscar: 'Or a catalog word (e.g. orbe, esfera, burbuja)',
      fondo: 'Color #rrggbb or negro, blanco, gris, azul or claro (almost black by default)',
      formato: 'Format of the sheet (16:9)',
      columnas: 'How many per row (3)',
    },
  },
  primecut_pieza: {
    description: 'Detail of a piece: default texts, what the second text is, colors, duration and whether it takes a logo or photos.',
    props: { tipo: 'Type of the piece, e.g. nt-stack' },
  },
  primecut_nuevo: {
    description: 'Creates an empty project (.primecut) with its default black background (it is not a file: it grows with whatever you put on top).',
    props: { proyecto: PROJECT, nombre: 'Name of the project', formato: 'Aspect ratio (16:9)', segundos: 'Initial duration (10)', sobrescribir: OVERWRITE },
  },
  primecut_ver: {
    description: 'Summarizes a project without filling the context: main track, number of layers by type and one short row per layer (times, track and what it is). With «capa» (or «capas», several at once), all their details; with «desde»/«hasta», only that stretch. To see the drawing, primecut_ver_cuadros.',
    props: {
      proyecto: PROJECT,
      capa: 'Number (from primecut_ver) or name',
      capas: 'Several: numbers or names',
      dentro: INSIDE,
      desde: 'Only the layers visible from this second',
      hasta: 'Only the layers visible until this second',
    },
  },
  primecut_crear_pieza: {
    description:
      'Creates an own piece: a JavaScript script that draws the frame and is saved in the project. Only when the catalog and the sampler do not have what you need. Before saving it is tested at several seconds: errors with line and column, steps, the settings it declares and warnings (drew nothing, goes out of frame, declares no settings). «ajustes» {name: value} sets its controls without rewriting the code; «ver» adds the app’s frame sheet; «guardarComo» keeps it in the library. To change one: {proyecto, editar: layer, codigo} or {proyecto, editar: layer, ajustes}. Guide: primecut_guia, tema «crear».',
    props: {
      proyecto: PROJECT,
      nombre: 'Name of the layer',
      codigo: 'The full script; it can also come in «archivo» (.js)',
      archivo: 'Path of a .js file with the script',
      editar: 'The own piece to change instead of creating another: its name (does not change when layers move) or its number in primecut_ver',
      texto: 'Main text (variable «texto»)',
      segundoTexto: 'Second text (variable «segundo»)',
      colores: 'Colors #rrggbb (variable «colores»; the first one is «color»)',
      valor: 'Number of the layer (variable «valor»)',
      fotos: 'Photos: paths on the computer or from the catalog («muestra:name», primecut_catalogo que: fotos; «mi-img:name» from the library). The script asks for them with foto(i, x, y, w, h, radius)',
      en: 'Second it starts',
      hasta: 'Second it ends',
      x: 'Horizontal center, 0 to 1 (0.5 does not shift)',
      y: 'Vertical center, 0 to 1 (0.5 does not shift)',
      tamano: 'Scale of the piece (1 = as it comes)',
      detras: 'Put it behind the cut-out person',
      ver: 'Seconds you want to see drawn by the app',
      guardarComo: 'Name to also save it in the own library',
      ajustes: 'Values of the piece’s controls: {setting name: value}. Also works with «editar» without sending the code.',
      pista: 'Track of the layer, as in primecut_capas',
      estela: 'Motion blur: 0 none, 1 normal, up to 6 (long trails). Own pieces come with 3',
      claves: 'Keyframes of the layer, as in primecut_capas: [{en, x, y, escala, giro, opacidad}] in video seconds',
    },
  },
  primecut_exportar: {
    description: 'Exports the project’s video to a file. Do it only when the person asks. It never overwrites: if the name exists, it numbers it.',
    props: {
      proyecto: PROJECT,
      carpeta: 'Where to save it («exportado» next to the project by default)',
      nombre: 'File name, without extension',
      preajuste: 'youtube, reels, cuadrado, audio, sinRecodificar, instantaneo, proresAlfa, webmAlfa or pngAlfa',
      formato: 'mp4, mov, mkv, webm, avi, mxf, gif, png (sequence), mp3, m4a, wav, flac or opus',
      calidad: 'alta, media or ligera (high, medium, light)',
      ancho: 'Pixels',
      alto: 'Pixels',
      fps: 'Frames per second',
      desde: 'Start second, to export a stretch',
      hasta: 'End second of the stretch',
      transparente: 'Transparent background (ProRes 4444, WebM VP9 or PNG sequence)',
      hdr: 'Keep the HDR of the originals (10-bit HEVC)',
      sonoridad: 'Sound loudness in LUFS, -30 to -5 (-14 social media, -23 TV)',
      canales: '"5.1"',
      minutos: 'Time limit (60)',
    },
  },
  primecut_intercambio: {
    description: 'Moves a project to other editors or brings an edit from them. accion: guardar (save) {proyecto, formato: xml|edl, archivo?} writes a Final Cut 7 XML (Premiere, DaVinci) or a CMX 3600 EDL; cuts, tracks, speed, volume and markers travel, NOT texts, pieces, effects or color (listed in «noViaja»). traer (bring) {archivo, proyecto?, fps?} creates a new .primecut from an .xml or .edl; «fps» is only needed for an EDL (30 if omitted). It never overwrites. The person does it in Settings → Project → «Other editors».',
    props: { accion: 'guardar or traer', proyecto: 'Path of the .primecut', formato: 'xml or edl', archivo: 'The .xml or .edl', fps: 'Frames per second of the EDL' },
  },
  primecut_diagnostico: {
    description: 'CALL IT when something does not respond or before starting on a new computer: checks Node, FFmpeg, curl, the app, the connection with the open window, the folders and the connected editors, says what each thing is for and how to fix what fails. If you get an error you do not understand, also read primecut_guia with tema «problemas».',
    props: {},
  },
  primecut_estudiar: {
    description: 'Studies the WHOLE reference video in ONE call (about a minute for 40 s) and returns the script to recreate it: every scene with desde/hasta, background color, elements with their box and color, how the main one moves, the texts read with Windows OCR (when available) with their second and box, and frame sheets. It brings the detail of all of them: do NOT repeat it scene by scene.',
    props: {
      video: VIDEO,
      recorte: CROP,
      escena: 'Only that scene (1, 2…), with bigger frames; usually not needed',
      maxElementos: 'Elements per scene (10 by default; at most 16)',
      seguir: 'Track the main element of each scene (yes by default)',
      ocr: 'Read the texts with Windows OCR (yes by default)',
    },
  },
  primecut_borrador: {
    description: 'START HERE when recreating a video: the app builds the project by itself from what it measures (backgrounds, shapes with their motion, spheres, icons, dots, texts with their moment, fitted font and box when they have one, and the sound), as editable layers. If it films a screen, it builds the still set and one «Pantalla N» per inner scene (see «pantallaGrabada»). Takes 2 to 4 minutes. Returns «porHacer»; then compare, fix and review: it is a draft.',
    props: {
      video: VIDEO,
      proyecto: 'Path of the .primecut project to create',
      recorte: CROP,
      sobrescribir: 'Replace the project if it exists',
      sonido: 'Add the video’s sound (yes by default)',
      ajustar: 'Draw and fit the font of the texts (yes by default)',
      formato: FORMAT,
    },
  },
  primecut_escenas: {
    description: 'Splits the reference video into scenes and creates an empty .primecut project per scene, with its duration, format and frames, plus a short text brief per scene ready for another agent with a clean context. Returns the path of each project and its brief. Join them afterwards with primecut_unir.',
    props: {
      video: VIDEO,
      carpeta: 'Where to leave the projects («escenas» next to the video by default)',
      prefijo: 'Name of the files (the video’s by default)',
      formato: FORMAT,
      fps: '24, 25, 30, 50 or 60; the video’s by default',
      recorte: CROP,
      maxEscenas: 'At most how many scenes (24 by default)',
      sobrescribir: 'Replace projects that already exist',
    },
  },
  primecut_unir: {
    description: 'Joins the scene projects (those from primecut_escenas) into one, each scene at its second. By default each scene becomes a named compound clip, editable with «dentro»; with «sueltas», its layers stay loose. Keeps media, materials, own pieces, photos and sounds.',
    props: {
      proyecto: PROJECT,
      escenas: 'Paths of the scene projects, in order',
      nombres: 'Name of each group/compound («Escena N» or the project’s by default)',
      sueltas: 'Put the layers loose instead of one compound per scene',
      formato: FORMAT,
      sobrescribir: 'Replace the target project if it exists',
    },
  },
  primecut_mas: {
    description: 'The gate to ALL Prime Cut Pro tools. Without data: one line per tool (including those not in tools/list). With «orden» and no «datos»: the detail of that tool (fields and types). With «orden» and «datos»: runs it, the same as calling it by name. Use it to discover and use everything that is not in sight, without losing any capability.',
    props: {
      orden: 'Name of the tool (e.g. primecut_acciones). Without it, lists them all.',
      datos: 'Data for that tool, as if you called it directly: {"proyecto": "…"}',
      detalle: 'With «orden»: true for the detail even if you send «datos» (does not run).',
    },
  },
}

/** Todas las órdenes: las del perfil compacto (arriba) y el resto (en «mcp-en-resto.ts»). */
export const TOOLS_EN: Record<string, English> = { ...TOOLS_EN_PERFIL, ...TOOLS_EN_RESTO }

/** Un esquema con su descripción en inglés (sin tocar el tipo ni lo demás). */
function withDescription(schema: Schema, text: string | undefined): Schema {
  return text === undefined ? schema : { ...schema, description: text }
}

/** La orden tal como se publica en inglés: misma forma, otros textos. Si no hay traducción, sale como está. */
export function inEnglish(tool: Tool): Tool {
  const en = TOOLS_EN[tool.name]
  if (!en) return tool
  return { ...tool, description: en.description, properties: Object.fromEntries(Object.entries(tool.properties).map(([k, v]) => [k, withDescription(v, en.props[k])])) }
}
