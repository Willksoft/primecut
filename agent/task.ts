/**
 * Lo que solo sabe hacer la aplicación (escuchar la voz, estabilizar, dar la vuelta, exportar…):
 * se abre fuera de la pantalla, hace las acciones pedidas sobre el proyecto y devuelve el resultado.
 */
import { spawnSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { dirname, extname, join, resolve } from 'node:path'
import { parseSrt, writeSrt } from '../ui/src/model/srt.ts'
import { describe, load, UsageError } from './core.ts'
import { ask, isLive } from './live.ts'
import { renderer } from './render.ts'

const fail = (message: string): never => {
  throw new UsageError(message)
}

/** Nombre → para qué sirve y con qué datos. Los datos van junto a «accion». */
export const ACCIONES: Record<string, string> = {
  exportar: 'Saca el video: preajuste (youtube, reels, cuadrado, audio, sinRecodificar, instantaneo, proresAlfa, webmAlfa, pngAlfa), o formato, codec, ancho, alto, fps, calidad (alta, media, ligera); nombre, carpeta, tramo [desde,hasta], llenar, sinAudio, canales ("5.1"), transparente, sonoridad (LUFS objetivo de todo el sonido, de -30 a -5: -14 redes, -16 podcast, -23 televisión), hdr (conserva el HDR: HEVC 10 bits, solo cortes, velocidad y sonido).',
  transcribir: 'Escucha el video y devuelve cada palabra con su momento: idioma (es, en, pt, auto).',
  subtitulos: 'Subtítulos o captions automáticos: idioma; con estilo de captions (plantilla de plantillasDeSubtitulos: viral, impacto, karaoke…, «palabra:<id>» de captionsPorPalabras (una palabra cada vez, como en real estate), «texto:<id>» de captionsDeTextosAnimados, con todo el estilo de un texto animado, o «anim:<efecto>» de la biblioteca de textos) van palabra a palabra; con «estilo:<id>» (subtitulosDeFrase) o sin estilo, frases enteras; color (realce), colorTexto y altura (arriba, centro, abajo o 0 a 1).',
  ponerSubtitulos: 'lineas [{de,a,texto}], o srt: ruta de un archivo .srt; con estilo (plantilla), color, colorTexto y altura se ponen con esa plantilla (las palabras se reparten por igual en cada frase). Con palabras [{de,a,texto}] (una por palabra, como las da transcribir) y un estilo de captions, cada palabra entra en su momento exacto: es lo mejor para «palabra:<id>».',
  estiloSubtitulos: 'Cambia la plantilla de los subtítulos ya puestos sin volver a escuchar el video: estilo (id de plantillasDeSubtitulos), color, colorTexto, altura. Se conservan texto y tiempos.',
  plantillasDeSubtitulos: 'Lista todo lo que vale como estilo, con su id listo para usar: captions «Por palabras» (palabra:<id>), plantillas propias (sub-<id>), textos animados de la biblioteca (texto:<id>), animaciones por palabra (anim:<id>) y subtítulos de frase (estilo:<id>).',
  leerSubtitulos: 'Devuelve los subtítulos puestos: lineas (cada tarjeta) y frases (enteras, para traducirlas).',
  traducirSubtitulos: 'Pasa los subtítulos puestos a otro idioma sin perder estilo ni tiempos: textos [la traducción de cada una de las «frases» de leerSubtitulos, en su orden y todas]. La traducción la escribes tú.',
  guardarSubtitulos: 'archivo: dónde escribir el .srt.',
  quitarPalabras: 'Corta por el texto: palabras [números que dio transcribir], muletillas true, pausas segundos; idioma.',
  elegirTomas: 'Tomas repetidas (la misma frase dicha varias veces, en uno o varios clips de la principal): se queda con la mejor de cada una. guion (texto, una frase por línea: se monta en ese orden y se quita lo demás), elegir [[frase, toma]] para cambiar lo propuesto (toma 0 la quita), aplicar false solo las lista; idioma.',
  clipsCortos: 'Saca clips cortos de un video hablado largo: escucha, elige los mejores momentos (los que empiezan con una pregunta, un dato o una promesa y cierran la idea) y pone cada uno en su línea de tiempo, en vertical y con captions. cuantos (5), segundos (30), idioma, vertical (true), captions (true), estilo y color de los captions, aplicar false (solo propone), momentos [números] para quedarse con algunos. Sobre un archivo, el montaje de siempre se conserva en su línea de tiempo, pero el cuadro pasa a 9:16 para todas: trabaja en una copia si hace falta el horizontal. Con un video abierto en la ventana, crea uno nuevo.',
  videoAlRitmo: 'Monta los videos y las fotos del proyecto cambiando de plano en los golpes de una canción, más deprisa donde sube: cancion (nombre), medios [nombres], ritmo (tranquilo, normal, rapido), segundos (30; 0 = entera; si no, la mejor parte), movimiento (true). Si ya había algo montado, va en otra línea de tiempo.',
  quitarSilencios: 'nivel dB (-35), minimo s (0.6), margen s (0.15), principales.',
  voces: 'Voces de Windows disponibles.',
  narrar: 'Voz que lee un texto: texto, voz, velocidad (-10 a 10), en.',
  estabilizar: 'principal o capa; suavizado 0-60 (30), obturador 0-100; con los dos a 0 vuelve al original.',
  camaraLenta: 'Cámara lenta fluida: principal o capa; velocidad 0,1 a 1 (opcional si ya va lento); modo movimiento (calcula los fotogramas intermedios, tarda minutos), fundido (rápido) o no.',
  capasEditables: 'Pasa una pieza del catálogo (capa) a capas nativas: textos y figuras sencillas editables, como se ven en «en»; lo demás sigue como parte de la pieza.',
  quitarFondo: 'Separa a la persona del fondo (sin internet; unos minutos en un video de 40 s): principal(es) o capa(s); detalle 192-640 (352); activo false analiza sin recortar la imagen (para «detras» de la persona); contraer -100 a 100, suavizar, plumado, halo 0-100.',
  fondoDetras: 'Otro fondo para un clip de la principal al que se le quitó el suyo (quitarFondo o croma): principal, medio (nombre de una foto o un video del proyecto). El clip sube a una pista y el fondo ocupa su sitio, sin sonido y con la misma duración.',
  deshacerClip: 'principal(es) o capa(s): deshace el último cambio de ese clip sin tocar lo demás; repetido, va más atrás. Solo con la aplicación abierta: un proyecto recién cargado no tiene historial.',
  invertir: 'principal o capa: el video al revés.',
  congelar: 'en: foto de 2 s con el cuadro de ese segundo.',
  quitarRuido: 'principales o capas con sonido.',
  pluginsVst: 'Efectos VST3 instalados; con nombre, los ajustes de ese plugin (nombre y valor 0 a 1).',
  vst: 'principales o capas con sonido; plugins [{nombre, ajustes {nombre: 0 a 1}}] en orden (solo efectos instalados); [] los quita. Se crea una copia: el original no se toca.',
  igualarVolumen: 'principales o capas.',
  sonido: 'principales o capas; voz (cambio de voz), graves, medios, agudos (-12 a 12), comprimir, siseos (quitar eses) y compuerta (calla el ruido bajo), retumbo (corta los graves más bajos) y volumen (sube hasta 12 dB sin saturar), cada uno de 0 a 100.',
  bajarMusica: 'capas de música que bajan cuando hay voz; activar false lo quita.',
  seguirObjeto: 'Pega una capa a algo que se mueve: capa, en, recuadro {x,y,ancho,alto} de 0 a 1.',
  taparZona: 'Tapa una cara, una matrícula o una zona y la sigue: en, recuadro {x,y,ancho,alto} de 0 a 1, modo desenfocar o pixelar, seguir (true).',
  seguirMascara: 'La máscara de un principal o capa va con lo que tiene dentro desde «en».',
  seguirSuperficie: 'Pega una capa (imagen o video encima del principal) a una pantalla o un cartel que se mueve: capa, en.',
  limpiarVideo: 'principal o capa; ruido 0-100 (50), parpadeo true, lente -100 a 100 (positivo endereza GoPro o dron); todo a 0 vuelve al original.',
  video360: 'principal o capa de 360 grados: girar, altura, apertura (95), girarHasta, planeta true; quitar true.',
  lineaDeTiempo: 'Varias líneas de tiempo en el proyecto: nueva, duplicar, abrir, quitar o poner (nombre); sin nada, las lista.',
  reencuadrarVertical: 'Pasa a 9:16 siguiendo lo importante de cada video.',
  cortar: 'en; capa para cortar una capa en vez de la principal.',
  borrarTramo: 'de, a.',
  borrar: 'capas o principales.',
  duplicar: 'capas o principales.',
  separarAudio: 'principal.',
  recortarInicio: 'principal o capa, en.',
  recortarFinal: 'principal o capa, en.',
  compuesto: 'capas o principales: clip compuesto.',
  deshacerCompuesto: 'principal o capa.',
  agrupar: 'capas o principales; agrupar false los suelta.',
  sincronizarAudio: 'principales y capas: alinea tomas por el sonido.',
  sincronizarClips: 'principales y capas: los dos clips que ya están en el timeline y hay que alinear por el sonido (el de una pista de encima o de audio se mueve; un audio deja en silencio el de la cámara).',
  camara: 'numero, en: elige cámara en un montaje multicámara.',
  pantallaDividida: 'principales y capas; diseno columns, rows o grid; paso segundos.',
  marcarRitmo: 'cada (golpes o "peaks"): marcadores en la música.',
  marcarEscenas: 'sensibilidad (0.05 a 0.95, 0.3 por defecto; más baja marca más cambios): marcadores «Escena N» en cada cambio de plano del video elegido o del que está bajo el cursor.',
  pegarAtributos: 'de (capa) o dePrincipal (número), principales y capas (sobre qué), que (aspecto o sonido): pasa el aspecto (color, efectos, mezcla, movimiento) o el sonido (volumen, fundidos, balance) de un clip a otros.',
  macros: 'Los macros: los de la persona y los que trae la aplicación, con lo que hace cada uno.',
  macro: 'Repite un macro: nombre; principales y capas donde usarlo (con varios, en cada uno); en (segundo del cursor).',
  grabarMacro: 'Empieza a grabar un macro con lo que se haga después (acciones o la persona en la ventana). Con la aplicación abierta.',
  terminarMacro: 'nombre: guarda lo grabado como macro.',
  fundidoCruzado: 'capas: dos o más sonidos de pistas conectadas que se pisan; baja el que acaba y sube el que empieza durante el cruce.',
  pista: 'numero, que (muted, locked, hidden, solo).',
  mezclar: 'numero (0 la principal, negativo las pistas de audio), volumen (0 a 2 de toda la pista), balance (-1 izquierda a 1 derecha), graves y agudos (-12 a 12 dB), altavoz en 5.1 (front, center, rear, all, lfe); maestro (0 a 2) es el volumen de todo el proyecto, sin numero; restablecer (true) quita todos los ajustes.',
}

export interface Order extends Record<string, unknown> {
  accion: string
}

/** Lo que se resuelve antes de abrir la aplicación: rutas, archivos .srt y nombres. */
export function prepare(orders: Order[], project: { file: string; name: string }): { orders: Order[]; write: [number, string][] } {
  if (!orders.length) fail('Falta la lista de acciones.')
  const write: [number, string][] = []
  const here = dirname(project.file)
  const ready = orders.map((order, i): Order => {
    if (!ACCIONES[order.accion]) fail(`No existe la acción «${order.accion}». Hay: ${Object.keys(ACCIONES).join(', ')}.`)
    if (order.accion === 'exportar') {
      const folder = resolve(here, String(order.carpeta ?? 'exportado'))
      mkdirSync(folder, { recursive: true })
      return { ...order, carpeta: folder, nombre: String(order.nombre ?? project.name) }
    }
    if (order.accion === 'ponerSubtitulos' && order.srt) {
      const file = resolve(String(order.srt))
      if (!existsSync(file)) fail(`No existe el archivo ${file}.`)
      const lineas = parseSrt(readFileSync(file, 'utf8')).map((c) => ({ de: c.from, a: c.to, texto: c.text }))
      if (!lineas.length) fail('El archivo .srt no tiene subtítulos.')
      const { srt: _, ...rest } = order
      return { ...rest, lineas }
    }
    if (order.accion === 'guardarSubtitulos') {
      const file = resolve(String(order.archivo ?? fail('Falta «archivo».')))
      if (extname(file).toLowerCase() !== '.srt') fail('El archivo de subtítulos tiene que terminar en .srt.')
      write.push([i, file])
      return { accion: 'leerSubtitulos' }
    }
    return order
  })
  return { orders: ready, write }
}

/** Lo que la aplicación no escribe en el proyecto se conserva del archivo anterior. */
const APP_KEYS = new Set(['version', 'media', 'clips', 'items', 'tracks', 'format', 'markers', 'marks', 'duration', 'fps', 'resolution', 'sequences', 'sequence'])

export function merge(before: Record<string, unknown>, after: Record<string, unknown>, seconds: number): Record<string, unknown> {
  const kept = Object.fromEntries(Object.entries(before).filter(([key]) => !APP_KEYS.has(key)))
  return { ...kept, ...after, name: before.name, duration: seconds }
}

/** Los subtítulos que se pidieron guardar, a su archivo. */
/** Lo que devuelve la aplicación por cada acción. */
interface ActionResult {
  accion?: string
  ok?: boolean
  datos?: Record<string, unknown>
  error?: string
}

function writeSubtitles(write: [number, string][], done: ActionResult[]): void {
  for (const [i, file] of write) {
    const lines = (done[i].datos?.lineas as { de: number; a: number; texto: string }[]).map((l) => ({ from: l.de, to: l.a, text: l.texto }))
    if (!lines.length) fail('No hay subtítulos que guardar.')
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, writeSrt(lines))
    done[i] = { accion: 'guardarSubtitulos', ok: true, datos: { archivo: file, lineas: lines.length } }
  }
}

