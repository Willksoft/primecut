/**
 * «Tarea»: la aplicación abre un proyecto fuera de la pantalla, hace lo que un agente le pide con
 * las mismas funciones que usan los botones, devuelve el resultado y se cierra.
 */
import { applyFluid, applyVst } from './clipTools'
import { applyClean } from './cleanTools'
import { NO_CLEAN, PLANET_FOV, SPHERE, type Sphere } from './model/clean'
import { crearClips, materialDelRitmo, momentosDe, montarAlRitmo } from './creaciones'
import { addSequence, insertSequence, openSequence, removeSequence, sequenceList } from './sequences'
import { boxToMask, coverZone, followMask, followSurface } from './trackTools'
import { findPlugin, type VstSlot } from './model/vst'
import { commands } from './commands'
import { undoClips } from './clipUndo'
import { runMacro, startMacro, stopMacro } from './macros'
import { allMacros } from './myMacros'
import { summary } from './model/macro'
import { putBehind } from './backdropTools'
import { platform } from './platform'
import { canSurround, HDR_FORMATS, keepsAlpha, PRESETS, type ExportSettings } from './model/export'
import type { Item } from './model/connected'
import { tidyCutout, validFor, type Cutout } from './model/cutout'
import { findSilences, removeRanges } from './model/silence'
import { duration, place, type Clip } from './model/timeline'
import { cutRanges, fillerIndexes, pauses } from './model/words'
import { VOICES } from './model/voice'
import { FLAWS, repeated } from './model/takes'
import { applyTakes, listenTakes, takesOf } from './takes'
import { allCaptionLooks, CAPTION_POSITIONS } from './model/captionlooks'
import { animKind, captionKindOf, CAPTION_DEFAULTS, isPhraseKind, styleKind, SUBTITLE_STYLES, TEXT_CAPTIONS, type CaptionStyle } from './model/captions'
import { textCaptionKind, textCaptions } from './model/textcaptions'
import { WORD_LOOKS, wordKind } from './model/wordcaptions'
import { loadReady } from './model/ready'
import {
  applyCutout,
  applySound,
  applySteady,
  nativeLayers,
  commit,
  exportVideo,
  followTracked,
  listen,
  loadProject,
  markRhythm,
  markScenes,
  matchLoudness,
  narrate,
  player,
  projectData,
  reduceNoise,
  reframeVertical,
  restyleSubtitles,
  setSubtitles,
  setWordCaptions,
  snap,
  subtitles,
  subtitlePhrases,
  putTranslation,
  mixTrack,
  resetMixer,
  setMaster,
  toggleTrack,
  transcribe,
  useStore,
} from './store'

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

async function until(done: () => boolean, most: number): Promise<boolean> {
  for (const end = performance.now() + most; performance.now() < end; await sleep(50)) if (done()) return true
  return done()
}

const state = () => useStore.getState()

/** Los efectos VST3 del equipo. */
async function installedVst() {
  const list = await platform.vstList()
  if (!list.available) throw new Error('Los plugins VST solo funcionan en la aplicación de Windows.')
  return list.plugins
}

/** Todo abierto y con su forma de onda: los silencios, la música que baja y exportar la necesitan. */
const ready = () =>
  until(() => {
    const { clips, items, media } = state()
    return [...clips, ...items].every((c) => {
      const file = media[c.mediaId]
      if (!file || file.info.missing || file.error) return true
      return Boolean(file.asset) && (!file.info.hasAudio || Boolean(file.peaks))
    })
  }, 60_000)

/** Un dato de la orden que tiene que ser uno de una lista: si no, se dice cuáles valen (nunca se cuela un texto cualquiera). */
function choice<T extends string>(value: unknown, allowed: readonly T[], name: string): T {
  return allowed.find((x) => x === value) ?? fail(`«${name}» es uno de: ${allowed.join(', ')}.`)
}

/** Un objeto de la orden (un recuadro, una zona). */
function object(value: unknown, name: string): Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : fail(`«${name}» tiene que ser un objeto.`)
}

const fail = (message: string): never => {
  throw new Error(message)
}

type Order = Record<string, unknown>

export { ordered }

/** Las capas en el orden en que las numera el agente: por segundo y, a igualdad, por pista. */
const ordered = (): Item[] => [...state().items].sort((a, b) => a.at - b.at || b.lane - a.lane)

function layer(ref: unknown): Item {
  if (typeof ref === 'number') return ordered()[ref - 1] ?? fail(`No hay capa ${ref}: el proyecto tiene ${state().items.length}.`)
  return ordered().find((i) => i.name === ref) ?? fail(`No hay ninguna capa llamada «${ref}».`)
}

const mainClip = (n: number): Clip => state().clips[n - 1] ?? fail(`La pista principal no tiene el clip ${n}.`)

/** Lo que la orden señala: `capa`, `capas`, `principal` o `principales`. */
export function targets(a: Order, most = Infinity): number[] {
  const list = (v: unknown) => (v === undefined ? [] : Array.isArray(v) ? v : [v])
  const ids = [...list(a.capa ?? a.capas).map((r) => layer(r).id), ...list(a.principal ?? a.principales).map((n) => mainClip(Number(n)).id)]
  if (!ids.length) fail('Di sobre qué: «capa», «capas», «principal» o «principales».')
  if (ids.length > most) fail('Esta orden va sobre una sola cosa.')
  return ids
}

const select = (a: Order, most?: number) => useStore.setState({ selection: targets(a, most) })

function seek(a: Order, key = 'en'): number {
  const time = Number(a[key])
  if (!Number.isFinite(time) || time < 0) fail(`Falta «${key}» (segundos).`)
  player.seek(time)
  return time
}

