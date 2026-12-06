/**
 * Escribir y borrar sobre el propio video: una caja de texto transparente puesta justo encima de las letras, con su
 * misma tipografía y sitio. Lo que se ve es el video, que cambia con cada tecla; de la caja solo se ven el cursor y
 * lo seleccionado. Se termina con Esc, Ctrl + Intro o pulsando fuera; un texto que se deja vacío se quita.
 */
import { useEffect, useLayoutEffect, useReducer, useRef, useState, type CSSProperties } from 'react'
import { commands } from '../commands'
import { layerGeometry } from '../media/hittest'
import { textBlock } from '../media/titles'
import { titleAt } from '../model/fxanim'
import type { Clip } from '../model/timeline'
import { familyOf } from '../model/title'
import { beginChange, commit, player, projectCanvas, useStore } from '../store'
import { restOf } from '../textPlayback'
import { useViewerUi } from '../viewerUi'
import { useViewZoom } from '../viewZoom'

export function ViewerWriting() {
  const editing = useViewerUi((s) => s.editing)
  const clip = useStore((s) => (editing === null ? undefined : s.items.find((i) => i.id === editing)))
  if (!clip?.title || clip.title.shape || clip.title.graphic) return null
  return <Writing key={clip.id} clip={clip} at={clip.at} />
}

/** Dónde está la imagen dentro del visor, con su acercamiento. */
interface Rect {
  left: number
  top: number
  width: number
  height: number
}

