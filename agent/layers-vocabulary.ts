import { existsSync, readdirSync } from 'node:fs'
import { basename, dirname, extname, join } from 'node:path'
import { KINDS, LOOPS } from '../ui/src/model/anim.ts'
import { expressLoop, expressMotion } from '../ui/src/model/animexpress.ts'
import { ANIMATOR_PRESETS } from '../ui/src/model/animators.ts'
import { PARAMS, REST, TUNABLE } from '../ui/src/model/animfx.ts'
import { BLENDS } from '../ui/src/model/blend.ts'
import { CAMERA_PRESETS, MOVE_SECONDS, type CameraGroup, type CameraPreset } from '../ui/src/model/camera-presets.ts'
import { nextCameraName } from '../ui/src/model/cameras.ts'
import { allCaptionLooks } from '../ui/src/model/captionlooks.ts'
import { SUBTITLE_STYLES } from '../ui/src/model/captions.ts'
import { textCaptionKind, textCaptions } from '../ui/src/model/textcaptions.ts'
import { WORD_LOOKS, wordKind } from '../ui/src/model/wordcaptions.ts'
import type { Item } from '../ui/src/model/connected.ts'
import { CURVES as MOTION_CURVES } from '../ui/src/model/curves.ts'
import { FORMULA_FUNCTIONS } from '../ui/src/model/formula.ts'
import { TRANSITIONS } from '../ui/src/model/fx.ts'
// Registra las transiciones propias (k-…) en el mismo catálogo que las de FFmpeg.
import '../ui/src/model/ktrans.ts'
import { GRADIENTS, ORBS } from '../ui/src/model/gradients.ts'
import type { Graphic } from '../ui/src/model/graphics.ts'
import { ICON_NAMES, iconShape, isIconKind, spanishFor } from '../ui/src/model/icons.ts'
import { kitKind } from '../ui/src/model/kit.ts'
import { BUTTON_MOVES, buttonSign } from '../ui/src/model/kit-buttons.ts'
import { allMaterials, projectLibrary } from '../ui/src/model/library.ts'
import { SHAPES as MASK_SHAPES } from '../ui/src/model/mask.ts'
import { materialOf, METALS, type Material } from '../ui/src/model/material.ts'
import { movesOf, type Slot } from '../ui/src/model/motion.ts'
import { PATH_PRESETS } from '../ui/src/model/path-presets.ts'
import { CAMERA_PROPS, PROPS, propsFor } from '../ui/src/model/props.ts'
import { CURVES as SPEED_CURVES } from '../ui/src/model/ramp.ts'
import { MOVES, SHAPE_ENTRIES, type Shape, type ShapeContour } from '../ui/src/model/shapes.ts'
import { fieldOfView, MAX_LENS, MIN_LENS } from '../ui/src/model/solid3d.ts'
import { PACKS } from '../ui/src/model/textpacks.ts'
import { newClip } from '../ui/src/model/timeline.ts'
import { fontFamilyKey, FONTS, styled, TITLE } from '../ui/src/model/title.ts'
import { loadMine, mineCurves, styleId } from './biblioteca.ts'
import * as core from './core.ts'
import { color, fail, handlesOf, MATERIALS, MATERIAL_NUMBERS, number, optWord, PAINTS, plain, remember, SLOT_NAMES, unknownIn, within, word, type Spec } from './layers-common.ts'
import { ANIMATOR_NUMBERS, ANIMATOR_WORDS, CYCLE_SHAPES_ES, CURVES_ES, EASES_ES, ORDERS_ES, SHAPES_ES, UNITS_ES } from './layers-text.ts'
import { ownFontCatalog } from './tools-letras.ts'
import { installedFonts } from './systemfonts.ts'

/** Las fotos de ejemplo que se pueden poner en una forma. */
export function samplePhotos(): string[] {
  const list = (folder: string, prefix: string) => {
    // En la aplicación instalada las muestras están con la interfaz compilada; si esta parte va en
    // una carpeta aparte, se buscan junto a la aplicación que se use.
    const places = [
      join(core.ROOT, 'ui', 'public', 'muestras', folder),
      join(core.ROOT, 'ui', 'muestras', folder),
      ...core.appCommands().map(([exe, args]) => join(dirname(args[0] ?? exe), 'ui', 'muestras', folder)),
    ]
    const found = places.find((path) => existsSync(path))
    return found ? readdirSync(found).filter((f) => f.endsWith('.webp')).map((f) => `${prefix}:${basename(f, extname(f))}`) : []
  }
  return [...list('fotos', 'muestra'), ...list('caras', 'cara')]
}