const optionalSeek = (a: Order) => (a.en === undefined ? player.time : seek(a))

const round = (n: number) => Math.round(n * 100) / 100
const cue = (c: { from: number; to: number; text: string }) => ({ de: round(c.from), a: round(c.to), texto: c.text })

/** Los textos animados de los proyectos listos (plantillas «texto:text-…») llegan aparte: antes de usarlos, se cargan. */
const library = () =>
  loadReady().catch(() => {
    // Sin ellos quedan los estilos de Textos; un «texto:text-…» lo dirá al no encontrarse.
  })

/** La plantilla de subtítulos que pide una orden, por su id corto o su tipo. */
const kindOfCaption = (value: unknown): string => captionKindOf(String(value)) ?? fail(`No hay ninguna plantilla de subtítulos «${String(value)}»: mira plantillasDeSubtitulos.`)

/** Colores y altura que pide una orden de subtítulos. */
function captionOptions(a: Order): Partial<CaptionStyle> {
  const place = typeof a.altura === 'number' ? a.altura : CAPTION_POSITIONS.find(([id]) => id === a.altura)?.[2]
  return { ...(a.color ? { accent: String(a.color) } : {}), ...(a.colorTexto ? { text: String(a.colorTexto) } : {}), ...(place !== undefined ? { y: Math.max(0, Math.min(1, Number(place))) } : {}) }
}

const hear = async (a: Order) => (await listen(String(a.idioma ?? 'es'))).map((w, i) => ({ palabra: i, de: round(w.from), a: round(w.to), texto: w.text }))

const PRESET_NAMES: Record<string, string> = {
  youtube: 'youtube',
  reels: 'reels',
  cuadrado: 'square',
  audio: 'audio',
  sinRecodificar: 'smart',
  instantaneo: 'instant',
  proresAlfa: 'prores-alfa',
  webmAlfa: 'webm-alfa',
  pngAlfa: 'png-alfa',
}
const QUALITIES: Record<string, ExportSettings['quality']> = { alta: 'high', media: 'medium', ligera: 'light' }

async function render(a: Order): Promise<unknown> {
  const id = a.preajuste ? (PRESET_NAMES[String(a.preajuste)] ?? fail(`Preajustes: ${Object.keys(PRESET_NAMES).join(', ')}.`)) : ''
  const base = PRESETS.find((p) => p.id === (id || 'youtube'))!.settings
  // Sin preajuste sale al tamaño del proyecto.
  const settings: ExportSettings = { ...base, ...(id ? {} : { width: 0, height: 0 }), name: String(a.nombre), folder: String(a.carpeta) }
  if (a.formato) {
    settings.format = String(a.formato)
    settings.codec = String(a.codec ?? (a.formato === 'webm' ? 'vp9' : a.formato === 'avi' ? 'mpeg4' : a.formato === 'mxf' ? 'dnxhr' : 'h264'))
  } else if (a.codec) settings.codec = String(a.codec)
  if (a.ancho) settings.width = Number(a.ancho)
  if (a.alto) settings.height = Number(a.alto)
  if (a.fps) settings.fps = Number(a.fps)
  if (a.calidad) settings.quality = QUALITIES[String(a.calidad)] ?? fail('La calidad es alta, media o ligera.')
  if (a.llenar !== undefined) settings.fill = Boolean(a.llenar)
  if (a.sinAudio) settings.audio = false
  if (a.transparente !== undefined || a.fondoTransparente !== undefined) {
    settings.transparent = Boolean(a.transparente ?? a.fondoTransparente)
    if (settings.transparent) {
      // Un preajuste transparente ya trae el formato; si no, se usa ProRes 4444.
      if (!keepsAlpha(settings)) {
        settings.format = 'mov'
        settings.codec = 'prores'
      }
      settings.mode = 'full'
    }
  }
  if (a.sonoridad !== undefined) {
    const target = Number(a.sonoridad)
    if (!Number.isFinite(target) || target < -30 || target > -5) fail('«sonoridad» son LUFS entre -30 y -5 (por ejemplo -14).')
    settings.loudness = target
  }
  if (a.canales !== undefined) {
    settings.surround = String(a.canales) === '5.1'
    if (settings.surround && !canSurround(settings)) fail('Ese formato no admite sonido 5.1: usa MP4, MOV, MKV, WebM, M4A, WAV, FLAC u Opus.')
  }
  if (a.hdr) {
    settings.hdr = true
    settings.mode = 'full'
    settings.codec = 'hevc'
    if (!HDR_FORMATS.includes(settings.format)) settings.format = 'mp4'
  }
  if (a.tramo) {
    const [from, to] = a.tramo as number[]
    if (!(to > from)) fail('«tramo» es [desde, hasta] en segundos.')
    useStore.setState({ markIn: from, markOut: to })
    settings.range = true
  }
  const made = await exportVideo(settings)
  if (!made) fail('No se exportó.')
  return { archivo: made!.path, tardo: round(made!.seconds), detalle: made!.detail }
}

interface Action {
  /** Qué datos admite, para explicarlo. */
  data: string
  /** Si el proyecto tiene que quedar distinto: si no cambia, algo no valía. */
  changes?: boolean
  run: (a: Order) => unknown
}

