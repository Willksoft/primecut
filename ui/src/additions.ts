/** Poner cosas en el timeline: textos, sonidos, gráficos, piezas, logos y elementos guardados. Parte del almacén (store.ts, que lo vuelve a exportar). */
import { addElement, type MyElement } from './myElements'
import { drawGraphic } from './media/graphics'
import { nativeParts, type Native } from './media/native'
import { scanParts } from './media/pieceparts'
import { room } from './model/room'
import { base, isBlank, tail, withBase } from './model/background'
import { TAKES_LOGO } from './model/graphics'
import { paletteOf, pieceColorsFromLogo, type LogoPalette } from './model/logocolors'
import { usePrefs } from './preferences'
import { kitKind } from './model/kit'
import { connect, MAX_LANES, type Item, flush } from './model/connected'
import { avoiding } from './model/locks'
import { type ProjectFile } from './model/project'
import { duration, length, newClip, nextId, type Clip } from './model/timeline'
import { base64 } from './model/color'
import { styled, TITLE } from './model/title'
import { freshLink } from './model/links'
import { graphicKind, isBackground, lively, TAKES_PHOTOS } from './model/graphics'
import { SOUNDS, wav, type Sound } from './model/sfx'
import { type MotionPlan } from './model/motionplans'
import { soundFor, type SoundChoice } from './model/elementsounds'
import { hosted, platform, type MediaDto } from './platform'
import { adopt, createProject } from './projectFiles'
import { applyMine, applyMotion, commit, connectMedia, dismiss, libraryPhotos, notify, player, projectCanvas, snapTime, snapshot, useStore, get, set } from './store'

export function laneAbove(items: Item[], from: number, to: number): number {
  const busy = items.filter((i) => i.lane > 0 && i.at < to && i.at + length(i) > from).map((i) => i.lane)
  return Math.min(MAX_LANES, Math.max(0, ...busy) + 1)
}

export const textClip = (title: Clip['title'], seconds: number): Clip => ({ ...newClip(TITLE, seconds), muted: true, title })

/** Pone un título de 3 s en el cursor, encima de lo que haya. */
export function addTitle(style = 'title'): void {
  const { clips, items, tracks } = get()
  if (!clips.length) return void (ensureCanvas() && addTitle(style))
  player.pause()
  const at = snapTime(Math.min(player.time, Math.max(0, duration(clips) - 0.1)))
  const placed = avoiding(tracks, items, (list) => {
    const seconds = usePrefs.getState().textSeconds
    const item: Item = { ...textClip(styled(style, 'Escribe aquí'), seconds), at, lane: laneAbove(list, at, at + seconds) }
    return { items: [...list, item], added: item }
  })
  if (commit(clips, { items: placed.items, selection: [placed.added.id], time: player.time })) void makeRoom(items)
}

/** Deja un archivo hecho aquí en la biblioteca, una sola vez por nombre, y espera a que esté listo. */
const making = new Map<string, Promise<string | null>>()
export function generated(name: string, extension: '.wav' | '.png', bytes: () => Uint8Array): Promise<string | null> {
  // Dos peticiones seguidas del mismo archivo comparten la que ya está en marcha.
  let made = making.get(name)
  if (!made) making.set(name, (made = produce(name, extension, bytes).finally(() => making.delete(name))))
  return made
}

async function produce(name: string, extension: '.wav' | '.png', bytes: () => Uint8Array): Promise<string | null> {
  const ready = async (id: string, tries: number) => {
    const usable = () => Boolean(get().media[id]?.asset && (extension !== '.wav' || get().media[id].peaks))
    for (let waited = 0; waited < tries && !usable(); waited++) await new Promise((resolve) => setTimeout(resolve, 50))
    return Boolean(get().media[id]?.asset)
  }
  const known = get().order.find((id) => get().media[id].info.name.startsWith(`${name} - `))
  // El que ya estaba puede faltar o no haber abierto: entonces se hace otro.
  if (known && !get().media[known].info.missing && (await ready(known, 100))) return known
  const made = await platform.generate(name, extension, base64(bytes()))
  await adopt(made)
  return (await ready(made.id, 600)) ? made.id : null
}

/** Una pieza detrás de otra: dos clics seguidos no se pisan. */
let turn: Promise<unknown> = Promise.resolve()
function inTurn<T>(run: () => Promise<T>): Promise<T> {
  const next = turn.then(run)
  turn = next.catch(() => {})
  return next
}

