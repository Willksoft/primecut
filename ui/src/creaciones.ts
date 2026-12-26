/**
 * Lo que se crea de un toque: clips cortos a partir de un video largo y un montaje de tus videos y fotos al ritmo de una
 * canción. Qué momentos y dónde cortar lo deciden model/momentos.ts y model/ritmo.ts; aquí se monta.
 */
import { detectBeats, detectPeaks } from './model/beats'
import { isBlank } from './model/background'
import type { Item } from './model/connected'
import type { Keyframe } from './model/keyframes'
import { conAire, mejoresMomentos, palabrasDe, type Momento } from './model/momentos'
import { cortes, fuerza, mejorParte, repartir, type Ritmo } from './model/ritmo'
import { arrange } from './model/takes'
import { duration, newClip, place, type Clip } from './model/timeline'
import type { Word } from './model/words'
import { createProject, loadProject, projectData } from './projectFiles'
import { addSequence, MAX_SEQUENCES, openSequence, removeSequence, sequenceList } from './sequences'
import { commit, dismiss, get, notify, player, reframeVertical, set, setWordCaptions, snap } from './store'

// ---------- Clips de un video largo ----------

/** Cómo de fuerte se habla en ese tramo del timeline, respecto a la media (1 = lo normal). */
function energiaDe(): (from: number, to: number) => number {
  const { clips, media } = get()
  const placed = place(clips)
  const nivel = (from: number, to: number) => {
    let suma = 0
    let segundos = 0
    for (const { clip, start, end } of placed) {
      const peaks = media[clip.mediaId]?.peaks
      const a = Math.max(from, start)
      const b = Math.min(to, end)
      if (!peaks || clip.muted || b <= a) continue
      const al = clip.from + (media[clip.mediaId].info.videoStart ?? 0) - start
      suma += fuerza(peaks, al + a, al + b) * (b - a)
      segundos += b - a
    }
    return segundos ? suma / segundos : 0
  }
  const normal = nivel(0, duration(clips))
  return (from, to) => (normal > 0 ? nivel(from, to) / normal : 1)
}

/** Los mejores momentos de lo que hay en el timeline. */
export const momentosDe = (words: Word[], cuantos: number, segundos: number): Momento[] => mejoresMomentos(words, { cuantos, segundos, energia: energiaDe() })

export interface OpcionesClips {
  vertical: boolean
  captions: boolean
  estilo?: string
  color?: string
}

/**
 * Hace un clip por cada momento, cada uno en su línea de tiempo. Con un video abierto se crean en una copia, así el
 * original se queda como está. Devuelve cuántos ha hecho.
 */
export async function crearClips(momentos: Momento[], words: Word[], { vertical, captions, estilo = 'sub-karaoke', color = '#c6f432' }: OpcionesClips): Promise<number> {
  const { projectId, project } = get()
  if (!momentos.length) return 0
  player.pause()
  const avisar = (texto: string) => notify(texto, { kind: 'busy', key: 'clips' })
  avisar('Preparando los clips')
  try {
    if (projectId) {
      const nombre = `${project ?? 'Video'} · Clips`
      const montado = projectData()
      if (!(await createProject(nombre))) return 0
      await loadProject(montado, get().projectId, nombre)
      avisar('Preparando los clips')
    }
    // En la copia sobran las demás líneas de tiempo: solo quedan los clips.
    if (projectId) for (const s of sequenceList()) if (!s.active) removeSequence(s.id)
    const sitio = MAX_SEQUENCES - Math.max(1, sequenceList().length)
    const hacer = momentos.slice(0, sitio)
    const total = duration(get().clips)
    let origen = sequenceList().find((s) => s.active)?.id
    const hechos: number[] = []
    // Cada copia se pone justo detrás del original: del último al primero quedan en orden.
    for (let i = hacer.length - 1; i >= 0; i--) {
      avisar(`Creando el clip ${hacer.length - i} de ${hacer.length}`)
      if (origen !== undefined) openSequence(origen)
      const id = addSequence(true, hacer[i].titulo)
      if (id === null) break
      origen ??= sequenceList().find((s) => !s.active)?.id
      const tramo = conAire(hacer[i], words, total)
      commit(arrange(get().clips, [tramo], snap), { selection: [], time: 0 })
      set({ markers: [] })
      if (vertical) await reframeVertical(true)
      if (captions) setWordCaptions(palabrasDe(words, tramo), estilo, color)
      // Lo montado es el punto de partida del clip: deshacer no lo deja a medias.
      set({ past: [], future: [], selection: [] })
      hechos.unshift(id)
    }
    if (projectId && origen !== undefined && hechos.length) removeSequence(origen)
    if (hechos.length) openSequence(hechos[0])
    player.seek(0)
    if (hechos.length) notify(hechos.length === 1 ? 'Clip listo.' : `${hechos.length} clips listos. Cada uno está en su pestaña, encima de las pistas.`, { kind: 'success' })
    return hechos.length
  } catch (e) {
    notify((e as Error).message, { kind: 'error' })
    return 0
  } finally {
    dismiss('clips')
  }
}