const ACTIONS: Record<string, Action> = {
  exportar: { data: 'preajuste, formato, codec, ancho, alto, fps, calidad, nombre, carpeta, tramo, llenar, sinAudio, canales (5.1)', run: render },
  transcribir: { data: 'idioma', run: async (a) => ({ palabras: await hear(a) }) },
  subtitulos: {
    data: 'idioma, estilo, color, colorTexto, altura',
    run: async (a) => {
      await library()
      const kind = a.estilo ? kindOfCaption(a.estilo) : ''
      await transcribe(String(a.idioma ?? 'es'), kind, a.color ? String(a.color) : undefined, captionOptions(a))
      return { subtitulos: subtitles().length }
    },
  },
  ponerSubtitulos: {
    data: 'lineas [{de, a, texto}] o palabras [{de, a, texto}] (una por palabra), estilo, color, colorTexto, altura',
    changes: true,
    run: async (a) => {
      await library()
      // Con los tiempos de cada palabra y un estilo de captions, cada una entra en su momento exacto.
      if (Array.isArray(a.palabras)) {
        const kind = kindOfCaption(a.estilo ?? 'palabra:inmobiliaria')
        if (isPhraseKind(kind)) fail('«palabras» es para captions; un subtítulo de frase va con «lineas».')
        const words = (a.palabras as Order[]).map((w) => ({ from: Number(w.de), to: Number(w.a), text: String(w.texto) }))
        if (words.some((w) => !(w.to > w.from) || !w.text.trim())) fail('Cada palabra lleva de, a (mayor que de) y texto.')
        const look = captionOptions(a)
        return { puestos: setWordCaptions(words, kind, look.accent ?? CAPTION_DEFAULTS.accent, look) }
      }
      const put = setSubtitles((a.lineas as Order[]).map((l) => ({ from: Number(l.de), to: Number(l.a), text: String(l.texto) })))
      // Con una plantilla, las frases se reparten por igual entre sus palabras.
      if (a.estilo) restyleSubtitles(kindOfCaption(a.estilo), captionOptions(a))
      return { puestos: put }
    },
  },
  estiloSubtitulos: {
    data: 'estilo (id de plantillasDeSubtitulos), color, colorTexto, altura (arriba, centro, abajo o 0 a 1)',
    changes: true,
    run: async (a) => {
      await library()
      if (!a.estilo) throw new Error('Falta «estilo»: mira el catálogo plantillasDeSubtitulos.')
      return { cambiados: restyleSubtitles(kindOfCaption(a.estilo), captionOptions(a)) }
    },
  },
  plantillasDeSubtitulos: {
    data: '',
    run: async () => {
      await library()
      return {
        porPalabras: WORD_LOOKS.map((l) => ({ id: wordKind(l.id), nombre: l.name, descripcion: l.hint })),
        plantillas: allCaptionLooks().map((l) => ({ id: l.id, nombre: l.name, grupo: l.group, descripcion: l.hint })),
        textosAnimados: textCaptions().map((t) => ({ id: textCaptionKind(t.id), nombre: t.name, grupo: t.group })),
        animaciones: TEXT_CAPTIONS.map((k) => ({ id: animKind(k.id), nombre: k.name })),
        subtitulosDeFrase: SUBTITLE_STYLES.map((s) => ({ id: styleKind(s.id), nombre: s.label })),
      }
    },
  },
  leerSubtitulos: { data: '', run: () => ({ lineas: subtitles().map(cue), frases: subtitlePhrases().map(cue) }) },
  traducirSubtitulos: {
    data: 'textos [una traducción por cada una de las «frases» de leerSubtitulos, en su orden]',
    changes: true,
    run: (a) => (Array.isArray(a.textos) ? { traducidas: putTranslation(a.textos.map(String), captionOptions(a)) } : fail('Falta «textos»: la traducción de cada una de las «frases» de leerSubtitulos.')),
  },
  fondoDetras: {
    data: 'principal, medio (nombre o id de una foto o un video del proyecto)',
    changes: true,
    run: (a) => {
      const { media, order } = state()
      const found = order.find((id) => id === a.medio || media[id].info.name === a.medio) ?? fail(`No hay ningún archivo «${String(a.medio)}» en el proyecto: ${order.map((id) => media[id].info.name).join(', ')}.`)
      if (!putBehind(targets(a, 1)[0], found)) fail('No se pudo: el clip tiene que estar en la pista principal y el fondo ser una foto o un video.')
    },
  },
  deshacerClip: { data: 'principal(es) o capa(s)', changes: true, run: (a) => ({ cambiados: undoClips(targets(a)) }) },
  quitarPalabras: {
    data: 'idioma, palabras [números de transcribir], muletillas, pausas (segundos)',
    changes: true,
    run: async (a) => {
      const words = await listen(String(a.idioma ?? 'es'))
      const marked = new Set<number>((a.palabras as number[] | undefined) ?? [])
      if (a.muletillas) for (const i of fillerIndexes(words)) marked.add(i)
      const ranges = cutRanges(words, marked, a.pausas ? pauses(words, Number(a.pausas)) : [])
      commit(removeRanges(state().clips, ranges, snap), { selection: [], time: 0 })
      return { trozos: ranges.length }
    },
  },
  elegirTomas: {
    data: 'idioma, guion (una frase por línea), elegir [[frase, toma]], aplicar',
    run: async (a) => {
      const words = await listenTakes(String(a.idioma ?? 'es'))
      const script = String(a.guion ?? '')
      const lines = takesOf(words, script)
      for (const [n, t] of (a.elegir as [number, number][] | undefined) ?? []) {
        const line = lines[n - 1]
        if (!line || (t !== 0 && !line.takes[t - 1])) fail('«elegir» es una lista de [frase, toma] con los números que da esta acción (toma 0 la quita).')
        line.pick = t - 1
      }
      const choice = script ? lines : repeated(lines)
      const left = a.aplicar === false || !choice.some((l) => l.takes.length) ? null : applyTakes(lines, words, script)
      return {
        aplicado: left !== null,
        ...(left === null ? {} : { segundos: round(left) }),
        repetidas: repeated(lines).length,
        frases: lines.map((l, i) => ({
          frase: i + 1,
          texto: l.text,
          elegida: l.pick + 1,
          // Con una sola toma no hay nada que elegir: basta con saber dónde está.
          tomas: l.takes.map((t, k) => ({ toma: k + 1, de: round(t.from), a: round(t.to), ...(l.takes.length > 1 || script ? { texto: t.text } : {}), ...(t.flaws.length ? { pegas: t.flaws.map((f) => FLAWS[f]) } : {}) })),
        })),
      }
    },
  },
  quitarSilencios: {
    data: 'nivel (dB, -35), minimo (s, 0.6), margen (s, 0.15), principales',
    changes: true,
    run: (a) => {
      const { clips, media } = state()
      const found = findSilences(
        clips,
        (id) => (media[id]?.peaks ? { peaks: media[id].peaks!, offset: media[id].info.videoStart } : undefined),
        { threshold: Number(a.nivel ?? -35), minDuration: Number(a.minimo ?? 0.6), padding: Number(a.margen ?? 0.15) },
        a.principales ? new Set(targets(a)) : undefined,
      )
      if (!found.length) fail('No hay silencios con estos ajustes.')
      commit(removeRanges(clips, found, snap), { selection: [], time: 0 })
      return { silencios: found.length }
    },
  },
  voces: { data: '', run: async () => ({ voces: await platform.voices() }) },
  narrar: {
    data: 'texto, voz (nombre de voces), velocidad (-10 a 10), en',
    changes: true,
    run: async (a) => {
      optionalSeek(a)
      const voice = a.voz ?? (await platform.voices()).find((v) => v.language.startsWith('es'))?.name ?? (await platform.voices())[0]?.name
      if (!voice) fail('Windows no tiene ninguna voz instalada.')
      await narrate(String(a.texto ?? ''), String(voice), Number(a.velocidad ?? 0))
    },
  },
  estabilizar: {
    data: 'principal o capa, suavizado (0 a 60; 30 normal), obturador (0 a 100)',
    changes: true,
    run: (a) => {
      select(a, 1)
      return applySteady(Number(a.suavizado ?? 30), Number(a.obturador ?? 0))
    },
  },
  camaraLenta: {
    data: 'principal o capa; velocidad (0,1 a 1; si el clip ya va lento no hace falta); modo: movimiento (suave, tarda), fundido (rápido) o no (vuelve al original)',
    changes: true,
    run: async (a) => {
      select(a, 1)
      const mode = String(a.modo ?? 'movimiento')
      if (!['movimiento', 'fundido', 'no'].includes(mode)) fail('modo: movimiento, fundido o no.')
      if (a.velocidad !== undefined && mode !== 'no') commands.setSpeed(new Set(state().selection), Math.max(0.1, Math.min(1, Number(a.velocidad))))
      if (!(await applyFluid(mode === 'no' ? null : mode === 'fundido' ? 'blend' : 'motion'))) fail('No se pudo: el clip tiene que ser un video e ir a cámara lenta.')
    },
  },
  capasEditables: {
    data: 'capa (una pieza del catálogo); en: segundo en el que se mira cómo está',
    changes: true,
    run: (a) => {
      optionalSeek(a)
      select(a, 1)
      if (!nativeLayers(state().selection[0])) fail('No salió ninguna capa editable: la pieza no tiene textos ni figuras sencillas, o no quedan pistas.')
    },
  },
  quitarFondo: {
    data: 'principal(es) o capa(s); detalle (192 a 640, 352 normal); activo (false: se analiza pero la imagen se ve entera, para «detrás de la persona»); contraer (-100 a 100), suavizar, plumado, halo (0 a 100)',
    changes: true,
    run: async (a) => {
      const ids = targets(a)
      const detail = Math.max(192, Math.min(640, Number(a.detalle ?? 352)))
      const done: unknown[] = []
      for (const id of ids) {
        const find = () => [...state().clips, ...state().items].find((c) => c.id === id)!
        const before = find()
        // Ya analizado y vigente: no se repite (solo cambia lo que se pida).
        if (!validFor(before.cutout, before.mediaId)) {
          if (!(await applyCutout(id, detail))) fail('No se pudo quitar el fondo. Mira el aviso de la aplicación o llama a primecut_diagnostico.')
        }
        const edge: Partial<Cutout> = {}
        for (const [from, to] of [['contraer', 'grow'], ['suavizar', 'soft'], ['plumado', 'feather'], ['halo', 'halo']] as const)
          if (a[from] !== undefined) edge[to] = Number(a[from])
        const cutout = tidyCutout({ ...find().cutout, ...edge, on: a.activo === undefined ? find().cutout?.on !== false : Boolean(a.activo) })!
        commit(state().clips.map((c) => (c.id === id ? { ...c, cutout } : c)), { items: state().items.map((i) => (i.id === id ? { ...i, cutout } : i)), time: player.time })
        done.push({ capa: id, activo: cutout.on })
      }
      return { recortes: done.length }
    },
  },
  invertir: {
    data: 'principal o capa',
    changes: true,
    run: (a) => {
      select(a, 1)
      return commands.reverse()
    },
  },
  congelar: {
    data: 'en',
    changes: true,
    run: (a) => {
      seek(a)
      return commands.freeze()
    },
  },
  quitarRuido: {
    data: 'principal(es) o capa(s)',
    changes: true,
    run: (a) => {
      select(a)
      return reduceNoise()
    },
  },
  pluginsVst: {
    data: 'nombre (opcional: da los ajustes de ese plugin)',
    run: async (a) => {
      const plugins = await installedVst()
      if (a.nombre === undefined) return { plugins: plugins.map((p) => ({ nombre: p.name, de: p.vendor, tipo: p.category })) }
      const plugin = findPlugin(plugins, String(a.nombre)) ?? fail(`No hay ningún plugin «${String(a.nombre)}».`)
      const params = await platform.vstParams({ path: plugin.path, id: plugin.id, name: plugin.name })
      return { plugin: plugin.name, ajustes: params.map((p) => ({ nombre: p.title, valor: p.value, texto: `${p.text} ${p.units}`.trim(), pasos: p.steps })) }
    },
  },
  vst: {
    data: 'principal(es) o capa(s); plugins [{nombre, ajustes {nombre del ajuste: 0 a 1}}] en el orden en que suenan; [] los quita',
    changes: true,
    run: async (a) => {
      select(a)
      const wanted: unknown[] = Array.isArray(a.plugins) ? a.plugins : fail('Falta «plugins»: una lista (vacía los quita).')
      const installed = wanted.length ? await installedVst() : []
      const chain: VstSlot[] = []
      for (const entry of wanted) {
        const given = object(entry, 'plugins')
        const plugin = findPlugin(installed, String(given.nombre ?? '')) ?? fail(`No hay ningún plugin «${String(given.nombre)}». Míralos con pluginsVst.`)
        const slot: VstSlot = { path: plugin.path, id: plugin.id, name: plugin.name }
        if (given.ajustes !== undefined) {
          const offered = await platform.vstParams(slot)
          slot.params = {}
          for (const [name, value] of Object.entries(object(given.ajustes, 'ajustes'))) {
            const param = offered.find((p) => p.title.toLowerCase() === name.toLowerCase()) ?? fail(`«${plugin.name}» no tiene el ajuste «${name}».`)
            slot.params[param.id] = Math.max(0, Math.min(1, Number(value)))
          }
        }
        chain.push(slot)
      }
      if (!(await applyVst(chain))) fail('No se pudo aplicar: el clip tiene que tener sonido (y, para quitar, llevar plugins).')
    },
  },
  igualarVolumen: {
    data: 'principales o capas',
    changes: true,
    run: (a) => {
      select(a)
      return matchLoudness()
    },
  },
  sonido: {
    data: 'principal(es) o capa(s), voz (cambio de voz), graves, medios, agudos (-12 a 12), comprimir, siseos (quitar eses), compuerta (calla el ruido bajo), retumbo (corta los graves más bajos) y volumen (sube hasta 12 dB sin saturar), cada uno de 0 a 100',
    changes: true,
    run: (a) => {
      select(a)
      return applySound({ voice: choice(a.voz ?? 'normal', VOICES.map((v) => v.id), 'voz'), bass: Number(a.graves ?? 0), mid: Number(a.medios ?? 0), treble: Number(a.agudos ?? 0), compress: Number(a.comprimir ?? 0), deess: Number(a.siseos ?? 0), gate: Number(a.compuerta ?? 0), lowcut: Number(a.retumbo ?? 0), loud: Number(a.volumen ?? 0) })
    },
  },
  bajarMusica: {
    data: 'capa(s) de música, activar (true)',
    changes: true,
    run: (a) => {
      const ids = new Set(targets(a))
      const { clips, items } = state()
      commit(clips, { items: items.map((i) => (ids.has(i.id) ? { ...i, duck: a.activar !== false } : i)), time: player.time })
    },
  },
  seguirObjeto: {
    data: 'capa, en, recuadro {x, y, ancho, alto} sobre lo que hay que seguir',
    changes: true,
    run: async (a) => {
      const item = layer(a.capa)
      seek(a)
      const box = object(a.recuadro ?? fail('Falta «recuadro».'), 'recuadro')
      useStore.setState({ trackBox: { id: item.id, x: Number(box.x), y: Number(box.y), width: Number(box.ancho), height: Number(box.alto) } })
      await followTracked()
    },
  },
  taparZona: {
    data: 'en, recuadro {x, y, ancho, alto} de 0 a 1 sobre lo que se tapa (centro y tamaño); modo: desenfocar (por defecto) o pixelar; seguir (true por defecto) para que vaya con lo que hay dentro',
    changes: true,
    run: async (a) => {
      const box = object(a.recuadro ?? fail('Falta «recuadro».'), 'recuadro')
      optionalSeek(a)
      const before = new Set(state().items.map((i) => i.id))
      coverZone(choice(a.modo ?? 'desenfocar', ['desenfocar', 'pixelar'] as const, 'modo') === 'pixelar' ? 'pixelate' : 'blur')
      const made = state().items.find((i) => !before.has(i.id)) ?? fail('Ahí no hay ningún video de la pista principal.')
      useStore.setState({ trackBox: { id: made.id, x: Number(box.x), y: Number(box.y), width: Number(box.ancho), height: Number(box.alto) } })
      boxToMask()
      if (a.seguir !== false) await followMask(made.id)
      useStore.setState({ trackBox: null })
    },
  },
  seguirMascara: {
    data: 'principal o capa con máscara, en: desde ese segundo la máscara va con lo que tiene dentro',
    changes: true,
    run: async (a) => {
      optionalSeek(a)
      await followMask(targets(a, 1)[0])
    },
  },
  seguirSuperficie: {
    data: 'capa (una imagen o un video de una pista de encima, colocada o con sus esquinas puestas sobre la pantalla o el cartel), en: se queda pegada a esa superficie',
    changes: true,
    run: async (a) => {
      optionalSeek(a)
      await followSurface(layer(a.capa).id)
    },
  },
  limpiarVideo: {
    data: 'principal o capa; ruido (0 a 100; 50 normal), parpadeo (true lo quita), lente (-100 a 100: positivo endereza lo abombado de una GoPro o un dron). Con todo a 0 vuelve al original',
    changes: true,
    run: async (a) => {
      select(a, 1)
      const now = [...state().clips, ...state().items].find((c) => c.id === state().selection[0])?.clean
      const done = await applyClean({ ...(now ?? NO_CLEAN), noise: Number(a.ruido ?? now?.noise ?? 0), flicker: Boolean(a.parpadeo ?? now?.flicker), lens: Number(a.lente ?? now?.lens ?? 0) })
      if (!done) fail('No se pudo: el clip tiene que ser un video y hay que pedir algún arreglo.')
    },
  },
  video360: {
    data: 'principal o capa (un video de 360 grados); girar (-180 a 180), altura (-90 a 90), apertura (40 a 140; 95 normal), girarHasta (grados: gira mientras dura el clip), planeta (true: vista de planeta pequeño); quitar (true) vuelve al video entero',
    changes: true,
    run: async (a) => {
      select(a, 1)
      const now = [...state().clips, ...state().items].find((c) => c.id === state().selection[0])?.clean ?? NO_CLEAN
      const sphere: Sphere = {
        yaw: Number(a.girar ?? 0),
        pitch: Number(a.altura ?? 0),
        fov: Number(a.apertura ?? (a.planeta ? PLANET_FOV : SPHERE.fov)),
        ...(a.planeta ? { planet: true } : {}),
        ...(a.girarHasta === undefined ? {} : { yawTo: Number(a.girarHasta) }),
      }
      if (!(await applyClean({ ...now, sphere: a.quitar ? undefined : sphere }))) fail('No se pudo: el clip tiene que ser un video.')
    },
  },
  lineaDeTiempo: {
    data: 'nueva (nombre), duplicar (nombre de la copia de la que se ve), abrir (nombre), quitar (nombre) o poner (nombre de otra: la mete en el cursor como un clip compuesto); sin nada, dice las que hay',
    run: (a) => {
      const named = (name: unknown) => sequenceList().find((q) => q.name === name)?.id ?? fail(`No hay ninguna línea de tiempo «${String(name)}». Hay: ${sequenceList().map((q) => q.name).join(', ') || 'solo una'}.`)
      if (a.nueva !== undefined) addSequence(false, String(a.nueva))
      else if (a.duplicar !== undefined) addSequence(true, String(a.duplicar))
      else if (a.abrir !== undefined) openSequence(named(a.abrir))
      else if (a.quitar !== undefined) removeSequence(named(a.quitar))
      else if (a.poner !== undefined) {
        optionalSeek(a)
        if (!insertSequence(named(a.poner))) fail('No se pudo poner: tiene que ser otra línea de tiempo y tener algo dentro.')
      }
      return { lineasDeTiempo: sequenceList().map((q) => ({ nombre: q.name, abierta: q.active })) }
    },
  },
  clipsCortos: {
    data: 'cuantos (5), segundos (30: lo que dura cada uno, más o menos), idioma, vertical (true), captions (true), estilo (plantilla de captions), color; aplicar (false: solo dice los momentos); momentos [números de los propuestos] para quedarse con esos',
    changes: true,
    run: async (a) => {
      const words = await listen(String(a.idioma ?? 'es'))
      if (!words.length) fail('No se ha oído ninguna palabra: los clips salen de lo que se dice.')
      const todos = momentosDe(words, Math.max(1, Math.min(20, Number(a.cuantos ?? 5))), Math.max(5, Math.min(180, Number(a.segundos ?? 30))))
      const lista = todos.map((m, i) => ({ momento: i + 1, titulo: m.titulo, de: round(m.from), a: round(m.to) }))
      if (a.aplicar === false) return { momentos: lista }
      const quiere = Array.isArray(a.momentos) ? new Set(a.momentos.map(Number)) : null
      const elegidos = quiere ? todos.filter((_, i) => quiere.has(i + 1)) : todos
      if (!elegidos.length) fail(`«momentos» son números del 1 al ${todos.length}.`)
      const estilo = a.estilo === undefined ? undefined : String(a.estilo)
      const hechos = await crearClips(elegidos, words, { vertical: a.vertical !== false, captions: a.captions !== false, estilo, color: a.color === undefined ? undefined : String(a.color) })
      if (!hechos) fail(useStore.getState().toasts.at(-1)?.text ?? 'No se pudieron crear los clips.')
      return { clips: hechos, momentos: lista, lineasDeTiempo: sequenceList().map((q) => ({ nombre: q.name, abierta: q.active })) }
    },
  },
  videoAlRitmo: {
    data: 'cancion (nombre de un audio del proyecto; sin nada, el primero), medios [nombres de videos y fotos; sin nada, todos], ritmo (tranquilo, normal o rapido), segundos (30; 0 = la canción entera, si no, su mejor parte), movimiento (true: golpe de cámara en cada cambio)',
    changes: true,
    run: async (a) => {
      const { media } = state()
      const hay = materialDelRitmo()
      const nombre = (id: string) => media[id].info.name
      const con = (ids: string[], name: unknown) => ids.find((id) => nombre(id) === name || nombre(id).replace(/\.[^.]+$/, '') === name) ?? fail(`No hay «${String(name)}». Hay: ${ids.map(nombre).join(', ') || 'nada'}.`)
      const cancion = a.cancion === undefined ? (hay.canciones[0] ?? fail('Hace falta una canción en el proyecto.')) : con(hay.canciones, a.cancion)
      const planos = Array.isArray(a.medios) ? a.medios.map((m) => con(hay.planos, m)) : hay.planos
      await until(() => Boolean(state().media[cancion]?.peaks), 60_000)
      return { planos: montarAlRitmo({ cancion, planos, ritmo: choice(a.ritmo ?? 'normal', ['tranquilo', 'normal', 'rapido'] as const, 'ritmo'), segundos: Number(a.segundos ?? 30), movimiento: a.movimiento !== false }), dura: round(duration(state().clips)) }
    },
  },
  reencuadrarVertical: { data: '', changes: true, run: () => reframeVertical() },
  cortar: {
    data: 'en, capa (sin capa corta la principal)',
    changes: true,
    run: (a) => commands.splitAt(seek(a), a.capa === undefined ? undefined : layer(a.capa).id),
  },
  borrarTramo: {
    data: 'de, a',
    changes: true,
    run: (a) => {
      const [from, to] = [Number(a.de), Number(a.a)]
      if (!(to > from)) fail('«de» y «a» son segundos, en orden.')
      useStore.setState({ selection: [], markIn: from, markOut: to })
      commands.deleteSelection()
    },
  },
  borrar: {
    data: 'capa(s) o principal(es)',
    changes: true,
    run: (a) => {
      useStore.setState({ selection: targets(a), markIn: null, markOut: null })
      commands.deleteSelection()
    },
  },
  duplicar: {
    data: 'capa(s) o principal(es)',
    changes: true,
    run: (a) => {
      select(a)
      commands.duplicate()
    },
  },
  separarAudio: {
    data: 'principal',
    changes: true,
    run: (a) => {
      select(a, 1)
      commands.detachAudio()
    },
  },
  recortarInicio: {
    data: 'principal o capa, en (el clip empieza ahí)',
    changes: true,
    run: (a) => {
      select(a, 1)
      seek(a)
      commands.trimStart()
    },
  },
  recortarFinal: {
    data: 'principal o capa, en (el clip acaba ahí)',
    changes: true,
    run: (a) => {
      select(a, 1)
      seek(a)
      commands.trimEnd()
    },
  },
  compuesto: {
    data: 'capas o principales (dos o más)',
    changes: true,
    run: (a) => {
      select(a)
      commands.compound()
    },
  },
  deshacerCompuesto: {
    data: 'principal o capa',
    changes: true,
    run: (a) => {
      select(a, 1)
      commands.uncompound()
    },
  },
  agrupar: {
    data: 'capas o principales; agrupar false los suelta',
    changes: true,
    run: (a) => {
      select(a)
      if (a.agrupar === false) commands.ungroup()
      else commands.group()
    },
  },
  sincronizarAudio: {
    data: 'principales y capas: las tomas o el audio que hay que alinear',
    changes: true,
    run: async (a) => {
      select(a)
      const before = JSON.stringify(projectData())
      commands.sync()
      await until(() => JSON.stringify(projectData()) !== before, 60_000)
    },
  },
  camara: { data: 'numero, en', changes: true, run: (a) => (seek(a), commands.angle(Number(a.numero))) },
  pantallaDividida: {
    data: 'principales y capas, diseno (columns, rows, grid), paso (segundos entre una y otra)',
    changes: true,
    run: (a) => commands.splitScreen(new Set(targets(a)), choice(a.diseno ?? 'columns', ['columns', 'rows', 'grid'] as const, 'diseno'), Number(a.paso ?? 0)),
  },
  pegarAtributos: {
    data: 'de (capa de la que se toman) o dePrincipal (número de clip de la principal); principales y capas: sobre qué se pegan; que ("aspecto" = color, efectos, mezcla y movimiento, o "sonido" = volumen, silencio, fundidos y balance)',
    changes: true,
    run: (a) => {
      const source: Clip = a.dePrincipal !== undefined ? mainClip(Number(a.dePrincipal)) : layer(a.de)
      const kind = choice(a.que ?? 'aspecto', ['aspecto', 'sonido'] as const, 'que')
      useStore.setState({ clipboard: { clips: [source], items: [] }, selection: targets(a) })
      commands.pasteAttributes(kind === 'aspecto' ? 'look' : 'sound')
    },
  },
  macros: { data: 'los macros guardados y lo que hace cada uno', run: () => allMacros().map((m) => ({ nombre: m.name, hace: summary(m.steps) })) },
  macro: {
    data: 'nombre (de macros); principales y capas donde usarlo (con varios, en cada uno); en (segundo del cursor)',
    changes: true,
    run: async (a) => {
      const found = allMacros().find((m) => m.name === a.nombre) ?? fail(`No hay ningún macro «${String(a.nombre)}». Hay: ${allMacros().map((m) => m.name).join(', ')}.`)
      if (a.capa !== undefined || a.capas !== undefined || a.principal !== undefined || a.principales !== undefined) select(a)
      optionalSeek(a)
      if (!(await runMacro(found.id))) fail(useStore.getState().toasts.at(-1)?.text ?? 'El macro no cambió nada.')
    },
  },
  grabarMacro: { data: 'empieza a grabar lo que se haga; se guarda con terminarMacro', run: () => startMacro() },
  terminarMacro: {
    data: 'nombre',
    run: (a) => {
      const made = stopMacro(a.nombre === undefined ? undefined : String(a.nombre)) ?? fail('No se grabó nada.')
      return { nombre: made.name, hace: summary(made.steps) }
    },
  },
  fundidoCruzado: {
    data: 'capas: dos o más sonidos de pistas conectadas que se pisan; los funde donde se cruzan',
    changes: true,
    run: (a) => {
      select(a)
      commands.crossfadeAudio()
    },
  },
  marcarEscenas: { data: 'sensibilidad (0.05 a 0.95, por defecto 0.3: más baja marca más cambios); actúa sobre la capa elegida o el video bajo el cursor', changes: true, run: (a) => markScenes(a.sensibilidad === undefined ? 0.3 : Number(a.sensibilidad)) },
  marcarRitmo: { data: 'cada (número de golpes o "peaks")', changes: true, run: (a) => markRhythm(a.cada === 'peaks' ? 'peaks' : Number(a.cada ?? 1)) },
  pista: {
    data: 'numero, que (muted, locked, hidden, solo)',
    changes: true,
    run: (a) => toggleTrack(Number(a.numero), choice(a.que, ['muted', 'locked', 'hidden', 'solo'] as const, 'que')),
  },
  mezclar: {
    data: 'numero (0 = la principal, negativo = pistas de audio), volumen (0 a 2), balance (-1 izquierda a 1 derecha), graves y agudos (-12 a 12 dB), altavoz (al exportar en 5.1: front, center, rear, all o lfe); maestro (0 a 2, el volumen de todo el proyecto, sin numero); restablecer (true) quita todos los ajustes',
    changes: true,
    run: (a) => {
      if (a.restablecer) return resetMixer()
      const read = (name: string) => (a[name] === undefined ? undefined : Number(a[name]))
      const [volume, pan, bass, treble, master] = ['volumen', 'balance', 'graves', 'agudos', 'maestro'].map(read)
      if ([volume, pan, bass, treble, master].some((v) => v !== undefined && !Number.isFinite(v))) throw new Error('«volumen», «balance», «graves», «agudos» y «maestro» son números.')
      if (master !== undefined) setMaster(master)
      if (a.numero !== undefined) mixTrack(Number(a.numero), { volume, pan, bass, treble, ...(a.altavoz === undefined ? {} : { speaker: choice(a.altavoz, ['front', 'center', 'rear', 'all', 'lfe'] as const, 'altavoz') }) })
      else if (master === undefined) throw new Error('Falta «numero» (la pista) o «maestro».')
    },
  },
  sincronizarClips: {
    data: 'principales y capas: los dos clips que ya están en el timeline y hay que alinear por el sonido',
    changes: true,
    run: async (a) => {
      select(a)
      const before = JSON.stringify(projectData())
      commands.syncClips()
      await until(() => JSON.stringify(projectData()) !== before, 60_000)
    },
  },
}

