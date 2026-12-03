/** Lo que se hace con el sonido y la imagen de los clips: igualar volumen, reducir ruido, voz, estabilizar, quitar fondo, seguir un objeto, voz en off. Parte del almacén (store.ts, que lo vuelve a exportar). */
import { newCutout, type Behind } from './model/cutout'
import { reframeKeys, toCanvas, toSource } from './model/follow'
import { poseAt, simplify, tidyKeys } from './model/keyframes'
import { geometry } from './model/compose'
import { isFlat, tidySound, type SoundFx } from './model/voice'
import { canvasSize } from './model/compose'
import { duration, length, place, sourceAt, speedOf, type Clip } from './model/timeline'
import { ADJUSTMENT } from './model/fx'
import { platform } from './platform'
import { adopt } from './projectFiles'
import { changeClips, connectMedia, currentComposition, dismiss, firstPicture, notify, player, projectCanvas, get, set } from './store'
import { ensureCanvas } from './additions'

const chosenWithSound = () => {
  const { clips, items, selection, media } = get()
  return [...clips, ...items].filter((c) => selection.includes(c.id) && media[c.mediaId]?.info.hasAudio)
}

/** Sonoridad a la que se igualan los clips (habitual en video para internet). */
const TARGET_LUFS = -16

/** Mide lo que suena de verdad cada clip elegido y ajusta su volumen para que suenen parecido. */
export async function matchLoudness(): Promise<void> {
  const chosen = chosenWithSound()
  if (!chosen.length) return notify('Elige los clips con sonido que quieres igualar.')
  notify('Midiendo el volumen…', { key: 'loudness' })
  try {
    const volumes = new Map<number, number>()
    for (const clip of chosen) {
      const { loudness, peak } = await platform.loudness(clip.mediaId, clip.from, clip.to)
      if (loudness <= -60) continue // silencio: no hay nada que igualar
      // Sin pasar de -1 dB de pico, para no saturar.
      const gain = Math.min(10 ** ((TARGET_LUFS - loudness) / 20), peak > 0 ? 0.89 / peak : 4, 4)
      volumes.set(clip.id, Math.round(Math.max(0.05, gain) * 100) / 100)
    }
    dismiss('loudness')
    if (!volumes.size) return notify('No hay sonido que igualar.')
    changeClips(new Set(volumes.keys()), (c) => ({ ...c, volume: volumes.get(c.id)!, muted: false }))
    notify(`Volumen igualado en ${volumes.size} ${volumes.size === 1 ? 'clip' : 'clips'}. Ctrl+Z lo deshace.`, { kind: 'success' })
  } catch (e) {
    dismiss('loudness')
    notify((e as Error).message, { kind: 'error' })
  }
}

/** Crea una copia con el ruido de fondo reducido y la pone en los clips elegidos. */
export async function reduceNoise(): Promise<void> {
  const chosen = chosenWithSound()
  if (!chosen.length) return notify('Elige un clip con sonido.')
  const source = chosen[0].mediaId
  const ids = new Set(chosen.filter((c) => c.mediaId === source).map((c) => c.id))
  notify('Reduciendo el ruido. Puedes seguir editando.', { key: 'denoise' })
  try {
    const made = await platform.denoise(source)
    await adopt(made)
    dismiss('denoise')
    if (!changeClips(ids, (c) => ({ ...c, mediaId: made.id, sound: undefined }))) return notify('Los clips ya no están en el timeline.')
    notify('Ruido reducido. Escúchalo; Ctrl+Z vuelve al original.', { kind: 'success' })
  } catch (e) {
    dismiss('denoise')
    notify((e as Error).message, { kind: 'error' })
  }
}

/** Cambia la voz, ecualiza y comprime los clips elegidos, siempre partiendo del sonido sin tocar. */
export async function applySound(fx: SoundFx): Promise<void> {
  const chosen = chosenWithSound()
  if (!chosen.length) return notify('Elige un clip con sonido.')
  const settings = tidySound(fx)
  if (isFlat(settings)) return removeSound()
  const source = chosen[0].sound?.dry ?? chosen[0].mediaId
  if (!get().media[source]) return notify('Falta el sonido original.', { kind: 'error' })
  const ids = new Set(chosen.filter((c) => (c.sound?.dry ?? c.mediaId) === source).map((c) => c.id))
  notify('Procesando el sonido. Puedes seguir editando.', { key: 'sound' })
  try {
    const made = await platform.soundFx(source, settings)
    await adopt(made)
    dismiss('sound')
    if (!changeClips(ids, (c) => ({ ...c, mediaId: made.id, sound: { ...settings, dry: source } }))) return notify('Los clips ya no están en el timeline.')
    notify('Sonido aplicado. Ctrl+Z vuelve a como estaba.', { kind: 'success' })
  } catch (e) {
    dismiss('sound')
    notify((e as Error).message, { kind: 'error' })
  }
}