/**
 * Las fotos de una pieza, como las de una forma: rutas del equipo, de ejemplo del catálogo
 * («muestra:nombre», «cara:c01») o de la biblioteca propia («mi-img:nombre»). Las rutas las
 * comprueba el núcleo al guardarlas.
 */
export function fotosDePieza(valor: unknown): string[] {
  const lista: unknown[] = Array.isArray(valor) ? valor : fail('«fotos» es una lista: rutas de fotos o fotos del catálogo («muestra:nombre»).')
  const ejemplo = new Set(samplePhotos())
  return lista.map((v, i) => {
    const foto = word(v, `fotos[${i + 1}]`).trim()
    if (foto.startsWith('mi-img:'))
      return loadMine().imagenes.some((m) => `mi-img:${m.id}` === foto) ? foto : fail(`No existe la foto propia «${foto}». Mira primecut_biblioteca listar (fotos).`)
    if (core.FOTO_CON_NOMBRE.test(foto)) return ejemplo.has(foto) ? foto : fail(`No existe la foto de ejemplo «${foto}». Búscalas en el catálogo con «fotos».`)
    return foto
  })
}

/** Formas, animaciones y demás que se pueden nombrar en una capa. */
export const vocabulary = {
  formas: () => [
    ...SHAPE_ENTRIES.map((s) => ({ forma: s.kind, nombre: s.name, grupo: s.group })),
    ...ICON_NAMES.map((name) => ({ forma: `icon-${name}`, nombre: name, grupo: 'Iconos', ...(spanishFor(name).length ? { palabras: spanishFor(name).join(' ') } : {}) })),
  ],
  animaciones: () => ({
    entradaYSalida: ['fade', 'fade-char', 'fade-word', 'fade-line', 'up', 'up-char', 'up-word', 'down', 'left', 'right', 'wipe', 'zoom-in', 'zoom-out', 'pop-char', 'pop-word', 'stamp', 'type', 'type-word', 'bounce', 'elastic', 'glitch', 'scatter'],
    bucle: LOOPS.map((l) => l.id),
    movimientoDeForma: MOVES.map(([id]) => id),
    uso: 'La entrada y la salida son "efecto|unidad|orden" (unidad: char, word, line, all; orden: forward, reverse, center, edges, random) o { "efecto": "fade", "por": "palabra", "orden": "azar" }. En una forma o una pieza actúan enteras. «editableConNumeros» dice cuáles se pueden pasar a animadores con { "deEntrada": true } / { "deSalida": true } / { "deBucle": true } para cambiar cada número.',
    efectos: KINDS.map((k) => ({ efecto: k.id, nombre: k.name, grupo: k.group, editableConNumeros: Boolean(expressMotion(`${k.id}|char|forward`, 'in')) })),
    bucles: LOOPS.map((l) => ({ bucle: l.id, nombre: l.name, por: l.unit, editableConNumeros: Boolean(expressLoop(l.id)) })),
  }),
  transiciones: () => TRANSITIONS.map((t) => ({ transicion: t.id, nombre: t.name, grupo: t.group })),
  fusiones: () => BLENDS.map((b) => ({ fusion: b.id, nombre: b.name })),
  mascaras: () => MASK_SHAPES.map((m) => ({ forma: m.id, nombre: m.label })),
  animacionesDeClip: () => (['in', 'out', 'combo'] as Slot[]).flatMap((slot) => movesOf(slot).map((m) => ({ cuando: SLOT_NAMES[slot], animacion: m.id, nombre: m.name }))),
  curvasDeMovimiento: () => MOTION_CURVES.map((c) => ({ curva: c.id, nombre: c.name, grupo: c.group })),
  curvasDeVelocidad: () => [...SPEED_CURVES, ...mineCurves()].map((c) => ({ curva: c.id, nombre: c.name, ...(c.id.startsWith('mi-') ? { grupo: 'Mis curvas' } : {}) })),
  fuentes: () => {
    const base: { fuente: string; nombre: string; grupo?: string }[] = [
      ...FONTS.map((f) => ({ fuente: f.id, nombre: f.name })),
      ...ownFontCatalog(),
      ...installedFonts().map((f) => ({ fuente: `sys:${f.name}`, nombre: f.name, grupo: 'De Windows', pesos: f.weights, cursiva: f.italic })),
    ]
    // Las de los proyectos listos van primero, con cuáles la usan. Si ya estaba en otra lista se junta con ella (y
    // conserva sus pesos de verdad); una instalada o importada que este equipo no tiene no sale, porque se rechazaría.
    const byKey = new Map(base.map((f) => [fontFamilyKey(f.fuente), f]))
    const fromProjects = projectLibrary().fonts.flatMap((f) => {
      const known = byKey.get(fontFamilyKey(f.value))
      if (!known && /^(sys|own):/.test(f.value)) return []
      return [{ ...(known ?? { fuente: f.value, nombre: f.name }), grupo: 'De los proyectos', proyectos: f.projects, ...(f.weights.length ? { pesosUsados: f.weights } : {}) }]
    })
    const taken = new Set(fromProjects.map((f) => fontFamilyKey(f.fuente)))
    return [...fromProjects, ...base.filter((f) => !taken.has(fontFamilyKey(f.fuente)))]
  },
  fotos: () => samplePhotos(),
  rellenos: () => Object.keys(PAINTS),
  curvas: () => ['suave', 'constante', 'frena', 'arranca', 'vuelve', 'muelle', 'rebota', 'mantener'],
  recorridos: () => [
    ...(loadMine(), []),
    ...PATH_PRESETS.map((p) => ({ trayecto: p.id, nombre: p.name })),
    ...projectLibrary().moves.map((m) => ({ trayecto: m.id, nombre: m.name, grupo: 'De plantillas' })),
  ],
  biblioteca: () => (loadMine(), {
    uso: 'Un elemento se pone con { "elemento": id, "en": segundo }: entran todas sus capas, que luego se editan por su nombre. Un texto, con { "estiloDeProyecto": id, "texto": "…", "en": 0, "hasta": 3 }. Un estilo de textos, con { "estiloDeDosTextos": id, "texto": "…", "segundoTexto": "…", "animado": true, "en": 0, "hasta": 3 }: salen dos capas, «Nombre: título» y «Nombre: texto». Los del grupo «Con brillo» (id «brillo-…») tienen de una a tres capas (la tercera se cambia con «tercerTexto» y entonces se llaman «texto 1» y «texto 2») y se recolocan solos en vertical.',
    elementos: projectLibrary().elements.map((e) => ({ elemento: e.id, nombre: e.name, proyecto: e.project, grupo: e.group, capas: e.items.length, formato: e.ratio })),
    textos: projectLibrary().texts.map((t) => ({ estiloDeProyecto: t.id, nombre: t.name, muestra: t.title.text, ...(t.blend ? { fusion: t.blend } : {}) })),
    estilosDeTextoPropios: loadMine().estilos.map((t) => ({ estiloDeProyecto: styleId(t.name), nombre: t.name, ...(t.blend ? { fusion: t.blend } : {}) })),
    estilosPropios: loadMine().packs.map((p) => ({ estiloDeDosTextos: p.id, nombre: p.name, grupo: p.group, animado: p.animated, muestra: p.parts.map((x) => x.title.text.replace(/\r?\n/g, ' ')) })),
    estilosDeDosTextos: PACKS.map((p) => ({ estiloDeDosTextos: p.id, nombre: p.name, grupo: p.group, muestra: p.parts.map((x) => x.title.text.replace(/\n/g, ' ')) })),
  }),
  animacionesDeLetras: () =>
    ANIMATOR_PRESETS.map((p) => ({
      animador: p.id,
      nombre: p.name,
      grupo: p.group,
      modos: p.sweep ? ['entrada', 'salida'] : ['siempre'],
      por: Object.entries(UNITS_ES).find(([, unit]) => unit === p.animator.unit)?.[0],
    })),
  animadores: () => ({
    uso: 'En «animadores»: "an-fade", { "ajuste": "an-rise", "modo": "salida" } o a mano { "por": "palabra", "cuando": "entrada", "y": 0.5, "opacidad": 0 }. «cuando»: selector (por dónde pasa el selector), entrada, salida o sinParar (con «repetir»). Lo que cambia: x, y, escala, escalaX, escalaY, giro, opacidad, desenfoque, inclinacion, espaciado, barrido, asomar, color, contorno. Cada número admite fotogramas clave en «animar» (moverX1, estirarAncho1, espaciadoLetras1…). Para pasar la entrada, la salida o el bucle de la capa a números: { "deEntrada": true }, { "deSalida": true }, { "deBucle": true }.',
    numeros: Object.keys(ANIMATOR_NUMBERS),
    palabras: Object.keys(ANIMATOR_WORDS),
    unidades: Object.keys(UNITS_ES),
    ordenes: Object.keys(ORDERS_ES),
    selectores: Object.keys(SHAPES_ES),
    curvasDelReparto: Object.keys(EASES_ES),
    curvasDeLlegada: Object.keys(CURVES_ES),
    ondas: Object.keys(CYCLE_SHAPES_ES),
  }),
  materiales: () => ({
    hechos: (loadMine(), allMaterials()).map((p) => ({ material: p.id, nombre: p.name, grupo: p.group })),
    tipos: Object.keys(MATERIALS),
    acabadosDeMetal: METALS.map(([id, nombre, color]) => ({ acabado: id, nombre, color })),
    degradados: GRADIENTS.map((x) => ({ diseno: x.id, nombre: x.name, fondo: `bg-g-${x.id}` })),
    orbes: ORBS.map((x) => ({ diseno: x.id, nombre: x.name })),
    ajustes: { colores: ['color', 'color2', 'color3'], numeros: Object.keys(MATERIAL_NUMBERS) },
    animables: 'En «materialClaves»: { "relieve": [[segundo, valor]], "color": [[segundo, "#rrggbb"]] }',
  }),
  camaras: () => ({
    uso: 'Una cámara es una capa {"tipo":"ajuste","camara":true,"en":0,"hasta":8}. Con "camara":"dos-nodos" (o "nodos":2) mira siempre al objetivo (objetivoX, objetivoY, objetivoZ); con "un-nodo" se le dice hacia dónde mira (inclinacion3D, giro3D). "lente": 24, "35mm" o "Gran angular" (de 10 a 300 mm; 50 es la de siempre). "movimiento": id (o lista de ids) pone fotogramas clave ya hechos sobre lo que dura la capa; se pueden cambiar después con "animar". "campo": id de profundidad de campo. "activa": false la apaga. Después de las recetas, "valores" y "animar" mandan. Solo mueve las capas con algo en 3D (profundidad, inclinacion3D o giro3D).',
    reglas: 'Manda, en cada instante, la cámara encendida de la pista más alta que dure entonces. Las apagadas no cuentan. Sin ninguna encendida, las capas 3D se ven con la cámara de siempre (lente estándar, sin enfoque).',
    tipos: CAMERA_PRESETS.filter((p) => p.group === 'Tipos').map((p) => ({ id: p.id, nombre: p.name, para: p.hint })),
    lentes: CAMERA_PRESETS.filter((p) => p.group === 'Lentes').map((p) => ({ id: p.id, lente: parseInt(p.id), nombre: p.name, campoDeVision: `${Math.round(fieldOfView(parseInt(p.id)))}° a lo alto`, para: p.hint })),
    movimientos: CAMERA_PRESETS.filter((p) => p.group === 'Movimientos').map((p) => ({ id: p.id, nombre: p.name, para: p.hint })),
    profundidadDeCampo: CAMERA_PRESETS.filter((p) => p.group === 'Profundidad de campo').map((p) => ({ id: p.id, nombre: p.name, para: p.hint })),
    duracionDeUnMovimiento: `Una capa nueva dura 3 s; pon «hasta» para que el movimiento ocupe lo que quieras (en la aplicación, ${MOVE_SECONDS} s).`,
    propiedades: CAMERA_PROPS.map((p) => ({ propiedad: p.key, nombre: p.name, de: p.min, a: p.max, normal: p.start })),
  }),
  plantillasDeSubtitulos: () => ({
    diferencia: 'Captions y subtítulos no son lo mismo. Captions: palabras animadas al ritmo de la voz (las «plantillas» de aquí; los «captionsPorPalabras», «palabra:<id>», una palabra cada vez en su propia capa como en los videos de inmobiliarias, con las que mandan grandes en otra letra; los «captionsDeTextosAnimados», «texto:<id>», que visten cada tarjeta con todo el estilo de un texto animado de la biblioteca: letra, degradado, resplandor, sombras y modo de fusión; o cualquier animación de la biblioteca de textos como «anim:<efecto>», con el id de animacionesDeLetras). Subtítulos: la frase entera, quieta (los «subtitulosDeFrase», como «estilo:subcine»). Los tres valen en «estilo».',
    uso: 'Captions palabra por palabra con una plantilla: primecut_acciones {"accion":"subtitulos","idioma":"es","estilo":"viral","color":"#ffd60a"} (escucha el video), {"accion":"ponerSubtitulos","lineas":[…],"estilo":"caja-oscura"} (con tus frases, las palabras se reparten por igual) o {"accion":"estiloSubtitulos","estilo":"impacto"} (cambia los ya puestos). También valen como pieza: {"tipo":"pieza","pieza":"sub-viral","texto":"Hola mundo","segundoTexto":"0.00|0.40\n0.40|0.90","en":2,"hasta":3} (una línea «desde|hasta» por palabra, en segundos de la capa). Opciones: color (realce), colorTexto y altura (arriba, centro, abajo o 0 a 1). Con voz, el reconocimiento puede equivocarse en palabras con tilde, nombres y números: revisa el resultado con primecut_ver_cuadros.',
    plantillas: allCaptionLooks().map((l) => ({ id: l.id, tipo: `sub-${l.id}`, nombre: l.name, grupo: l.group, descripcion: l.hint })),
    subtitulosDeFrase: SUBTITLE_STYLES.map((s) => ({ id: `estilo:${s.id}`, nombre: s.label })),
    captionsPorPalabras: WORD_LOOKS.map((l) => ({ id: wordKind(l.id), nombre: l.name, uso: l.hint })),
    captionsDeTextosAnimados: textCaptions().map((t) => ({ id: textCaptionKind(t.id), nombre: t.name, grupo: t.group })),
  }),
  numerosDeEfecto: () => ({
    uso: 'Para un efecto nuevo (primecut_biblioteca guardarEfectoNuevo): cada número se da con una fórmula en t (segundos desde que empieza) y a (intensidad 0..1), como { "zoom": "1 + 0.3 * a * beat(t, 0.7, 5)", "flash": "0.1 * a" }. Funciones: ' + FORMULA_FUNCTIONS.join(', ') + '. Constantes: pi, tau. Operadores: + - * / % ^ y < > <= >= == != (dan 1 o 0). En reposo cada número vale lo de «reposo»; mira los efectos de fábrica (catálogo «filtros») para ver qué números mueven.',
    numeros: PARAMS.map((p) => ({ numero: p, reposo: REST[p], ...(TUNABLE.find(([k]) => k === p) ? { nombre: TUNABLE.find(([k]) => k === p)![1] } : {}) })),
  }),
  propiedadesAnimables: () => ({
    uso: 'En «animar»: { "recorteFin": [[0, 0], [1, 1, [0.16,1,0.3,1]]] } (segundo del video, valor y, si quieres, su curva hasta la siguiente). En «valores»: { "copias": 6 } sin animar. Las de máscara (mascaraX…) necesitan «mascara» en un texto, forma o pieza. En una capa con efectos que se mueven, «fuerza:<id del efecto>» anima su intensidad.',
    propiedades: PROPS.map((p) => ({ propiedad: p.key, nombre: p.name, grupo: p.group, de: p.min, a: p.max, normal: p.start })),
    // Los de un animador llevan el número del animador al final (moverX1, estirarAncho2…); ver el catálogo «animadores».
    animadores: propsFor({ ...newClip(TITLE, 1), title: { ...styled('title', 'x'), animators: [{ unit: 'char' }] } })
      .filter((p) => p.group === 'Animadores')
      .map((p) => ({ propiedad: p.key.replace(/1$/, '<número>'), nombre: p.name.replace('Animador 1: ', ''), de: p.min, a: p.max, normal: p.start })),
  }),
}