/** La pista principal nunca está vacía (lleva el fondo por defecto); esto lo asegura por si acaso. */
export function ensureCanvas(): boolean {
  if (!get().clips.length) set({ clips: withBase([], get().items) })
  return true
}

/** Añade un efecto de sonido en ese instante, en una pista de audio libre. */
export async function addSound(sound: Sound, at = player.time): Promise<void> {
  ensureCanvas()
  try {
    const id = await generated(sound.name, '.wav', () => wav(sound.samples()))
    if (!id) return notify('No se pudo crear el sonido.', { kind: 'error' })
    connectMedia(id, at, true)
    // Un efecto no se aparta cuando hay voz, como sí hace la música.
    const [added] = get().selection
    set((s) => ({ items: s.items.map((i) => (i.id === added ? { ...i, duck: false } : i)) }))
    dismiss('duck-hint')
  } catch (e) {
    notify((e as Error).message, { kind: 'error' })
  }
}

/** Un sonido que se arrastra o se añade desde el panel: de tu biblioteca o de la aplicación. */
export type SoundDrag = { path: string } | { own: string }

export async function dropSound(from: SoundDrag, at = player.time): Promise<void> {
  if ('path' in from) return addSoundFile(from.path, at)
  const sound = SOUNDS.find((s) => s.id === from.own)
  if (sound) return addSound(sound, at)
}

/** Pone en el cursor un sonido de la biblioteca propia. */
export async function addSoundFile(path: string, at = player.time): Promise<void> {
  ensureCanvas()
  try {
    const made = await platform.soundImport(path)
    if (!get().order.includes(made.id)) await adopt(made)
    for (let waited = 0; waited < 200 && !get().media[made.id]?.asset; waited++) await new Promise((resolve) => setTimeout(resolve, 50))
    connectMedia(made.id, at, true)
    const [added] = get().selection
    set((s) => ({ items: s.items.map((i) => (i.id === added ? { ...i, duck: false } : i)) }))
    dismiss('duck-hint')
  } catch (e) {
    notify((e as Error).message, { kind: 'error' })
  }
}

/**
 * Deja la pista principal con el fondo por defecto de esos segundos y el formato dado: sobre él van
 * las capas de una plantilla. No usa ningún archivo. Un solo paso de Deshacer.
 */
export function blackBase(seconds: number, ratio: '16:9' | '9:16' | '4:5'): boolean {
  const before = snapshot()
  set((s) => ({ format: ratio, clips: [base(seconds)], items: [], selection: [], past: [...s.past, before], future: [] }))
  return true
}

/**
 * Después de poner, mover o alargar algo encima del video: que quepa entero. `previous` son
 * los conectados de antes. Va en el mismo paso de Deshacer que lo que lo ha provocado.
 */
export async function makeRoom(previous: Item[]): Promise<void> {
  const { clips, items, tracks } = get()
  if (!clips.length || tracks[0]?.locked) return
  const changed = items.filter((i) => !previous.includes(i))
  if (!changed.length) return
  // La cola es un fondo negro sin archivo: no hay nada que preparar ni que pueda fallar.
  const next = room(clips, items, changed, () => tail(1), previous)
  if (next !== clips) set({ clips: next })
}

/** Pone un fondo (debajo de todo) o un elemento (encima) en ese instante. */

export function addGraphic(title: NonNullable<Clip['title']>, time = player.time, lane?: number): Promise<void> {
  return inTurn(() => putGraphic(title, time, lane))
}