interface Done {
  accion: string
  ok: boolean
  aviso?: string
  datos?: unknown
}

/** Hace las acciones en orden con las funciones de los botones; para en la primera que falle. */
export async function perform(orders: Order[]): Promise<{ ok: boolean; error: string; acciones: Done[] }> {
  const done: Done[] = []
  await ready()
  // Los avisos de la aplicación son la explicación de lo que pasó.
  let seen: { kind: string; text: string }[] = []
  let last = Math.max(0, ...state().toasts.map((t) => t.id))
  const stop = useStore.subscribe((now) => {
    for (const toast of now.toasts)
      if (toast.id > last) {
        last = toast.id
        seen.push(toast)
      }
    // Una pregunta a medias dejaría la orden colgada: se responde que no y se cuenta.
    if (now.confirm) {
      seen.push({ kind: 'info', text: `La aplicación preguntó «${now.confirm.title}» y se respondió que no.` })
      now.confirm.resolve(false)
    }
  })
  try {
    for (const order of orders) {
      const accion = String(order.accion ?? '')
      seen = []
      try {
        const action = ACTIONS[accion] ?? fail(`No existe la acción «${accion}». Hay: ${Object.keys(ACTIONS).join(', ')}.`)
        const before = JSON.stringify(projectData())
        const datos = await action.run(order)
        await ready()
        const problem = seen.find((t) => t.kind === 'error')
        if (problem) fail(problem.text)
        if (action.changes && JSON.stringify(projectData()) === before) fail(seen.at(-1)?.text ?? 'No cambió nada: revisa los datos.')
        done.push({ accion, ok: true, ...(seen.length ? { aviso: seen.at(-1)!.text } : {}), ...(datos ? { datos } : {}) })
      } catch (e) {
        const reason = seen.find((t) => t.kind === 'error')?.text ?? seen.at(-1)?.text
        const message = (e as Error).message
        done.push({ accion, ok: false, aviso: reason && reason !== message ? `${message} ${reason}` : message })
        return { ok: false, error: `La acción «${accion}» falló: ${done.at(-1)!.aviso}`, acciones: done }
      }
    }
    return { ok: true, error: '', acciones: done }
  } finally {
    stop()
  }
}

export async function task(): Promise<void> {
  try {
    const job = await platform.taskJob()
    await loadProject(job.project, job.id, (job.project as { name?: string }).name ?? null)
    await ready()
    const start = JSON.stringify(projectData())
    const result = await perform(job.actions as Order[])
    // Si una falla no se guarda nada: el proyecto queda como estaba.
    if (!result.ok) return void (await platform.taskDone(result))
    const end = projectData()
    await platform.taskDone({
      ...result,
      segundos: duration(state().clips),
      principal: place(state().clips).length,
      ...(JSON.stringify(end) === start ? {} : { proyecto: end }),
    })
  } catch (e) {
    await platform.taskDone({ ok: false, error: (e as Error).message || 'No se pudo hacer la tarea.', acciones: [] })
  }
}