/** La receta de cámara con ese id o nombre, dentro de esos grupos. */
export function cameraPreset(value: unknown, groups: CameraGroup[], what: string): CameraPreset {
  const wanted = plain(String(value))
  return (
    CAMERA_PRESETS.find((p) => groups.includes(p.group) && (p.id === value || plain(p.id) === wanted || plain(p.name) === wanted || plain(p.name).startsWith(`${wanted} `))) ??
    fail(`No existe ${what} «${value}». Míralos en el catálogo «camaras».`)
  )
}

/** Un trazo de «contornos»: sus puntos (de -0,5 a 0,5 de la caja), sus tiradores si los lleva y si se cierra. */
function contourOf(value: unknown, i: number): ShapeContour {
  const where = `contornos[${i + 1}]`
  const spec = value && typeof value === 'object' && !Array.isArray(value) ? (value as Spec) : fail(`«${where}» es { puntos, tiradores?, cerrada? }.`)
  unknownIn(spec, ['puntos', 'tiradores', 'cerrada'], where)
  const raw = Array.isArray(spec.puntos) ? (spec.puntos as unknown[]) : []
  if (raw.length < 2) fail(`«${where}.puntos» es una lista de [x, y] entre -0.5 y 0.5 (al menos dos).`)
  const points = raw.map((p, k): [number, number] => {
    const pair = Array.isArray(p) ? (p as unknown[]) : fail(`«${where}.puntos[${k + 1}]» es [x, y].`)
    return [number(pair[0], `${where}.puntos`), number(pair[1], `${where}.puntos`)]
  })
  const handles = spec.tiradores === undefined || spec.tiradores === null ? points.map(() => null) : handlesOf(spec.tiradores, points.length)
  return { points, handles, closed: spec.cerrada !== false }
}