async function putGraphic(title: NonNullable<Clip['title']>, time: number, lane?: number): Promise<void> {
  if (usePrefs.getState().entrances) title = lively(title)
  // Los que enseñan fotos cogen las de la biblioteca.
  if (title.graphic && TAKES_PHOTOS.includes(title.graphic.kind) && !title.graphic.images?.length && !title.graphic.models)
    title = { ...title, graphic: { ...title.graphic, images: libraryPhotos(), auto: true } }
  if (!get().clips.length) {
    ensureCanvas()
    time = 0
  }
  const { clips, items, tracks } = get()
  player.pause()
  const total = duration(clips)
  let wanted = time
  if (title.graphic!.kind.startsWith('ct-')) {
    // Los cortes son los de la pista principal y los comienzos de lo que hay encima.
    const cuts = [...clips.reduce<number[]>((list, c) => [...list, (list.at(-1) ?? 0) + length(c)], []).slice(0, -1), ...items.filter((i) => i.lane > 0 && i.at > 0.3).map((i) => i.at)]
    const near = cuts.filter((c) => Math.abs(c - time) < 2).sort((a, b) => Math.abs(a - time) - Math.abs(b - time))[0]
    wanted = Math.max(0, (near ?? time) - 0.6)
  }
  const at = snapTime(Math.min(wanted, Math.max(0, total - 0.1)))
  const background = isBackground(title.graphic!.kind)
  // Entra con todo lo que dura, aunque pase del final: el video crece lo que haga falta.
  const seconds = background ? Math.max(total - at, 4) : (kitKind(title.graphic!.kind)?.seconds ?? 4)
  const placed = avoiding(tracks, items, (list) => {
    const over = list.filter((i) => i.lane > 0 && i.at < at + seconds && i.at + length(i) > at)
    // Un fondo va debajo: lo que ya había en ese rato sube una pista.
    const lifted = background ? list.map((i) => (over.includes(i) ? { ...i, lane: Math.min(MAX_LANES, i.lane + 1) } : i)) : list
    // Soltado en una pista concreta se queda en ella, pegado al vecino si lo pisa.
    const spot = !background && lane && lane > 0 ? flush(list, lane, at, seconds) : null
    const item: Item = { ...textClip(title, seconds), at: spot ?? at, lane: background ? 1 : spot !== null ? lane! : laneAbove(list, at, at + seconds) }
    return { items: [...lifted, item], added: item }
  })
  useStore.setState({ inspectorTab: 'text' })
  // Su sonido entra en el mismo paso: deshacer quita los dos.
  const choice = get().elementSounds ? soundFor(title.graphic!.kind, graphicKind(title.graphic!.kind).group) : null
  const sound = choice ? await importSound(choice) : null
  let next = placed.items
  if (sound) next = withSound(next, placed.added.id, sound)
  if (commit(clips, { items: next, selection: [placed.added.id], time: at })) await makeRoom(items)
}

/** El sonido de la biblioteca ya abierto; si no está, el que fabrica la aplicación. Null si no se puede. */
async function importSound(choice: SoundChoice): Promise<string | null> {
  try {
    const { sounds } = await platform.soundLibrary()
    const named = (group: string, name: string) => sounds.find((s) => s.group === group && s.name === name)
    const found = named(choice.group, choice.name) ?? (choice.also ? named(...choice.also) : undefined)
    let made: MediaDto | null = found ? await platform.soundImport(found.path) : null
    if (!made && hosted) {
      const own = SOUNDS.find((s) => s.id === choice.fallback) ?? SOUNDS.find((s) => s.id === 'click')!
      const id = await generated(own.name, '.wav', () => wav(own.samples()))
      made = id ? (get().media[id]?.info ?? null) : null
    }
    if (!made) return null
    if (!get().order.includes(made.id)) await adopt(made)
    for (let waited = 0; waited < 200; waited++) {
      const media = get().media[made.id]
      if (!media || media.asset) break
      await new Promise((resolve) => setTimeout(resolve, 50))
    }
    return get().media[made.id]?.asset ? made.id : null
  } catch {
    return null
  }
}

/** Ata a la capa `owner` ese sonido, empezando donde ella. */
function withSound(items: Item[], owner: number, mediaId: string): Item[] {
  const piece = items.find((i) => i.id === owner)
  const media = get().media[mediaId]
  if (!piece || !media?.asset) return items
  const link = piece.link ?? freshLink(items)
  const rest = items.filter((i) => !(piece.link !== undefined && i.sfxOf === piece.link)).map((i) => (i.id === owner ? { ...i, link } : i))
  const placed = connect(rest, mediaId, media.asset.media.duration, piece.at, true)
  return placed.items.map((i) => (i.id === placed.added.id ? { ...i, sfxOf: link, duck: false, volume: 0.8 } : i))
}

/** Los colores de una imagen ya abierta de la biblioteca (su copia pequeña basta), o nada si aún no está. */
export function logoPalette(mediaId: string): LogoPalette | null {
  const image = get().media[mediaId]?.asset?.image
  if (!image) return null
  const w = Math.max(1, Math.min(160, image.width))
  const h = Math.max(1, Math.round((image.height * w) / image.width))
  const canvas = new OffscreenCanvas(w, h)
  const g = canvas.getContext('2d')
  if (!g) return null
  g.drawImage(image, 0, 0, w, h)
  return paletteOf(g.getImageData(0, 0, w, h).data)
}

