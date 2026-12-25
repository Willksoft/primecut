import { useCallback, useEffect, useRef, useState } from 'react'
import { TimelineMenu, type MenuAt } from './TimelineMenu'
import { onThumbnail } from '../media/shared'
import { commands, dropFx, dropTarget, LAYER_SECONDS, setCameraOn, type FxKind } from '../commands'
import { ADJUSTMENT, DEFAULT_TRANSITION } from '../model/fx'
import { innerDuration } from '../model/compound'
import { useLayout } from '../layout'
import { withPoint } from '../model/audio'
import { dropToPrimary, flush, follow, itemEdges, liftToLane, limits, moveItem, setItemEdge, type Item } from '../model/connected'
import { isBase, isGap, keepPositions, moveTo as moveFree } from '../model/gaps'
import { avoiding } from '../model/locks'
import * as edit from '../model/timeline'
import { roll, slip } from '../model/trim'
import { appendMedia, commit, connectMedia, currentSound, dropLogoOn, dropSound, dropText, enterCompound, enterGroup, makeRoom, notify, player, projectCanvas, snap, snapTime, type SoundDrag, type TextDrag, useStore, withGroups } from '../store'
import { SELECT_BLUE, useTheme } from '../theme'
import { GUTTER, timelineView as view } from '../timelineView'
import { cachedRanges } from '../prerender'
import { drawTimeline, FILM, fitCanvas, layout, MAIN, rowHeight, RULER, WAVE, type TimelineScene } from './timelineDraw'
import { TimelineScroll } from './TimelineScroll'
import { EditorTrackButtons } from './TrackButtons'

export const MEDIA_DRAG = 'application/x-primecut-media'
export const TEXT_DRAG = 'application/x-primecut-text'
export const SOUND_DRAG = 'application/x-primecut-sound'
export const MATERIAL_DRAG = 'application/x-primecut-material'
/** Un tipo por clase: mientras se arrastra solo se ve el tipo, no el contenido. */
export const FX_DRAG: Record<FxKind, string> = {
  transition: 'application/x-primecut-transition',
  effect: 'application/x-primecut-effect',
  filter: 'application/x-primecut-filter',
  camera: 'application/x-primecut-camera',
}
const fxKind = (types: readonly string[]) => (Object.keys(FX_DRAG) as FxKind[]).find((k) => types.includes(FX_DRAG[k]))

const EDGE = 7
/** A cuántos píxeles de la línea roja se puede agarrar. */
const HEAD_GRAB = 5

type Drag =
  | { kind: 'scrub' }
  /** Recuadro para elegir varias cosas; `base` es lo que ya estaba elegido (con Ctrl o Mayús). */
  | { kind: 'box'; x: number; y: number; toX: number; toY: number; moved: boolean; base: number[] }
  | { kind: 'press'; id: number; x: number; y: number; modified: boolean; item: boolean }
  /** Clip de la principal: `lane` 0 lo reordena; otra pista lo saca de la principal. */
  | { kind: 'move'; id: number; ids: Set<number>; index: number; x: number; start: number; at: number; lane: number }
  /** Clip conectado: `lane` 0 significa meterlo en la principal. */
  | { kind: 'slide'; id: number; x: number; original: Item[]; draft: Item[]; at: number; lane: number }
  | { kind: 'trim'; id: number; edge: 'from' | 'to'; x: number; original: edit.Clip[]; draft: edit.Clip[] }
  | { kind: 'trimItem'; id: number; edge: 'from' | 'to'; x: number; original: Item[]; draft: Item[] }
  /** Mueve el corte entre dos clips sin cambiar nada más. */
  | { kind: 'roll'; index: number; x: number; original: edit.Clip[]; draft: edit.Clip[] }
  /** Arrastra un punto de volumen. */
  | { kind: 'point'; id: number; x: number; source: number; original: edit.Clip[]; draft: edit.Clip[]; originalItems: Item[]; draftItems: Item[] }
  /** Cambia qué parte del original se ve. */
  | { kind: 'slip'; id: number; x: number; original: edit.Clip[]; draft: edit.Clip[]; originalItems: Item[]; draftItems: Item[] }