/** Vuelve al archivo sin ecualizar ni cambiar la voz. */
export function removeSound(): void {
  const ids = new Set(chosenWithSound().filter((c) => c.sound && get().media[c.sound.dry]).map((c) => c.id))
  if (ids.size) changeClips(ids, (c) => ({ ...c, mediaId: c.sound!.dry, sound: undefined }))
}

/** Estabiliza y corrige el obturador del video elegido; con los dos a cero vuelve al original. */
export async function applySteady(smoothing: number, shutter: number): Promise<void> {
  const { clips, items, selection, media } = get()
  const chosen = [...clips, ...items].filter((c) => {
    const info = media[c.mediaId]?.info
    return selection.includes(c.id) && info && !info.image && !info.audioOnly
  })
  if (!chosen.length) return notify('Elige un clip de video.')
  const [first] = chosen
  const source = first.steady?.dry ?? first.sound?.dry ?? first.mediaId
  if (!get().media[source]) return notify('Falta el video original.', { kind: 'error' })
  const ids = new Set(chosen.filter((c) => (c.steady?.dry ?? c.sound?.dry ?? c.mediaId) === source).map((c) => c.id))
  const off = smoothing <= 0 && shutter <= 0
  if (off && !first.steady) return
  if (!off) notify('Analizando el video. Puede tardar; puedes seguir editando.', { key: 'steady' })
  try {
    let id = source
    if (!off) {
      const made = await platform.steady(source, smoothing, shutter / 100)
      await adopt(made)
      id = made.id
    }
    const base = id
    // La voz y el ecualizador que tuviera se vuelven a poner sobre la nueva copia.
    let voiced: string | null = null
    if (first.sound) {
      const made = await platform.soundFx(base, tidySound(first.sound))
      await adopt(made)
      voiced = made.id
    }
    dismiss('steady')
    const done = changeClips(ids, (c) => ({
      ...c,
      mediaId: voiced ?? base,
      steady: off ? undefined : { smoothing, shutter, dry: source },
      sound: voiced && c.sound ? { ...c.sound, dry: base } : undefined,
    }))
    if (!done) return notify('Los clips ya no están en el timeline.')
    notify(off ? 'Vuelve a ser el video original.' : 'Video estabilizado. Ctrl+Z vuelve a como estaba.', { kind: 'success' })
  } catch (e) {
    dismiss('steady')
    notify((e as Error).message, { kind: 'error' })
  }
}

/**
 * Quita el fondo de la persona del video elegido: se analiza una vez (en segundo plano, se puede seguir editando) y
 * el clip pasa a verse recortado. El análisis se queda en el clip: quitar o volver a poner el fondo es instantáneo.
 */
export async function applyCutout(clipId?: number, detail = 352): Promise<boolean> {
  const { clips, items, selection, media, cutting } = get()
  const all = [...clips, ...items]
  const clip = all.find((c) => c.id === (clipId ?? selection[0]))
  const info = clip && media[clip.mediaId]?.info
  if (!clip || !info || info.audioOnly || clip.title || clip.mediaId === ADJUSTMENT || clip.inner) {
    notify('Elige un video o una foto para quitarle el fondo.')
    return false
  }
  const source = clip.mediaId
  if (source in cutting) {
    notify('Ya se está quitando el fondo de ese video.')
    return false
  }
  if (info.missing || !media[source]?.asset) {
    notify('Espera a que el video termine de abrirse.')
    return false
  }
  // Otro clip con ese mismo video y su recorte ya hecho: se reutiliza sin analizar otra vez.
  const known = all.find((c) => c.cutout?.of === source && media[c.cutout.matte])
  let matte = known?.cutout?.matte
  if (!matte) {
    set((s) => ({ cutting: { ...s.cutting, [source]: 0 } }))
    notify('Quitando el fondo de la persona. Tarda unos minutos; puedes seguir editando.', { key: 'cutout' })
    try {
      const made = await platform.cutout(source, detail)
      await adopt(made.matte)
      matte = made.matte.id
    } catch (e) {
      const text = (e as Error).message
      dismiss('cutout')
      notify(/cancel/i.test(text) ? 'Se canceló: no se quitó el fondo.' : text, { kind: /cancel/i.test(text) ? 'info' : 'error' })
      return false
    } finally {
      set((s) => {
        const { [source]: _, ...rest } = s.cutting
        return { cutting: rest }
      })
    }
    dismiss('cutout')
  }
  // Los clips elegidos que usan ese mismo video se recortan juntos.
  const ids = new Set([clip.id, ...all.filter((c) => selection.includes(c.id) && c.mediaId === source).map((c) => c.id)])
  const done = changeClips(ids, (c) => ({ ...c, cutout: c.cutout?.of === source ? { ...c.cutout, matte: matte!, on: true } : newCutout(matte!, source) }))
  if (!done) {
    notify('Los clips ya no están en el timeline.')
    return false
  }
  notify('Fondo quitado. Ctrl+Z vuelve a como estaba.', { kind: 'success' })
  return true
}