/**
 * Pone o quita el logo de una pieza o, con `all`, de todas las del proyecto que admiten uno. Con `takeColors`, la
 * pieza toma también los colores del logo (su color como acento, y fondo y texto que lo dejen leer).
 */
export function setPieceLogo(id: number, change: { logo?: string; logoColor?: string }, all = false, takeColors = false): void {
  const { clips, items } = get()
  const palette = takeColors && change.logo ? logoPalette(change.logo) : null
  let count = 0
  const next = items.map((i) => {
    const graphic = i.title?.graphic
    if (!graphic || !(all ? TAKES_LOGO.has(graphic.kind) : i.id === id)) return i
    count++
    const colors = palette?.colors.length && graphic.colors?.length ? pieceColorsFromLogo(graphic.kind, graphic.colors, palette) : graphic.colors
    return { ...i, title: { ...i.title!, graphic: { ...graphic, logo: change.logo, logoColor: change.logo ? change.logoColor : undefined, ...(colors ? { colors } : {}) } } }
  })
  if (!count || !commit(clips, { items: next })) return
  if (all) notify(`Logo puesto en ${count} ${count === 1 ? 'pieza' : 'piezas'}${palette?.colors.length ? ', con sus colores' : ''}.`, { kind: 'success' })
}

/** Una imagen de la biblioteca soltada sobre una pieza con logo: lo reemplaza y toma sus colores. Dice si lo hizo. */
export function dropLogoOn(id: number, mediaId: string): boolean {
  const piece = get().items.find((i) => i.id === id)
  const kind = piece?.title?.graphic?.kind
  if (!kind || !TAKES_LOGO.has(kind) || !get().media[mediaId]?.info.image) return false
  setPieceLogo(id, { logo: mediaId }, false, true)
  notify('Logo reemplazado, con sus colores.', { kind: 'success' })
  return true
}

/** Elige un archivo de logo y lo pone en todas las piezas con marca. */
export async function importProjectLogo(): Promise<void> {
  try {
    const made = await platform.pickPicture()
    if (!made) return
    await adopt(made)
    setPieceLogo(0, { logo: made.id }, true)
  } catch (e) {
    notify((e as Error).message, { kind: 'error' })
  }
}

/** Elige un archivo de logo y lo pone en la pieza. */
export async function importLogo(id: number, takeColors = false): Promise<void> {
  try {
    const made = await platform.pickPicture()
    if (!made) return
    await adopt(made)
    setPieceLogo(id, { logo: made.id }, false, takeColors)
  } catch (e) {
    notify((e as Error).message, { kind: 'error' })
  }
}

/** Cambia o quita el sonido de una pieza. */
export async function setElementSound(id: number, choice: SoundChoice | null): Promise<void> {
  const mediaId = choice ? await importSound(choice) : null
  if (choice && !mediaId) return notify('No se pudo abrir ese sonido.', { kind: 'error' })
  const { clips, items } = get()
  const piece = items.find((i) => i.id === id)
  if (!piece) return
  const next = mediaId ? withSound(items, id, mediaId) : items.filter((i) => !(piece.link !== undefined && i.sfxOf === piece.link))
  if (commit(clips, { items: next, selection: [id], time: player.time })) await makeRoom(items)
}

/**
 * Abre un proyecto listo con todas sus piezas. Si lo que está abierto tiene algo, se crea
 * un proyecto nuevo: no se pisa nada.
 */
export async function openReady(name: string, plan: (photos: string[]) => MotionPlan): Promise<void> {
  if (get().progress !== null) return
  try {
    if ((get().screen === 'home' || !isBlank(get().clips, get().items)) && !(await createProject(name))) return
    await applyMotion(plan(libraryPhotos()))
  } catch (e) {
    notify((e as Error).message, { kind: 'error' })
  }
}

/** Abre una plantilla propia con sus videos y sonidos (ver myLibrary.ts): un proyecto nuevo con todo lo que traía. */
export async function openTemplateFile(name: string, file: ProjectFile): Promise<void> {
  if (get().progress !== null) return
  try {
    if ((get().screen === 'home' || !isBlank(get().clips, get().items)) && !(await createProject(name))) return
    await applyMine(file, [], false)
  } catch (e) {
    notify((e as Error).message, { kind: 'error' })
  }
}

/** Una copia de la capa que solo enseña esas partes; el fondo propio se queda en la primera. */
function onlyParts(item: Item, parts: number[], first: boolean): Item {
  const graphic = item.title!.graphic!
  return {
    ...structuredClone(item),
    id: nextId(),
    group: undefined,
    title: { ...structuredClone(item.title!), graphic: { ...structuredClone(graphic), only: parts, hide: undefined, loop: 'quieto', ...(first ? {} : { back: undefined }) } },
  }
}