/** El timeline se dibuja en un canvas: sigue fluido con cientos de clips. */
export function Timeline() {
  const ref = useRef<HTMLCanvasElement>(null)
  const head = useRef<HTMLDivElement>(null)
  const [menu, setMenu] = useState<MenuAt | null>(null)
  const closeMenu = useCallback(() => setMenu(null), [])
  const height = useStore((s) => layout(s.items).height)
  /** Alto elegido con el borde; el contenido que no quepa se desplaza. */
  const chosen = useLayout((s) => s.timeline)

  useEffect(() => {
    const canvas = ref.current!
    const g = canvas.getContext('2d')!
    let drag: Drag | null = null
    let drop: { x: number; y: number; text?: boolean; fx?: FxKind } | null = null
    /** Dónde cortaría la cuchilla. */
    let blade: number | null = null
    let dirty = true
    let frame = 0
    const redraw = () => (dirty = true)

    const clips = () =>
      drag?.kind === 'trim' || drag?.kind === 'roll' || drag?.kind === 'slip' || drag?.kind === 'point'
        ? drag.draft
        : useStore.getState().clips
    const items = () =>
      drag?.kind === 'slide' || drag?.kind === 'trimItem'
        ? drag.draft
        : drag?.kind === 'slip' || drag?.kind === 'point'
          ? drag.draftItems
          : useStore.getState().items
    const durationOf = (clip: edit.Clip) =>
      clip.inner
        ? innerDuration(clip.inner)
        : clip.title || clip.mediaId === ADJUSTMENT || isBase(clip)
          ? 3600
          : (useStore.getState().media[clip.mediaId]?.asset?.media.duration ?? clip.to)

    /** Las filas salen de lo ya confirmado: no saltan mientras se arrastra. */
    const grid = () => layout(useStore.getState().items)

    /** Dónde está la onda de un clip: en la principal, debajo de las imágenes. */
    const waveBox = (id: number) => {
      const rows = grid()
      const item = items().find((i) => i.id === id)
      if (item) return { top: rows.top(item.lane), size: rowHeight(item.lane), start: item.at }
      const placed = edit.place(clips()).find((p) => p.clip.id === id)!
      return { top: rows.main + FILM, size: WAVE, start: placed.start }
    }
    const gainAt = (y: number, box: { top: number; size: number }) => Math.max(0, Math.min(1, 1 - (y - box.top - 3) / (box.size - 6)))

    /** Alt+clic pone un punto; arrastrar uno lo mueve. */
    const pointDrag = (e: PointerEvent, clip: edit.Clip): Drag | null => {
      if (isGap(clip)) return null
      const box = waveBox(clip.id)
      const left = view.x(box.start)
      const near = clip.points?.find(
        ([source, gain]) =>
          Math.hypot(left + edit.offsetOf(clip, source) * view.scale - e.offsetX, box.top + 3 + (1 - gain) * (box.size - 6) - e.offsetY) < 7,
      )
      if (!near && !e.altKey) return null
      const state = useStore.getState()
      const source = near ? near[0] : edit.sourceAt(clip, (e.offsetX - left) / view.scale)
      const points = near ? clip.points! : withPoint(clip.points, source, gainAt(e.offsetY, box))
      const apply = <T extends edit.Clip>(list: T[]) => list.map((c) => (c.id === clip.id ? { ...c, points } : c))
      return { kind: 'point', id: clip.id, x: e.offsetX, source, original: state.clips, draft: apply(state.clips), originalItems: state.items, draftItems: apply(state.items) }
    }

    /** Doble clic sobre un punto lo quita. */
    const removePoint = (e: MouseEvent) => {
      const found = hit(e.offsetX, e.offsetY)
      if (!found || found.locked || !found.clip.points?.length) return
      const box = waveBox(found.clip.id)
      const left = view.x(box.start)
      const rest = found.clip.points.filter(
        ([source]) => Math.abs(left + edit.offsetOf(found.clip, source) * view.scale - e.offsetX) >= 7,
      )
      if (rest.length === found.clip.points.length) return
      const state = useStore.getState()
      const apply = <T extends edit.Clip>(list: T[]) =>
        list.some((c) => c.id === found.clip.id)
          ? list.map((c) => (c.id === found.clip.id ? { ...c, points: rest.length ? rest : undefined } : c))
          : list
      commit(apply(state.clips), { items: apply(state.items), time: player.time })
    }

    const draw = () => {
      const { width, height: total } = fitCanvas(canvas, g)
      view.resize(width)
      const state = useStore.getState()
      const dark = useTheme.getState().dark
      const list = clips()
      const connected = items()
      const rows = grid()
      const scene: TimelineScene = {
        clips: list,
        items: connected,
        rows,
        tracks: state.tracks,
        markers: state.markers,
        selection: new Set(state.selection),
        markIn: state.markIn,
        markOut: state.markOut,
        cached: cachedRanges(),
        frame: projectCanvas(),
        media: (id) => state.media[id],
        sound: () => currentSound(list, connected),
      }
      drawTimeline(g, total, scene, view, dark, (ink) => {
        // Dónde caerá lo que se arrastra
        g.fillStyle = ink.mark
        const insertAt = (index: number) => {
          const placed = edit.place(list)
          const at = index < placed.length ? placed[index].start : edit.duration(list)
          g.fillRect(view.x(at) - 1.5, rows.main - 3, 3, MAIN + 6)
        }
        // Sombra de dónde quedará lo que se arrastra fuera de su sitio.
        const ghost = (at: number, length: number, lane: number) => {
          const top = lane === 0 ? rows.main : rows.top(lane)
          const size = lane === 0 ? MAIN : rowHeight(lane)
          g.fillStyle = 'rgb(255 214 10 / 0.16)'
          g.strokeStyle = ink.mark
          g.lineWidth = 1.5
          g.beginPath()
          g.rect(view.x(at), top, Math.max(6, length * view.scale), size)
          g.fill()
          g.stroke()
          g.fillStyle = ink.mark
        }
        if (drag?.kind === 'move') {
          const moving = state.clips.find((c) => c.id === (drag as { id: number }).id)
          if (drag.lane !== 0 && moving) ghost(drag.at, edit.length(moving), drag.lane)
          else if (state.magnet) insertAt(drag.index)
          else if (moving) ghost(drag.at, edit.length(moving), 0)
        }
        if (drag?.kind === 'slide' && drag.lane === 0) insertAt(indexAt(view.x(drag.at)))
        if (blade !== null) {
          g.fillStyle = ink.strong
          g.fillRect(Math.round(view.x(blade)), RULER, 1, total - RULER)
        }
        if (drop?.fx) {
          // Se marca a quién irá: el corte o el clip entero.
          const lane = rows.laneAt(drop.y)
          const target = dropTarget(drop.fx, view.time(drop.x), lane)
          if (target && drop.fx === 'transition') ghost(Math.max(0, target.start - DEFAULT_TRANSITION / 2), DEFAULT_TRANSITION, 0)
          else if (target) ghost(target.start, edit.length(target.clip), lane)
          // En una pista libre de arriba quedará una capa de efectos.
          else if (drop.fx !== 'transition' && lane > 0) ghost(view.time(drop.x), LAYER_SECONDS, lane)
        } else if (drop?.text) ghost(view.time(drop.x), 3, Math.max(1, rows.laneAt(drop.y)))
        else if (drop) {
          const lane = rows.laneAt(drop.y)
          if (lane === 0) insertAt(indexAt(drop.x))
          else ghost(view.time(drop.x), 4, lane)
        }

        if (drag?.kind === 'box' && drag.moved) {
          const left = Math.min(drag.x, drag.toX)
          const top = Math.min(drag.y, drag.toY)
          const [w, h] = [Math.abs(drag.toX - drag.x), Math.abs(drag.toY - drag.y)]
          g.save()
          // El recuadro de elegir: azul translúcido, como en el Explorador y en otros editores.
          g.fillStyle = `rgb(${SELECT_BLUE} / 0.25)`
          g.strokeStyle = `rgb(${SELECT_BLUE})`
          g.lineWidth = 1
          g.fillRect(left, top, w, h)
          g.strokeRect(left + 0.5, top + 0.5, w, h)
          g.restore()
        }
      })
    }

    /** Mueve el cursor sin tocar el canvas. */
    const place = () => {
      const x = view.x(player.time)
      // Al cambiar de pantalla el visor avisa cuando el timeline ya se está yendo.
      if (!head.current) return
      const style = head.current.style
      style.transform = `translateX(${x}px)`
      style.visibility = clips().length && x >= GUTTER && x <= view.width ? 'visible' : 'hidden'
    }

    const loop = () => {
      frame = requestAnimationFrame(loop)
      if (!dirty) return
      dirty = false
      draw()
      place()
    }

    // En lo muy corto la zona para estirar se reduce, pero no desaparece.
    const edgeOf = (x: number, left: number, right: number): 'from' | 'to' | null => {
      const zone = Math.min(EDGE, (right - left) / 3)
      if (right - left < 9) return right - x < 4 ? 'to' : null
      return x - left < zone ? 'from' : right - x < zone ? 'to' : null
    }

    /** Qué hay en un punto: un conectado, un clip principal o nada. */
    const hit = (x: number, y: number) => {
      const found = locate(x, y)
      if (!found) return null
      const { items: connected, tracks } = useStore.getState()
      const lane = found.item ? connected.find((i) => i.id === found.clip.id)!.lane : 0
      return { ...found, locked: Boolean(tracks[lane]?.locked) }
    }

    const locate = (x: number, y: number) => {
      const rows = grid()
      for (const item of items()) {
        const top = rows.top(item.lane)
        const left = view.x(item.at)
        const right = view.x(item.at + edit.length(item))
        if (y >= top && y < top + rowHeight(item.lane) && x >= left && x < right)
          return { clip: item as edit.Clip, item: true, index: -1, edge: edgeOf(x, left, right) }
      }
      if (y < rows.main || y > rows.main + MAIN) return null
      for (const placed of edit.place(clips())) {
        const left = view.x(placed.start)
        const right = view.x(placed.end)
        if (x >= left && x < right && (!isGap(placed.clip) || isBase(placed.clip)))
          return { clip: placed.clip, item: false, index: placed.index, edge: edgeOf(x, left, right) }
      }
      return null
    }

    /** Lo que toca el recuadro, sin las pistas bloqueadas. */
    const inside = (box: { x: number; y: number; toX: number; toY: number }): number[] => {
      const [x1, x2] = [Math.min(box.x, box.toX), Math.max(box.x, box.toX)]
      const [y1, y2] = [Math.min(box.y, box.toY), Math.max(box.y, box.toY)]
      const touches = (from: number, to: number, top: number, height: number) =>
        view.x(from) < x2 && view.x(to) > x1 && top < y2 && top + height > y1
      const rows = grid()
      const { tracks } = useStore.getState()
      const above = items()
        .filter((i) => !tracks[i.lane]?.locked && touches(i.at, i.at + edit.length(i), rows.top(i.lane), rowHeight(i.lane)))
        .map((i) => i.id)
      const main = tracks[0]?.locked
        ? []
        : edit
            .place(clips())
            .filter((p) => (!isGap(p.clip) || isBase(p.clip)) && touches(p.start, p.end, rows.main, MAIN))
            .map((p) => p.clip.id)
      return [...main, ...above]
    }

    const indexAt = (x: number) => edit.insertionIndex(useStore.getState().clips, view.time(x))

    /** El cursor también se pega a los cortes al arrastrarlo. */
    const scrubTo = (x: number) => {
      const time = view.time(x)
      const near = useStore.getState().snapping
        ? edit.boundaries(clips()).find((point) => Math.abs(point - time) * view.scale < 8)
        : undefined
      return near ?? time
    }

    /** Al deslizar un conectado se pega a los cortes y al cursor; si no, a un cuadro. */
    const magnet = (at: number, length: number, moving: ReadonlySet<number> = new Set()) => {
      const { snapping, markers, items: placed } = useStore.getState()
      const points = snapping ? [...edit.boundaries(clips()), player.time, ...markers.map((m) => m.at), ...itemEdges(placed, moving)] : []
      for (const point of points) {
        if (Math.abs(point - at) * view.scale < 8) return point
        if (Math.abs(point - at - length) * view.scale < 8) return Math.max(0, point - length)
      }
      return snapTime(at)
    }

    const markerAt = (e: MouseEvent) =>
      e.offsetY < RULER ? useStore.getState().markers.find((m) => Math.abs(view.x(m.at) - e.offsetX) < 7) : undefined
    const contextMenu = (e: MouseEvent) => {
      e.preventDefault()
      // Sobre la columna de la izquierda se abre el menú de la pista.
      if (e.offsetX < GUTTER && e.offsetY < grid().height) {
        const lane = grid().laneAt(e.offsetY)
        setMenu({ x: e.clientX, y: e.clientY, time: player.time, clipId: null, lane })
        return
      }
      const found = hit(e.offsetX, e.offsetY)
      if (found?.locked) return notify('Esa pista está bloqueada. Quita el candado para editarla.', { key: 'locked' })
      const id = found?.clip.id ?? null
      // Lo pulsado pasa a ser lo elegido, salvo que ya lo estuviera junto con otros.
      if (id !== null && !useStore.getState().selection.includes(id)) useStore.setState({ selection: withGroups([id]) })
      setMenu({ x: e.clientX, y: e.clientY, time: view.time(e.offsetX), clipId: id })
    }
    const openMarker = (e: MouseEvent) => {
      const marker = markerAt(e)
      if (marker) useStore.setState({ dialog: 'marker', marker: marker.id })
    }

    // Doble clic sobre un compuesto o un grupo: se entra a editar lo de dentro.
    const openCompound = (e: MouseEvent) => {
      const found = hit(e.offsetX, e.offsetY)
      if (!found || found.locked) return
      if (found.clip.inner) void enterCompound(found.clip.id)
      else if (enterGroup(found.clip.id)) redraw()
    }

    /** La cámara cuyo ojo está bajo el puntero: el botón de encenderla y apagarla. */
    const eyeAt = (x: number, y: number) => {
      const rows = grid()
      const { tracks } = useStore.getState()
      return items().find((i) => {
        if (!i.cam || i.lane <= 0 || tracks[i.lane]?.locked) return false
        const left = view.x(i.at)
        const seen = Math.max(left, GUTTER)
        const top = rows.top(i.lane)
        return view.x(i.at + edit.length(i)) - left > 40 && x >= seen && x <= seen + 19 && y >= top && y <= top + 15
      })
    }

    /** ¿Está el puntero sobre la línea roja? */
    const onHead = (x: number) => Math.abs(x - view.x(player.time)) <= HEAD_GRAB

    const down = (e: PointerEvent) => {
      // En el segundo 0 la línea está pegada a la columna de la izquierda: medio asidero cae encima.
      if (e.button !== 0 || (e.offsetX < GUTTER && !onHead(e.offsetX))) return
      const marker = markerAt(e)
      if (marker) {
        player.seek(marker.at)
        return
      }
      const eye = eyeAt(e.offsetX, e.offsetY)
      if (eye) {
        setCameraOn(new Set([eye.id]), Boolean(eye.hidden))
        useStore.setState({ selection: [eye.id] })
        return redraw()
      }
      canvas.setPointerCapture(e.pointerId)
      ;(document.activeElement as HTMLElement | null)?.blur()
      let found = hit(e.offsetX, e.offsetY)
      const state = useStore.getState()
      // La línea roja se agarra también sobre las pistas. Justo encima manda ella; a un lado, el borde del clip.
      const plain = state.tool !== 'blade' && !e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey
      if (plain && e.offsetY >= RULER && onHead(e.offsetX) && (!found?.edge || Math.abs(e.offsetX - view.x(player.time)) <= 2)) {
        player.pause()
        // Soltar sin arrastrar sigue eligiendo lo que hay debajo.
        if (found && !found.locked) useStore.setState({ selection: withGroups([found.clip.id]) })
        drag = { kind: 'scrub' }
        return redraw()
      }
      if (found?.locked) {
        notify('Esa pista está bloqueada. Quita el candado para editarla.', { key: 'locked' })
        found = null
      }
      if (state.tool === 'blade' && found) {
        const time = magnet(view.time(e.offsetX), 0)
        commands.splitAt(time, found.item ? found.clip.id : undefined)
        return redraw()
      }
      if (found && state.tool === 'select') {
        drag = pointDrag(e, found.clip)
        if (drag) {
          useStore.setState({ selection: [found.clip.id] })
          return redraw()
        }
      }
      if (found && state.tool === 'trim') {
        useStore.setState({ selection: [found.clip.id] })
        const list = state.clips
        // El borde entre dos clips se rueda; el cuerpo se desliza.
        const index = found.item || !found.edge ? -1 : found.edge === 'to' ? found.index : found.index - 1
        const rollable = index >= 0 && list[index + 1] && !isGap(list[index]) && !isGap(list[index + 1])
        if (rollable) drag = { kind: 'roll', index, x: e.offsetX, original: list, draft: list }
        else if (!found.edge)
          drag = { kind: 'slip', id: found.clip.id, x: e.offsetX, original: list, draft: list, originalItems: state.items, draftItems: state.items }
        if (drag) {
          player.pause()
          return redraw()
        }
      }
      if (!found) {
        player.pause()
        // En la regla se mueve el cursor; en el hueco de las pistas se traza un recuadro.
        if (e.offsetY >= RULER && state.tool === 'select') {
          const base = e.ctrlKey || e.metaKey || e.shiftKey ? state.selection : []
          useStore.setState({ selection: base })
          drag = { kind: 'box', x: e.offsetX, y: e.offsetY, toX: e.offsetX, toY: e.offsetY, moved: false, base }
        } else {
          if (e.offsetY >= RULER) useStore.setState({ selection: [] })
          drag = { kind: 'scrub' }
          player.seek(scrubTo(e.offsetX))
        }
      } else if (found.edge) {
        useStore.setState({ selection: [found.clip.id] })
        const common = { id: found.clip.id, edge: found.edge, x: e.offsetX }
        drag = found.item
          ? { kind: 'trimItem', ...common, original: state.items, draft: state.items }
          : { kind: 'trim', ...common, original: state.clips, draft: state.clips }
      } else {
        const { selection, clips: list } = state
        const id = found.clip.id
        let next = selection
        if (e.ctrlKey || e.metaKey) next = selection.includes(id) ? selection.filter((s) => s !== id) : [...selection, id]
        else if (e.shiftKey && selection.length && !found.item) {
          const anchor = Math.max(0, list.findIndex((c) => c.id === selection[0]))
          const range = list.slice(Math.min(anchor, found.index), Math.max(anchor, found.index) + 1).map((c) => c.id)
          next = [selection[0], ...range.filter((c) => c !== selection[0])]
        } else if (!selection.includes(id)) next = [id]
        useStore.setState({ selection: withGroups(next) })
        drag = { kind: 'press', id, x: e.offsetX, y: e.offsetY, modified: e.ctrlKey || e.metaKey || e.shiftKey, item: found.item }
      }
      redraw()
    }

    /** Arrastrando un clip hasta un lado, el timeline se desplaza (sin cambiar de escala). */
    const followEdge = (x: number, dragged: { x: number }) => {
      const side = x > view.width - 36 ? 1 : x < GUTTER + 36 ? -1 : 0
      if (!side) return
      const before = view.scroll
      view.pan(side * 18)
      dragged.x -= (view.scroll - before) * view.scale
    }

    const moveTo = (e: PointerEvent) => {
      if (!drag) {
        const cutting = useStore.getState().tool === 'blade'
        const under = hit(e.offsetX, e.offsetY)
        const found = under?.locked ? null : under
        const head = !cutting && e.offsetY >= RULER && onHead(e.offsetX)
        canvas.style.cursor = cutting ? 'crosshair' : head ? 'col-resize' : found?.edge ? 'ew-resize' : 'default'
        const next = cutting && found ? magnet(view.time(e.offsetX), 0) : null
        if (next !== blade) {
          blade = next
          redraw()
        }
        return
      }
      const state = useStore.getState()
      if (drag.kind === 'scrub') player.seek(scrubTo(e.offsetX))
      else if (drag.kind === 'box') {
        const box = drag
        followEdge(e.offsetX, box)
        box.toX = e.offsetX
        box.toY = e.offsetY
        box.moved ||= Math.hypot(box.toX - box.x, box.toY - box.y) > 5
        if (box.moved) useStore.setState({ selection: withGroups([...new Set([...box.base, ...inside(box)])]) })
      }
      // Cuenta el movimiento en cualquier dirección: también cambiar de pista en vertical.
      else if (drag.kind === 'press' && Math.hypot(e.offsetX - drag.x, e.offsetY - drag.y) > 5) {
        canvas.style.cursor = 'grabbing'
        const pressed = drag.id
        const start = edit.place(state.clips).find((p) => p.clip.id === pressed)?.start ?? 0
        drag = drag.item
          ? { kind: 'slide', id: pressed, x: drag.x, original: state.items, draft: state.items, at: 0, lane: 0 }
          : { kind: 'move', id: pressed, ids: new Set(state.selection), index: indexAt(e.offsetX), x: drag.x, start, at: start, lane: 0 }
        moveTo(e)
        return
      } else if (drag.kind === 'move') {
        const move = drag
        followEdge(e.offsetX, move)
        const moving = state.clips.find((c) => c.id === move.id)!
        const target = isGap(moving) ? 0 : grid().laneAt(e.offsetY)
        move.lane = state.media[moving.mediaId]?.info.image && target < 0 ? 0 : target
        move.index = indexAt(e.offsetX)
        move.at = Math.max(0, magnet(move.start + (e.offsetX - move.x) / view.scale, edit.length(moving)))
      } else if (drag.kind === 'slide') {
        const slide = drag
        followEdge(e.offsetX, slide)
        const item = slide.original.find((i) => i.id === slide.id)!
        const audio = state.media[item.mediaId]?.info.audioOnly
        const wanted = grid().laneAt(e.offsetY)
        const together = new Set([slide.id, ...state.selection])
        const at = magnet(item.at + (e.offsetX - slide.x) / view.scale, edit.length(item), together)
        slide.at = Math.max(0, Math.min(at, edit.duration(state.clips)))
        // Un audio solo vive en las pistas de abajo.
        const photo = state.media[item.mediaId]?.info.image
        slide.lane = (audio && wanted >= 0) || (photo && wanted < 0) ? item.lane : wanted
        // Si pisa a un vecino de la pista, se pega a su lado en vez de saltar a otra.
        slide.at = flush(slide.original, slide.lane || item.lane, slide.at, edit.length(item), together) ?? slide.at
        slide.draft = avoiding(state.tracks, slide.original, (list) => {
          let moved = moveItem(list, slide.id, slide.at, slide.lane || item.lane)
          // Los demás elegidos (o del grupo) se mueven lo mismo, cada uno en su pista.
          const delta = slide.at - item.at
          for (const other of slide.original)
            if (other.id !== slide.id && state.selection.includes(other.id)) moved = moveItem(moved, other.id, other.at + delta)
          return { items: moved }
        }).items
      } else if (drag.kind === 'point') {
        const move = drag
        const clip = [...move.original, ...move.originalItems].find((c) => c.id === move.id)!
        const box = waveBox(move.id)
        const source = Math.max(clip.from, Math.min(clip.to, edit.sourceAt(clip, (e.offsetX - view.x(box.start)) / view.scale)))
        const rest = (clip.points ?? []).filter(([t]) => Math.abs(t - move.source) > 0.001)
        const points = withPoint(rest, source, gainAt(e.offsetY, box), 0.001)
        const apply = <T extends edit.Clip>(list: T[]) => list.map((c) => (c.id === move.id ? { ...c, points } : c))
        move.draft = apply(move.original)
        move.draftItems = apply(move.originalItems)
      } else if (drag.kind === 'roll') {
        drag.draft = roll(drag.original, drag.index, (e.offsetX - drag.x) / view.scale, durationOf)
      } else if (drag.kind === 'slip') {
        // El contenido acompaña al ratón: hacia la derecha se ve lo anterior.
        const moving = drag
        const delta = -(e.offsetX - moving.x) / view.scale
        const apply = <T extends edit.Clip>(list: T[]) => list.map((c) => (c.id === moving.id ? slip(c, delta, durationOf(c)) : c))
        moving.draft = apply(moving.original)
        moving.draftItems = apply(moving.originalItems)
      } else if (drag.kind === 'trim' || drag.kind === 'trimItem') {
        const trim = drag
        if (trim.kind === 'trimItem') followEdge(e.offsetX, trim)
        const clip = trim.original.find((c) => c.id === trim.id)!
        // Un texto se puede alargar cuanto se quiera.
        const total = durationOf(clip)
        const source = clip[trim.edge] + ((e.offsetX - trim.x) / view.scale) * edit.speedOf(clip)
        if (trim.kind === 'trim') trim.draft = edit.setEdge(trim.original, trim.id, trim.edge, source, total, snap)
        else {
          // El borde se pega a las marcas, a los cortes y al cursor.
          const item = trim.original.find((i) => i.id === trim.id)!
          const speed = edit.speedOf(item)
          const edge = item.at + (source - item.from) / speed
          const { snapping, markers } = useStore.getState()
          const near = snapping
            ? [...markers.map((m) => m.at), ...edit.boundaries(state.clips), player.time, ...itemEdges(trim.original, new Set([trim.id]))].find((p) => Math.abs(p - edge) * view.scale < 8)
            : undefined
          let wanted = near === undefined ? snap(clip.mediaId, source) : item.from + (near - item.at) * speed
          const [before, after] = limits(trim.original, trim.id)
          wanted = trim.edge === 'to' ? Math.min(wanted, item.from + (after - item.at) * speed) : Math.max(wanted, item.from + (before - item.at) * speed)
          trim.draft = setItemEdge(trim.original, trim.id, trim.edge, wanted, total)
        }
      }
      redraw()
    }

    const up = (e: PointerEvent) => {
      const finished = drag
      drag = null
      canvas.style.cursor = 'default'
      if (!finished) return
      const state = useStore.getState()
      if (finished.kind === 'box') {
        // Sin arrastrar es un clic normal: lleva el cursor ahí.
        if (!finished.moved) player.seek(scrubTo(e.offsetX))
      } else if (finished.kind === 'press') {
        if (!finished.modified) useStore.setState({ selection: withGroups([finished.id]) })
        player.seek(view.time(e.offsetX))
      } else if (finished.kind === 'move') {
        if (finished.lane !== 0) {
          // De la principal a una pista: video arriba o solo su sonido abajo.
          const result = avoiding(state.tracks, state.items, (list) =>
            liftToLane(state.clips, list, finished.id, finished.at, finished.lane, state.magnet),
          )
          if (result) commit(result.clips, { items: result.items, selection: [finished.id] })
          else notify('Tiene que quedar al menos un video en la pista principal.')
        } else if (state.magnet) {
          commit(edit.move(state.clips, finished.ids, finished.index))
        } else {
          const next = moveFree(state.clips, finished.id, finished.at)
          // El clip movido arrastra a sus conectados; los demás no cambian de sitio.
          commit(next, { items: follow(state.clips, next, state.items) })
        }
      } else if (finished.kind === 'roll') {
        if (finished.draft !== finished.original) commit(finished.draft, { items: state.items, time: player.time })
      } else if (finished.kind === 'point') {
        commit(finished.draft, { items: finished.draftItems, time: player.time })
      } else if (finished.kind === 'slip') {
        const changed = JSON.stringify([finished.draft, finished.draftItems]) !== JSON.stringify([state.clips, state.items])
        if (changed) commit(finished.draft, { items: finished.draftItems, time: player.time })
      } else if (finished.kind === 'slide' && finished.lane === 0) {
        const result = dropToPrimary(state.clips, state.items, finished.id, finished.at, state.magnet)
        if (result) commit(result.clips, { items: result.items, selection: [finished.id] })
      } else if (finished.kind === 'slide' || finished.kind === 'trimItem') {
        if (JSON.stringify(finished.draft) !== JSON.stringify(state.items) && commit(state.clips, { items: finished.draft })) void makeRoom(state.items)
      } else if (finished.kind === 'trim') {
        const changed = finished.draft.some((c, i) => c.from !== state.clips[i].from || c.to !== state.clips[i].to)
        if (changed) {
          // Sin imán los demás clips no se mueven: queda hueco.
          const trimmed = state.magnet ? finished.draft : keepPositions(state.clips, finished.draft, finished.id)
          // Un lienzo estirado a mano se queda como mínimo en lo que se ha dejado.
          const next = trimmed.map((c) => (c.id === finished.id && c.canvas !== undefined ? { ...c, canvas: edit.length(c) } : c))
          // El cursor va al borde recortado para ver dónde quedó.
          const placed = edit.place(next).find((p) => p.clip.id === finished.id)!
          commit(next, {
            ...(state.magnet ? {} : { items: state.items }),
            time: finished.edge === 'from' ? placed.start : Math.max(placed.start, placed.end - 0.05),
          })
        }
      }
      redraw()
    }

    const wheel = (e: WheelEvent) => {
      e.preventDefault()
      if (e.ctrlKey) view.zoom(Math.exp(-e.deltaY / 300), e.offsetX)
      else view.pan(e.deltaX || e.deltaY)
    }

    // Arrastrar desde la biblioteca: encima = una pista, en medio = principal, debajo = audio.
    // En el hueco de debajo no hay pista: lo soltado ahí lo recoge la ventana, como en cualquier otro sitio.
    const belowRows = (e: DragEvent) => e.offsetY >= grid().height
    const dragOver = (e: DragEvent) => {
      const types = e.dataTransfer?.types ?? []
      // Un material se enseña como un texto: sobre la capa que vestirá o donde creará una.
      const text = types.includes(TEXT_DRAG) || types.includes(MATERIAL_DRAG)
      const fx = fxKind(types)
      if (!text && !fx && !types.includes(MEDIA_DRAG) && !types.includes(SOUND_DRAG)) return
      if (belowRows(e)) return dragLeave()
      e.preventDefault()
      drop = { x: e.offsetX, y: e.offsetY, text, fx }
      redraw()
    }
    const dragLeave = () => {
      drop = null
      redraw()
    }
    const dropped = (e: DragEvent) => {
      if (belowRows(e)) return
      const kind = fxKind(e.dataTransfer?.types ?? [])
      if (kind) {
        e.preventDefault()
        e.stopPropagation()
        dropFx(kind, e.dataTransfer!.getData(FX_DRAG[kind]), view.time(e.offsetX), grid().laneAt(e.offsetY))
        dragLeave()
        return
      }
      const material = e.dataTransfer?.getData(MATERIAL_DRAG)
      if (material) {
        e.preventDefault()
        e.stopPropagation()
        const found = hit(e.offsetX, e.offsetY)
        commands.dropMaterial(material, found && !found.locked && !isBase(found.clip) ? found.clip.id : null, magnet(view.time(e.offsetX), 0), grid().laneAt(e.offsetY))
        dragLeave()
        return
      }
      const text = e.dataTransfer?.getData(TEXT_DRAG)
      if (text) {
        e.preventDefault()
        e.stopPropagation()
        dropText(JSON.parse(text) as TextDrag, magnet(view.time(e.offsetX), 0), grid().laneAt(e.offsetY))
        dragLeave()
        return
      }
      const sound = e.dataTransfer?.getData(SOUND_DRAG)
      if (sound) {
        e.preventDefault()
        e.stopPropagation()
        void dropSound(JSON.parse(sound) as SoundDrag, view.time(e.offsetX))
        dragLeave()
        return
      }
      const id = e.dataTransfer?.getData(MEDIA_DRAG)
      if (!id) return
      e.preventDefault()
      e.stopPropagation()
      // Una imagen soltada sobre una pieza con logo (una intro) se lo reemplaza.
      const under = hit(e.offsetX, e.offsetY)
      if (under && !under.locked && dropLogoOn(under.clip.id, id)) {
        dragLeave()
        return
      }
      const state = useStore.getState()
      const rows = grid()
      const audio = state.media[id]?.info.audioOnly
      const inMain = e.offsetY >= rows.main && e.offsetY < rows.main + MAIN
      if (!state.clips.length || (inMain && !audio)) appendMedia(id, indexAt(e.offsetX))
      else {
        const lane = rows.laneAt(e.offsetY)
        connectMedia(id, magnet(view.time(e.offsetX), 0), lane < 0, lane || undefined)
      }
      dragLeave()
    }

    const unsubscribeStore = useStore.subscribe(redraw)
    const unsubscribeTheme = useTheme.subscribe(redraw)
    const unsubscribeThumbnails = onThumbnail(redraw)
    const unsubscribePlayer = player.subscribe(() => {
      const scroll = view.scroll
      view.reveal(player.time)
      if (view.scroll !== scroll) redraw()
      else place()
    })
    view.onChange = redraw
    const observer = new ResizeObserver(redraw)
    observer.observe(canvas)
    // La letra de la interfaz puede acabar de cargar después del primer dibujo: entonces se vuelve a pintar con ella.
    const letras = typeof document.fonts === 'undefined' ? null : document.fonts
    letras?.addEventListener('loadingdone', redraw)

    canvas.addEventListener('pointerdown', down)
    canvas.addEventListener('contextmenu', contextMenu)
    canvas.addEventListener('dblclick', openMarker)
    canvas.addEventListener('dblclick', removePoint)
    canvas.addEventListener('dblclick', openCompound)
    canvas.addEventListener('pointermove', moveTo)
    canvas.addEventListener('pointerup', up)
    canvas.addEventListener('pointercancel', up)
    canvas.addEventListener('wheel', wheel, { passive: false })
    canvas.addEventListener('dragover', dragOver)
    canvas.addEventListener('dragleave', dragLeave)
    canvas.addEventListener('drop', dropped)
    loop()

    return () => {
      cancelAnimationFrame(frame)
      unsubscribeStore()
      unsubscribeTheme()
      unsubscribeThumbnails()
      unsubscribePlayer()
      observer.disconnect()
      letras?.removeEventListener('loadingdone', redraw)
      canvas.removeEventListener('pointerdown', down)
      canvas.removeEventListener('contextmenu', contextMenu)
      canvas.removeEventListener('dblclick', openMarker)
      canvas.removeEventListener('dblclick', removePoint)
      canvas.removeEventListener('dblclick', openCompound)
      canvas.removeEventListener('pointermove', moveTo)
      canvas.removeEventListener('pointerup', up)
      canvas.removeEventListener('pointercancel', up)
      canvas.removeEventListener('wheel', wheel)
      canvas.removeEventListener('dragover', dragOver)
      canvas.removeEventListener('dragleave', dragLeave)
      canvas.removeEventListener('drop', dropped)
    }
  }, [])

  return (
    <div className="timeline-box">
    <div className="timeline" style={chosen ? { height: chosen, maxHeight: 'none' } : { height }}>
      <canvas id="timeline-canvas" ref={ref} style={{ height }} aria-label="Timeline. Usa el teclado para moverte y cortar." />
      <EditorTrackButtons />
      {menu && <TimelineMenu key={`${menu.x}-${menu.y}`} at={menu} close={closeMenu} />}
      <div ref={head} className="playhead" style={{ height }} />
    </div>
    <TimelineScroll />
    </div>
  )
}