/** Para el análisis en marcha. */
export function cancelCutout(): void {
  platform.cancelCutout()
}

/** Poner a una capa «detrás de la persona»: pasa por detrás de lo recortado que tiene debajo. `null` lo quita. */
export function setBehind(ids: number[], behind: Behind | null): void {
  changeClips(new Set(ids), (c) => ({ ...c, behind: behind ?? undefined }))
}

/** Pone el recuadro para elegir qué seguir; empieza donde está ahora el texto o la imagen. */
export function startFollow(id: number): void {
  const item = get().items.find((i) => i.id === id)
  if (!item) return notify('El seguimiento es para textos, stickers e imágenes puestos encima del video.')
  player.pause()
  const x = item.title && !item.title.graphic && !item.title.shape ? item.title.x : 0.5 + (item.look?.x ?? 0)
  const y = item.title && !item.title.graphic && !item.title.shape ? item.title.y : 0.5 + (item.look?.y ?? 0)
  set({ trackBox: { id, x: Math.max(0.1, Math.min(0.9, x)), y: Math.max(0.1, Math.min(0.9, y)), width: 0.14, height: 0.2 } })
}

/** Sigue lo que hay en el recuadro desde el cursor y convierte el recorrido en fotogramas clave. */
export async function followTracked(): Promise<void> {
  const box = get().trackBox
  if (!box) return
  const item = get().items.find((i) => i.id === box.id)
  const time = player.time
  const main = place(get().clips).find((p) => time >= p.start - 0.002 && time < p.end)
  const info = main && get().media[main.clip.mediaId]?.info
  if (!item || !main || !info || info.image || info.audioOnly) return notify('Pon el cursor sobre un video de la pista principal.')
  if (main.clip.curve || item.curve) return notify('Quita la curva de velocidad antes de seguir.')
  if (time < item.at - 0.002 || time >= item.at + length(item)) return notify('Pon el cursor donde se ve lo que vas a pegar.')
  const layer = currentComposition()
    .tracks[0].filter((l) => l.clipId === main.clip.id && l.at <= time + 0.002)
    .at(-1)
  if (!layer) return notify('No se ve ningún video en ese instante.')
  const canvas = projectCanvas()
  const geometryAt = (t: number) => (layer.keyed ? layer.keyed(Math.max(0, t - layer.at)).geometry : layer.geometry)
  const g = geometryAt(time)
  const [x, y] = toSource(g, canvas, box.x, box.y)
  const [left, top, right, bottom] = g.crop
  const until = Math.min(main.end, item.at + length(item))
  const from = sourceAt(main.clip, time - main.start)
  notify('Siguiendo el movimiento…', { key: 'track' })
  try {
    const points = await platform.track(main.clip.mediaId, from, sourceAt(main.clip, until - main.start), {
      x,
      y,
      width: (box.width / g.width) * (1 - left - right),
      height: (box.height / g.height) * (1 - top - bottom),
    })
    dismiss('track')
    if (!points.length) return notify('No hay nada que seguir desde aquí.')
    const now = item.keys?.length
      ? poseAt(item.keys, sourceAt(item, time - item.at), item.keyEase)
      : { x: item.look?.x ?? 0, y: item.look?.y ?? 0, zoom: item.look?.zoom ?? 1, rotate: item.look?.rotate ?? 0, opacity: item.opacity ?? 1 }
    const timeOf = (source: number) => main.start + (source - main.clip.from) / speedOf(main.clip)
    const where = ([at, px, py]: [number, number, number, number]) => toCanvas(geometryAt(timeOf(at)), canvas, px, py)
    const first = where(points[0])
    const keys = points.map((point) => {
      const [cx, cy] = where(point)
      return {
        at: sourceAt(item, timeOf(point[0]) - item.at),
        x: now.x + cx - first[0],
        y: now.y + cy - first[1],
        zoom: now.zoom,
        rotate: now.rotate,
        opacity: now.opacity,
      }
    })
    const before = (item.keys ?? []).filter((k) => k.at < keys[0].at - 0.02)
    // El recorrido medido manda: las pistas propias de la colocación se quitan.
    if (!changeClips(new Set([item.id]), (c) => ({ ...c, channels: undefined, keys: tidyKeys([...before, ...simplify(keys)]), keyEase: 'linear' }))) return
    set({ trackBox: null })
    const lost = points.filter((p) => p[3] < 0.35).length / points.length
    notify(
      lost > 0.2
        ? 'Hecho, pero se perdió en algunos momentos. Revisa las claves o prueba con un recuadro sobre algo más marcado.'
        : 'Ya sigue el movimiento. Puedes retocar las claves; Ctrl+Z lo deshace.',
      { kind: lost > 0.2 ? 'info' : 'success' },
    )
  } catch (e) {
    dismiss('track')
    notify((e as Error).message, { kind: 'error' })
  }
}