export function shapeOf(spec: Spec, current: Shape | undefined, session: core.Session): Shape {
  const shape: Shape = { ...(current ?? { kind: 'rect', width: 0.3, height: 0.2 }) }
  const set = <K extends keyof Shape>(key: K, value: Shape[K] | undefined) => {
    if (value === undefined) delete shape[key]
    else shape[key] = value
  }
  let icon: Shape | undefined
  if (spec.forma !== undefined) {
    const kind = word(spec.forma, 'forma')
    if (isIconKind(kind)) {
      icon = iconShape(kind)!
      if (!current?.contours?.length) Object.assign(shape, { width: icon.width, height: icon.height, stroke: icon.stroke })
      Object.assign(shape, { kind: 'free', contours: icon.contours, points: icon.points, handles: icon.handles, fill: false })
    } else if (kind !== shape.kind) {
      if (!SHAPE_ENTRIES.some((s) => s.kind === kind)) fail(`No existe la forma «${kind}». Búscalas en el catálogo con «formas».`)
      shape.kind = kind
      // El dibujo de antes (puntos, trazados de un icono) no vale para otra forma.
      delete shape.contours
      delete shape.points
      delete shape.handles
    }
  }
  const before = Math.min(shape.width, shape.height)
  if (spec.ancho !== undefined) shape.width = number(spec.ancho, 'ancho')
  if (spec.alto !== undefined) shape.height = number(spec.alto, 'alto')
  // Un icono es cuadrado: con una sola medida, la otra la acompaña.
  if (icon && (spec.ancho === undefined) !== (spec.alto === undefined)) shape.width = shape.height = spec.ancho === undefined ? shape.height : shape.width
  // Su trazo crece y encoge con él: con el grosor de uno grande, uno pequeño sale como una mancha.
  const drawn = shape.contours?.length && shape.fill === false && shape.stroke
  if (drawn && before > 0 && (icon || spec.ancho !== undefined || spec.alto !== undefined)) shape.stroke = Math.round(((shape.stroke! * Math.min(shape.width, shape.height)) / before) * 1e5) / 1e5
  if (spec.color2 !== undefined) set('color2', spec.color2 === null ? undefined : color(spec.color2, 'color2'))
  if (spec.color3 !== undefined) set('color3', spec.color3 === null ? undefined : color(spec.color3, 'color3'))
  if (spec.relleno !== undefined) set('paint', spec.relleno ? (PAINTS[word(spec.relleno, 'relleno')] ?? fail(`No existe el relleno «${spec.relleno}».`)) : undefined)
  if (spec.angulo !== undefined) shape.angle = number(spec.angulo, 'angulo')
  if (spec.esquinas !== undefined) shape.corner = number(spec.esquinas, 'esquinas')
  if (spec.grosor !== undefined) shape.stroke = number(spec.grosor, 'grosor')
  if (spec.vacia !== undefined) set('fill', spec.vacia ? false : undefined)
  if (spec.puntos !== undefined) {
    const points = spec.puntos as unknown
    if (!Array.isArray(points) || points.length < 2) fail('«puntos» es una lista de [x, y] entre -0.5 y 0.5.')
    shape.points = (points as unknown[]).map((p) => [number((p as unknown[])[0], 'puntos'), number((p as unknown[])[1], 'puntos')])
    if (spec.forma === undefined && !current) shape.kind = spec.cerrada === false ? 'custom' : 'free'
  }
  if (spec.suave !== undefined) shape.smooth = Boolean(spec.suave)
  if (spec.cerrada !== undefined) shape.closed = Boolean(spec.cerrada)
  if (spec.tiradores !== undefined) set('handles', spec.tiradores === null ? undefined : handlesOf(spec.tiradores, shape.points?.length ?? 0))
  if (spec.contornos !== undefined) {
    // Varios trazos en una sola figura: una tarjeta con la ventana de su foto, un aro, un marco… Los de dentro son
    // huecos con «huecos» (o si van en sentido contrario al de fuera).
    const lista = spec.contornos === null ? [] : Array.isArray(spec.contornos) ? (spec.contornos as unknown[]) : fail('«contornos» es una lista de trazos: { puntos, tiradores?, cerrada? }.')
    set('contours', lista.length ? lista.map(contourOf) : undefined)
    if (lista.length && spec.forma === undefined) shape.kind = 'free'
  }
  if (spec.huecos !== undefined) set('fillRule', spec.huecos ? 'evenodd' : undefined)
  if (spec.giro !== undefined) shape.turn = number(spec.giro, 'giro')
  if (spec.sombraSuave !== undefined) set('shadow', spec.sombraSuave ? number(spec.sombraSuave, 'sombraSuave') : undefined)
  if (spec.movimiento !== undefined) {
    if (spec.movimiento && !MOVES.some(([id]) => id === spec.movimiento)) fail(`No existe el movimiento «${spec.movimiento}».`)
    set('anim', optWord(spec.movimiento || undefined, 'movimiento'))
  }
  if (spec.foto !== undefined) {
    if (!spec.foto) set('photo', undefined)
    else if (/^mi-img:/.test(word(spec.foto, 'foto'))) {
      if (!loadMine().imagenes.some((i) => `mi-img:${i.id}` === spec.foto)) fail(`No existe la foto propia «${spec.foto}». Mira primecut_biblioteca listar (fotos).`)
      shape.photo = word(spec.foto, 'foto')
    } else if (/^(muestra|cara):/.test(word(spec.foto, 'foto'))) {
      if (!samplePhotos().includes(word(spec.foto, 'foto'))) fail(`No existe la foto de ejemplo «${spec.foto}». Búscalas en el catálogo con «fotos».`)
      shape.photo = word(spec.foto, 'foto')
    } else {
      shape.photo = core.file(word(spec.foto, 'foto'))
      remember(session, shape.photo)
    }
  }
  if (spec.acercar !== undefined) shape.photoZoom = number(spec.acercar, 'acercar')
  if (spec.fotoX !== undefined) shape.photoX = number(spec.fotoX, 'fotoX')
  if (spec.fotoY !== undefined) shape.photoY = number(spec.fotoY, 'fotoY')
  return shape
}