// ---------- Video al ritmo de la música ----------

/** Lo que se puede montar: videos y fotos de la biblioteca, y las canciones. */
export function materialDelRitmo(): { planos: string[]; canciones: string[] } {
  const { order, media } = get()
  const listos = order.filter((id) => media[id]?.asset && !media[id].info.missing && !/^Base | - fondo [0-9a-f]{10}\./.test(media[id].info.name))
  return {
    planos: listos.filter((id) => !media[id].info.audioOnly),
    // Un efecto suelto no es una canción.
    canciones: listos.filter((id) => media[id].info.audioOnly && media[id].info.duration >= 5),
  }
}

export interface AlRitmo {
  cancion: string
  planos: string[]
  ritmo: Ritmo
  /** Lo que dura el video; 0, la canción entera. */
  segundos: number
  /** Un golpe de cámara en cada cambio de plano. */
  movimiento: boolean
}

/** Cada plano entra con un golpe de zoom o con un acercamiento lento, por turnos. */
function golpeDeCamara(clip: Clip, i: number): Pick<Clip, 'keys' | 'keyEase' | 'motionBlur'> {
  const clave = (at: number, zoom: number): Keyframe => ({ at, x: 0, y: 0, zoom, rotate: 0, opacity: 1 })
  const largo = clip.to - clip.from
  const golpe = Math.min(0.35 * (clip.speed ?? 1), largo * 0.8)
  if (i % 2) return { keys: [clave(clip.from, 1.02), clave(clip.to, 1.1)], keyEase: 'linear' }
  return { keys: [clave(clip.from, 1.18), clave(clip.from + golpe, 1.03)], keyEase: 'brake', motionBlur: true }
}

/** Monta tus videos y fotos cambiando de plano en los golpes de la canción. Si ya había algo, va en otra línea de tiempo. */
export function montarAlRitmo({ cancion, planos, ritmo, segundos, movimiento }: AlRitmo): number {
  const { media } = get()
  const musica = media[cancion]
  if (!musica?.peaks) throw new Error('Espera a que la canción termine de abrirse.')
  if (!planos.length) throw new Error('Elige al menos un video o una foto.')
  const { peaks } = musica
  const salto = musica.info.videoStart ?? 0
  const [entra, sale] = [musica.marks?.[0] ?? 0, musica.marks?.[1] ?? musica.info.duration]
  const golpes = detectBeats(peaks, entra + salto, sale + salto)
  const marcados = golpes.length > 3 ? golpes : detectPeaks(peaks, entra + salto, sale + salto, 0.5)
  if (marcados.length < 2) throw new Error('No encuentro un ritmo claro en esa canción. Prueba con otra.')
  const largo = sale - entra
  const quiere = segundos > 0 && segundos < largo ? segundos : largo
  const desde = quiere < largo ? mejorParte(peaks, marcados, quiere, entra + salto, sale + salto) : entra + salto
  const marcas = cortes(peaks, marcados, ritmo, desde, Math.min(sale + salto, desde + quiere))
  const huecos = repartir(
    marcas,
    planos.flatMap((id) => (media[id]?.asset ? [{ id, dura: media[id].info.image ? Infinity : media[id].info.duration }] : [])),
  )
  if (!huecos.length) throw new Error('Espera a que los videos terminen de abrirse.')
  const aparte = !isBlank(get().clips, get().items)
  if (aparte && addSequence(false, 'Al ritmo') === null) return 0
  const clips = huecos.map((h, i): Clip => {
    const clip: Clip = { ...newClip(h.id, h.to), from: h.from, to: h.to, muted: true, look: { fill: true }, ...(h.speed ? { speed: h.speed } : {}) }
    return movimiento ? { ...clip, ...golpeDeCamara(clip, i) } : clip
  })
  const total = marcas.at(-1)! - marcas[0]
  const musicaPuesta: Item = {
    ...newClip(cancion, musica.info.duration),
    from: desde - salto,
    to: desde - salto + total,
    fadeOut: Math.min(1.2, total / 4),
    at: 0,
    lane: -1,
    duck: false,
  }
  player.pause()
  commit(clips, { items: [musicaPuesta], selection: [], time: 0 })
  player.seek(0)
  notify(`Montado al ritmo: ${huecos.length} planos${aparte ? ', en su propia pestaña' : ''}.`, { kind: 'success' })
  return huecos.length
}