/** Proyecto en vertical, con el encuadre de cada video siguiendo lo importante. */
export async function reframeVertical(): Promise<void> {
  const videos = get().clips.filter((c) => {
    const info = get().media[c.mediaId]?.info
    return info && !c.title && !info.audioOnly
  })
  if (!videos.length) return notify('Añade primero videos a la pista principal.')
  const now = projectCanvas()
  const canvas = now.width / now.height > 0.6 ? canvasSize('9:16', firstPicture(get())) : now
  notify('Buscando lo importante en cada video…', { key: 'reframe' })
  try {
    const plans = new Map<number, Partial<Clip>>()
    for (const clip of videos) {
      const info = get().media[clip.mediaId].info
      const full = geometry(info, canvas, { fill: true })
      const look = { ...clip.look, fill: true, x: 0, y: 0, zoom: 1, rotate: 0 }
      // Una foto, o un video que ya es estrecho, solo se llena el cuadro.
      if (info.image || full.width <= 1.02) {
        plans.set(clip.id, { look, keys: undefined })
        continue
      }
      const points = await platform.subject(clip.mediaId, clip.from, clip.to, 1 / full.width)
      const keys = reframeKeys(points.map((p) => [p[0], p[1]]), full.width)
      plans.set(clip.id, { look, keys: keys.length ? keys : undefined, keyEase: 'linear' })
    }
    dismiss('reframe')
    if (now.width / now.height > 0.6) set({ format: '9:16' })
    changeClips(new Set(plans.keys()), (c) => ({ ...c, ...plans.get(c.id) }))
    notify('Reencuadrado a vertical. Revisa el resultado; Ctrl+Z quita los encuadres.', { kind: 'success' })
  } catch (e) {
    dismiss('reframe')
    notify((e as Error).message, { kind: 'error' })
  }
}

let recorder: MediaRecorder | null = null

/** Graba voz en off mientras se ve el video desde el cursor. */
export async function startVoiceover(
  microphone: () => Promise<MediaStream> = () => navigator.mediaDevices.getUserMedia({ audio: true }),
): Promise<void> {
  if (recorder) return
  // Sin videos se graba sobre el lienzo.
  if (!get().clips.length) ensureCanvas()
  let stream: MediaStream
  try {
    stream = await microphone()
  } catch {
    return notify('No se pudo usar el micrófono. Revisa que esté conectado y que tenga permiso.', { kind: 'error' })
  }
  player.pause()
  const at = player.time >= duration(get().clips) - 0.2 ? 0 : player.time
  player.seek(at)
  const chunks: Blob[] = []
  recorder = new MediaRecorder(stream)
  recorder.ondataavailable = (e) => chunks.push(e.data)
  recorder.onstop = () => {
    for (const track of stream.getTracks()) track.stop()
    recorder = null
    set({ recording: false })
    player.pause()
    player.muted = false
    void keepVoiceover(new Blob(chunks), at)
  }
  // Los altavoces callan para que no se cuelen en la grabación.
  player.muted = true
  recorder.start()
  set({ recording: true })
  void player.play()
}

export const stopVoiceover = () => recorder?.stop()

/** Al cambiar de proyecto, lo que se estaba grabando se descarta. */
export function discardVoiceover(): void {
  if (!recorder) return
  const dropped = recorder
  recorder = null
  dropped.onstop = () => dropped.stream.getTracks().forEach((t) => t.stop())
  dropped.stop()
  player.muted = false
  set({ recording: false })
}

async function keepVoiceover(blob: Blob, at: number): Promise<void> {
  try {
    const data = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result as string)
      reader.onerror = () => reject(reader.error)
      reader.readAsDataURL(blob)
    })
    const made = await platform.voiceover(data.slice(data.indexOf(',') + 1))
    await adopt(made)
    connectMedia(made.id, at, true)
    // Es una voz: no debe apartarse ante otras voces, como hace la música.
    const [added] = get().selection
    set((s) => ({ items: s.items.map((i) => (i.id === added ? { ...i, duck: false } : i)) }))
    dismiss('duck-hint')
    notify('Voz en off añadida.', { kind: 'success' })
  } catch (e) {
    notify((e as Error).message, { kind: 'error' })
  }
}

/** Añade a la pista principal; los audios van a una pista conectada en el cursor. */