/** El material descrito sobre el que ya tuviera la capa; null o "" lo quita. */
export function materialFrom(value: unknown, current: Material | undefined): Material | undefined {
  if (!value) return undefined
  const given = value as Spec
  const unknown = Object.keys(given).find((k) => !['tipo', 'acabado', 'diseno', 'color', 'color2', 'color3', ...Object.keys(MATERIAL_NUMBERS)].includes(k))
  if (unknown) fail(`El material no tiene «${unknown}».`)
  const kind = given.tipo === undefined ? (given.diseno ? (ORBS.some((x) => x.id === given.diseno) ? 'orb' : 'gradient') : (current?.kind ?? (given.acabado ? 'metal' : undefined))) : MATERIALS[word(given.tipo, 'tipo')]
  if (!kind) fail(`Di el tipo de material: ${Object.keys(MATERIALS).join(', ')}.`)
  const out: Material = current?.kind === kind ? { ...current, kind: kind! } : materialOf(kind!)
  if (given.acabado !== undefined) out.tint = (METALS.find(([id]) => id === given.acabado) ?? fail(`No existe el acabado «${given.acabado}».`))[2]
  if (given.diseno !== undefined) {
    // Cada diseño trae sus colores; los que se pidan mandan después.
    const made = [...GRADIENTS, ...ORBS].find((x) => x.id === given.diseno) ?? fail(`No existe el degradado ni el orbe «${given.diseno}». Mira el catálogo «materiales».`)
    Object.assign(out, { design: made!.id, tint: made!.colors[0], tint2: made!.colors[1], tint3: made!.colors[2] })
  }
  for (const [name, key] of [['color', 'tint'], ['color2', 'tint2'], ['color3', 'tint3']] as const)
    if (given[name] !== undefined) out[key] = color(given[name], `material.${name}`)
  for (const [name, key] of Object.entries(MATERIAL_NUMBERS)) if (given[name] !== undefined) (out as unknown as Spec)[key] = number(given[name], `material.${name}`)
  return out
}