const sharing = (a: Item, b: Item) => a.at < b.at + length(b) - 0.001 && b.at < a.at + length(a) - 0.001

/** Saca una parte a su propia capa, encima; la de antes deja de enseñarla. */
export function extractPart(id: number, part: number): void {
  const { clips, items } = get()
  const item = items.find((i) => i.id === id)
  const graphic = item?.title?.graphic
  if (!item || !graphic) return
  const lane = laneAbove(items, item.at, item.at + length(item))
  const copy = { ...onlyParts(item, [part], false), lane }
  if (items.some((i) => i.lane === lane && sharing(i, copy))) return notify('No quedan pistas libres encima.', { kind: 'error' })
  const rest: typeof graphic = graphic.only?.length ? { ...graphic, only: graphic.only.filter((p) => p !== part) } : { ...graphic, hide: [...(graphic.hide ?? []), part], loop: 'quieto' }
  const next = items.map((i) => (i.id === id ? { ...i, title: { ...i.title!, graphic: rest } } : i))
  commit(clips, { items: [...next, copy], selection: [copy.id], time: player.time })
}

/** Cada parte en su capa, en el orden en que se pintan. Las capas que había encima suben. */
export function splitParts(id: number, parts: number[]): void {
  const { clips, items } = get()
  const item = items.find((i) => i.id === id)
  if (!item?.title?.graphic) return
  const highest = Math.max(item.lane, ...items.map((i) => i.lane))
  const layers = Math.min(parts.length, MAX_LANES - highest + 1)
  if (layers < 2) return notify('No quedan pistas libres para separarla.', { kind: 'error' })
  // Con más partes que pistas, las vecinas van juntas.
  const groups = Array.from({ length: layers }, (_, n) => parts.slice(Math.floor((n * parts.length) / layers), Math.floor(((n + 1) * parts.length) / layers)))
  const made = groups.map((group, n) => ({ ...onlyParts(item, group, n === 0), lane: item.lane + n }))
  const others = items.filter((i) => i.id !== id).map((i) => (i.lane > item.lane ? { ...i, lane: i.lane + layers - 1 } : i))
  if (commit(clips, { items: [...others, ...made], selection: [made[0].id], time: player.time }))
    notify(layers < parts.length ? `${parts.length} partes en ${layers} capas (no hay más pistas).` : `${layers} partes, cada una en su capa.`, { kind: 'success' })
}

/**
 * La pieza pasada a capas sueltas de verdad: textos y figuras sencillas quedan como textos y formas editables, tal
 * como se ven en el cursor; lo demás sigue siendo parte de la pieza, con su animación. Devuelve cuántas son nativas.
 */