function Writing({ clip, at }: { clip: Clip; at: number }) {
  const root = useRef<HTMLDivElement>(null)
  const area = useRef<HTMLTextAreaElement>(null)
  const session = useRef<{ finish: () => void; text: string } | null>(null)
  /** Se terminó para seguir cambiándolo en el panel derecho: aunque esté vacío, no se quita. */
  const keep = useRef(false)
  const alive = useRef(false)
  const [rect, setRect] = useState<Rect | null>(null)
  const [, redraw] = useReducer((n: number) => n + 1, 0)
  const view = useViewZoom()

  const measure = () => {
    const stage = root.current?.parentElement
    const canvas = stage?.querySelector('canvas')
    if (!stage || !canvas) return
    const outer = stage.getBoundingClientRect()
    const inner = canvas.getBoundingClientRect()
    const next = { left: inner.left - outer.left, top: inner.top - outer.top, width: inner.width, height: inner.height }
    setRect((old) => (old && old.left === next.left && old.top === next.top && old.width === next.width && old.height === next.height ? old : next))
  }
  useLayoutEffect(measure, [view])

  useEffect(() => {
    alive.current = true
    player.pause()
    // A un instante en el que el texto ya entró y todavía no sale: si no, no se vería lo escrito.
    const rest = restOf(clip, at, player.time)
    if (rest !== player.time) player.seek(rest)
    const stop = player.subscribe(() => {
      // Si se pone a reproducir (desde los botones), se deja de escribir.
      if (player.playing) useViewerUi.getState().edit(null)
      else redraw()
    })
    const resized = () => measure()
    window.addEventListener('resize', resized)
    return () => {
      alive.current = false
      stop()
      window.removeEventListener('resize', resized)
      // En desarrollo React monta dos veces seguidas: solo se cierra si de verdad se fue.
      queueMicrotask(() => {
        if (!alive.current) close()
      })
    }
    // Se monta una vez por texto (la clave es su identificador).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const ready = rect !== null
  useEffect(() => {
    if (!ready) return
    area.current?.focus({ preventScroll: true })
    area.current?.select()
  }, [ready])

  /** Se deja de escribir: queda un solo paso de deshacer y, sin nada escrito, la capa se quita. */
  const close = () => {
    const typed = session.current
    session.current = null
    if (useViewerUi.getState().editing === clip.id) useViewerUi.getState().edit(null)
    const { clips, items, selection } = useStore.getState()
    const now = items.find((i) => i.id === clip.id)
    if (!now?.title || now.title.text.trim() || keep.current) return typed?.finish()
    // Deshacer devuelve el texto como estaba antes de escribir, no la capa vacía.
    if (typed) commands.setTitle(new Set([clip.id]), { text: typed.text })
    const left = useStore.getState().items
    commit(clips, { items: left.filter((i) => i.id !== clip.id), selection: selection.filter((id) => id !== clip.id), time: player.time })
  }

  const frame = projectCanvas()
  const title = titleAt(clip.title!, player.time - at)
  let content = null
  if (rect) {
    const g = new OffscreenCanvas(1, 1).getContext('2d')!
    const block = textBlock(g, title, frame)
    const geometry = layerGeometry(clip.id, player.time)
    const layer = { width: geometry.width * rect.width, height: geometry.height * rect.height }
    // De los puntos del cuadro a los de la pantalla.
    const k = layer.width / frame.width
    const ky = layer.height / frame.height
    const share = title.align === 'left' || title.align === 'justify' ? 0 : title.align === 'right' ? 1 : 0.5
    // La caja es tan ancha como el bloque puede llegar a ser, para partir las líneas por el mismo sitio.
    const boxLeft = block.left + (block.width - block.limit) * share
    const empty = !clip.title!.text
    const wide = empty ? block.pixels * 6 : block.width
    // Sin letras, la marca sale de donde empezará el texto: su borde sujeto o su centro.
    const grow = title.pin === 'left' ? 0 : title.pin === 'right' ? 1 : 0.5
    const markLeft = empty ? title.x * frame.width - wide * grow : block.left
    const lines = Math.max(1, block.texts.length)
    const margin = block.pixels * 0.3
    const slant = title.skew ? Math.max(-60, Math.min(60, title.skew)) : 0
    const style: CSSProperties = {
      left: (empty ? title.x * frame.width - block.limit * grow : boxLeft) * k,
      top: block.top * ky,
      width: block.limit * k + 2,
      height: (lines + 1) * block.step * ky,
      font: `${title.italic ? 'italic ' : ''}${block.weight} ${block.pixels * k}px/${block.step * ky}px ${familyOf(title)}`,
      letterSpacing: (title.spacing ?? 0) * block.pixels * k,
      wordSpacing: (title.wordSpacing ?? 0) * block.pixels * k,
      // Las cifras de ancho fijo de la letra: se acercan a las del dibujo mientras se escribe.
      fontVariantNumeric: title.figures ? 'tabular-nums' : undefined,
      textAlign: empty ? 'center' : title.align,
      textTransform: title.uppercase ? 'uppercase' : title.textCase === 'lower' ? 'lowercase' : title.textCase === 'capitalize' ? 'capitalize' : 'none',
      caretColor: title.gradient?.[0] ?? title.color,
      ...(slant ? { transform: `skewX(${-slant}deg)`, transformOrigin: `0 ${(title.y * frame.height - block.top) * ky}px` } : {}),
    }
    /** ¿Se pulsó en las letras (con algo de margen)? La caja es más ancha que ellas. */
    const onText = (x: number, y: number) => {
      const from = markLeft * k - parseFloat(String(style.left)) - margin * k
      return x >= from && x <= from + (wide + margin * 2) * k && y <= (lines * block.step + margin) * ky
    }
    content = (
      <div
        className="writing-layer"
        style={{
          left: rect.left + (geometry.x - geometry.width / 2) * rect.width,
          top: rect.top + (geometry.y - geometry.height / 2) * rect.height,
          width: layer.width,
          height: layer.height,
          transform: geometry.rotate ? `rotate(${geometry.rotate}deg)` : undefined,
        }}
      >
        <div
          className="writing-frame"
          aria-hidden
          style={{ left: (markLeft - margin) * k, top: (block.top - margin / 2) * ky, width: (wide + margin * 2) * k, height: (lines * block.step + margin) * ky }}
        />
        <textarea
          ref={area}
          className="viewer-writing"
          aria-label="Escribe el texto"
          title="Esc o un clic fuera para terminar"
          placeholder="Escribe aquí"
          spellCheck={false}
          value={clip.title!.text}
          style={style}
          onChange={(e) => {
            session.current ??= { finish: beginChange(), text: clip.title!.text }
            commands.setTitle(new Set([clip.id]), { text: e.target.value })
          }}
          onScroll={(e) => {
            e.currentTarget.scrollTop = 0
          }}
          onPointerDown={(e) => {
            e.stopPropagation()
            if (onText(e.nativeEvent.offsetX, e.nativeEvent.offsetY)) return
            e.preventDefault()
            useViewerUi.getState().edit(null)
          }}
          onBlur={(e) => {
            keep.current = Boolean((e.relatedTarget as Element | null)?.closest('aside.inspector'))
            // Si ya se está escribiendo otro texto, este no lo interrumpe al desaparecer.
            if (useViewerUi.getState().editing === clip.id) useViewerUi.getState().edit(null)
          }}
          onKeyDown={(e) => {
            e.stopPropagation()
            if (e.key === 'Escape' || (e.key === 'Enter' && (e.ctrlKey || e.metaKey))) useViewerUi.getState().edit(null)
          }}
        />
      </div>
    )
  }

  return (
    <div ref={root} className="sel-layer">
      {content}
    </div>
  )
}