/** El icono de una pieza (cuál, a qué lado y cómo se mueve) y cada cuánto cambia. */
export function iconParts(kind: string, given: Spec): Partial<Graphic> {
  const kit = kitKind(kind)
  const out: Partial<Graphic> = {}
  if (given.icono !== undefined) {
    if (!kit?.icon && kind !== 'icon') fail(`La pieza «${kind}» no deja elegir icono.`)
    const icon = word(given.icono || 'none', 'icono')
    if (icon !== 'none' && icon !== 'punto' && !ICON_NAMES.includes(icon)) fail(`No existe el icono «${icon}». Son los de Lucide, en inglés: send, phone, arrow-right, heart… («none» lo quita).`)
    out.icon = icon
  }
  if (given.ladoDelIcono !== undefined) {
    if (!buttonSign(kind)) fail(`La pieza «${kind}» no tiene icono junto al texto.`)
    if (given.ladoDelIcono !== 'izquierda' && given.ladoDelIcono !== 'derecha') fail('«ladoDelIcono» es izquierda o derecha.')
    out.iconSide = given.ladoDelIcono === 'izquierda' ? 'izquierda' : 'derecha'
  }
  if (given.movimientoDelIcono !== undefined) {
    if (kit?.group !== 'Botones') fail('«movimientoDelIcono» es de las piezas «Botones».')
    if (!BUTTON_MOVES.some(([id]) => id === given.movimientoDelIcono)) fail(`«movimientoDelIcono»: ${BUTTON_MOVES.map(([id]) => id).join(', ')}.`)
    out.move = word(given.movimientoDelIcono, 'movimientoDelIcono')
  }
  if (given.cada !== undefined) out.interval = within(given.cada, 'cada', 0.2, 8)
  return out
}