/** Cada acción se describe con su nombre en «accion»; lo demás son sus datos. */
export function toOrders(list: readonly Record<string, unknown>[]): Order[] {
  return list.map((o) => (typeof o.accion === 'string' ? { ...o, accion: o.accion } : fail('Cada acción lleva «accion» (su nombre).')))
}

export function runActions(path: string, list: readonly Record<string, unknown>[], how: { minutes?: number } = {}) {
  const orders = toOrders(list)
  const session = load(path)
  if (isLive(path)) {
    // En la ventana abierta: lo que se exporte va, si no se dice otra cosa, junto a sus proyectos.
    const home = join(homedir(), 'Documents', 'Prime Cut Pro')
    const placed = orders.map((o) => (o.accion === 'exportar' ? { ...o, carpeta: resolve(home, String(o.carpeta ?? 'exportado')) } : o))
    const here = prepare(placed, session)
    const result = ask<{ acciones: ActionResult[] }>({ orden: 'acciones', acciones: here.orders }, how.minutes ?? 60)
    writeSubtitles(here.write, result.acciones)
    return { acciones: result.acciones, enLaAplicacion: true }
  }
  const prepared = prepare(orders, session)
  const [exe, args] = renderer('taskJob')
  const minutes = Math.max(1, Math.min(240, how.minutes ?? 60))
  const folder = mkdtempSync(join(tmpdir(), 'primecut-tarea-'))
  try {
    const request = join(folder, 'pedido.json')
    writeFileSync(request, JSON.stringify({ project: session.file, actions: prepared.orders, out: folder, minutes }))
    const run = spawnSync(exe, [...args, '--tarea', request], { timeout: (minutes + 1) * 60_000, stdio: 'ignore' })
    const report = join(folder, 'resultado.json')
    if (!existsSync(report)) fail(`La aplicación se cerró sin contestar${run.error ? `: ${run.error.message}` : ''}.`)
    const result = JSON.parse(readFileSync(report, 'utf8'))
    if (!result.ok) fail(`${result.error || 'No se pudo hacer la tarea.'} No se guardó ningún cambio en el proyecto.`)

    writeSubtitles(prepared.write, result.acciones)

    if (result.proyecto) {
      // Queda la versión anterior al lado, por si lo hecho no era lo que se quería.
      copyFileSync(session.file, `${session.file}.antes`)
      const before = JSON.parse(readFileSync(session.file, 'utf8').replace(/^﻿/, ''))
      const part = `${session.file}.tmp`
      writeFileSync(part, JSON.stringify(merge(before, result.proyecto, result.segundos)))
      renameSync(part, session.file)
    }
    return {
      acciones: result.acciones,
      guardado: Boolean(result.proyecto),
      ...(result.proyecto ? { anterior: `${session.file}.antes` } : {}),
      proyecto: describe(load(session.file)),
    }
  } finally {
    rmSync(folder, { recursive: true, force: true })
  }
}