export function nativeLayers(id: number): number {
  const { clips, items } = get()
  const item = items.find((i) => i.id === id)
  const graphic = item?.title?.graphic
  if (!item || !graphic) {
    notify('Elige una pieza en las pistas.')
    return 0
  }
  const seconds = length(item)
  const inside = player.time - item.at
  // Con el cursor fuera, o cuando aún está entrando, se mira con la pieza ya puesta.
  const t = inside > 0.4 && inside < seconds - 0.05 ? inside : seconds * 0.7
  const found = nativeParts(item.title!, projectCanvas(), t, seconds)
  const all = scanParts(item.title!, drawGraphic).parts.map((p) => p.id).filter((p) => !graphic.only?.length || graphic.only.includes(p))
  // En el orden en que se pintan; las que siguen como pieza y van seguidas comparten capa.
  const entries: ({ native: Native[]; part: number } | { piece: number[] })[] = []
  for (const part of all.filter((p) => !graphic.hide?.includes(p))) {
    const native = found.get(part)
    const last = entries.at(-1)
    if (native) entries.push({ native, part })
    else if (last && 'piece' in last) last.piece.push(part)
    else entries.push({ piece: [part] })
  }
  if (!entries.some((e) => 'native' in e)) {
    notify('Esta pieza no tiene textos ni figuras sencillas que pasar a capas. Con «Separar todas en capas» puedes moverlas igualmente.')
    return 0
  }
  // El fondo propio de la pieza va con una capa de pieza, debajo de todo.
  if (graphic.back && 'native' in entries[0]) entries.unshift({ piece: [-1] })
  const highest = Math.max(item.lane, ...items.map((i) => i.lane))
  const room = MAX_LANES - highest + 1
  const count = () => entries.reduce((n, e) => n + ('native' in e ? e.native.length : 1), 0)
  // Si no caben, las últimas vuelven a ser parte de la pieza.
  for (let i = entries.length - 1; i >= 0 && count() > room; i--) {
    const e = entries[i]
    if (!('native' in e)) continue
    const next = entries[i + 1]
    if (next && 'piece' in next) {
      next.piece.unshift(e.part)
      entries.splice(i, 1)
    } else entries[i] = { piece: [e.part] }
  }
  if (count() > room || !entries.some((e) => 'native' in e)) {
    notify('No quedan pistas libres para separarla.', { kind: 'error' })
    return 0
  }
  const made: Item[] = []
  let natives = 0
  for (const entry of entries) {
    if ('piece' in entry) made.push({ ...onlyParts(item, entry.piece, made.length === 0), lane: item.lane + made.length })
    else
      for (const layer of entry.native) {
        natives++
        made.push({ ...structuredClone(item), id: nextId(), group: undefined, name: layer.name, title: structuredClone(layer.title), lane: item.lane + made.length })
      }
  }
  const others = items.filter((i) => i.id !== id).map((i) => (i.lane > item.lane ? { ...i, lane: i.lane + made.length - 1 } : i))
  if (!commit(clips, { items: [...others, ...made], selection: [made.at(-1)!.id], time: player.time })) return 0
  const rest = made.length - natives
  notify(`${natives} ${natives === 1 ? 'capa editable' : 'capas editables'}${rest ? ` y ${rest} que ${rest === 1 ? 'sigue' : 'siguen'} como parte de la pieza` : ''}. Ctrl+Z vuelve atrás.`, { kind: 'success' })
  return natives
}

/** Guarda las capas elegidas (formas, textos, iconos y gráficos) como un elemento propio. */
export function saveElement(name = ''): void {
  const { items, selection, media } = get()
  const chosen = items.filter((i) => selection.includes(i.id) && (i.title || i.inner))
  if (!chosen.length) return notify('Elige en las pistas las formas, textos o gráficos que lo forman.')
  const from = Math.min(...chosen.map((i) => i.at))
  const low = Math.min(...chosen.map((i) => i.lane))
  // Las fotos de la biblioteca son de este equipo: no viajan con el elemento.
  const clean = (i: Item): Item => {
    const graphic = i.title?.graphic
    const own = graphic?.images?.some((id) => media[id]) ? { ...i.title!, graphic: { ...graphic, images: undefined, fit: undefined, auto: true } } : i.title
    const title = own?.graphic?.logo ? { ...own, graphic: { ...own.graphic, logo: undefined } } : own
    return { ...i, ...(title ? { title } : {}), at: Math.round((i.at - from) * 1000) / 1000, lane: i.lane - low, group: undefined }
  }
  const saved = addElement(name || chosen.find((i) => i.title?.text.trim())?.title!.text.split('\n')[0].slice(0, 28) || '', chosen.map(clean))
  if (saved) notify(`«${saved}» guardado en Gráficos → Mis elementos.`, { kind: 'success' })
  else notify('No queda sitio para guardar más elementos: borra alguno.', { kind: 'error' })
}

/** Pone un elemento propio en el cursor, con sus capas en pistas libres. */
export function insertElement(element: MyElement, time = player.time): Promise<void> {
  return inTurn(async () => {
    if (!get().clips.length) {
      ensureCanvas()
      time = 0
    }
    const { clips, items, tracks } = get()
    player.pause()
    const at = snapTime(Math.min(time, Math.max(0, duration(clips) - 0.1)))
    const span = Math.max(...element.items.map((i) => i.at + length(i)))
    const placed = avoiding(tracks, items, (list) => {
      const base = laneAbove(list, at, at + span)
      const added = element.items.map((i): Item => ({ ...structuredClone(i), id: nextId(), at: at + i.at, lane: Math.min(MAX_LANES, base + i.lane) }))
      return { items: [...list, ...added], added: added[0] }
    })
    const fresh = placed.items.filter((i) => !items.some((o) => o.id === i.id)).map((i) => i.id)
    useStore.setState({ inspectorTab: 'text' })
    if (commit(clips, { items: placed.items, selection: fresh, time: at })) await makeRoom(items)
  })
}

/** Monta una plantilla de motion graphics: base negra, capas y sus sonidos. Un solo Deshacer. */