/** Lo propio de una cámara: tipo, nodos, lente, movimientos, profundidad de campo y si está encendida. */
export function cameraOf(s: core.Session, item: Item, spec: Spec): void {
  const asked = ['camara', 'nodos', 'lente', 'movimiento', 'campo', 'activa'].filter((k) => spec[k] !== undefined)
  if (spec.camara !== undefined) {
    if (spec.camara === false || spec.camara === null || spec.camara === '') delete item.cam
    else item.cam = true
  }
  if (!item.cam) {
    const other = asked.find((k) => k !== 'camara')
    if (other) fail(`«${other}» solo vale en una cámara: pon «camara»: true en la capa de ajuste.`)
    return
  }
  const [wide, tall] = core.SIZES[s.format] ?? [1920, 1080]
  const aspect = wide / tall
  const apply = (preset: CameraPreset) => Object.assign(item, { ...preset.apply(item, aspect), id: item.id, at: item.at, lane: item.lane })
  if (!item.name) item.name = nextCameraName(s.items.filter((i) => i !== item))
  const kinds: Record<string, string> = { 'un-nodo': 'un-nodo', 'dos-nodos': 'dos-nodos', '1': 'un-nodo', '2': 'dos-nodos' }
  if (typeof spec.camara === 'string') apply(cameraPreset(kinds[plain(spec.camara)] ?? spec.camara, ['Tipos'], 'el tipo de cámara'))
  if (spec.nodos !== undefined) apply(cameraPreset(kinds[String(spec.nodos)] ?? fail('«nodos» es 1 o 2.'), ['Tipos'], 'el tipo de cámara'))
  if (spec.lente !== undefined) {
    const mm = typeof spec.lente === 'number' ? spec.lente : /^\d+(\.\d+)?\s*mm$/i.test(String(spec.lente)) ? parseFloat(String(spec.lente)) : undefined
    if (mm === undefined) apply(cameraPreset(spec.lente, ['Lentes'], 'la lente'))
    else if (!(mm >= MIN_LENS && mm <= MAX_LENS)) fail(`«lente» va de ${MIN_LENS} a ${MAX_LENS} mm.`)
    else {
      // Cualquier número de milímetros: fija la lente y quita lo que hubiera animado.
      item.look = { ...item.look, lens: mm }
      if (mm === 50) delete item.look.lens
      if (item.channels) delete item.channels.lens
    }
  }
  if (spec.campo !== undefined) apply(cameraPreset(spec.campo, ['Profundidad de campo'], 'la profundidad de campo'))
  if (spec.movimiento !== undefined) {
    const list = Array.isArray(spec.movimiento) ? spec.movimiento : [spec.movimiento]
    for (const id of list) apply(cameraPreset(id, ['Movimientos'], 'el movimiento'))
  }
  if (spec.activa !== undefined) {
    if (spec.activa) delete item.hidden
    else item.hidden = true
  }
  if (!item.channels || !Object.keys(item.channels).length) delete item.channels
  if (!item.look || !Object.keys(item.look).length) delete item.look
}
