/**
 * El selector del visor: el texto, la forma o la pieza elegidos se rodean con una caja con tiradores. Las esquinas
 * cambian el tamaño, los lados de arriba y abajo inclinan (sesgar), los de la izquierda y la derecha estiran, el
 * círculo de arriba gira, un doble clic escribe el texto allí mismo y una barrita da las opciones más usadas.
 * Arrastrar el cuerpo lo mueve (eso lo hace el propio visor).
 */
import { Copy, Ellipsis, Grid2x2, Pencil, RotateCcw, Trash2 } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { commands, poseNow } from '../commands'
import { layerBox, type LayerBox } from '../media/hittest'
import { PROPS } from '../model/props'
import type { Clip } from '../model/timeline'
import { beginChange, player, projectCanvas, useStore } from '../store'
import { useViewerUi } from '../viewerUi'
import { TimelineMenu } from './TimelineMenu'

const round = (v: number, least: number, most: number) => Math.round(Math.min(most, Math.max(least, v)) * 1000) / 1000
const degrees = (radians: number) => (radians * 180) / Math.PI

/** El clip de texto, forma o pieza que está elegido (uno solo) y se ve en el cursor. */
function useChosen(): Clip | undefined {
  return useStore((s) => {
    if (s.selection.length !== 1) return undefined
    const item = s.items.find((i) => i.id === s.selection[0])
    return item?.title && !item.hidden && !item.cam ? item : undefined
  })
}

type Handle = 'nw' | 'ne' | 'se' | 'sw' | 'n' | 's' | 'e' | 'w' | 'turn'

const SPOTS: Record<Handle, [number, number]> = {
  nw: [0, 0],
  ne: [1, 0],
  se: [1, 1],
  sw: [0, 1],
  n: [0.5, 0],
  s: [0.5, 1],
  e: [1, 0.5],
  w: [0, 0.5],
  turn: [0.5, 0],
}

const NAMES: Record<Handle, string> = {
  nw: 'Cambiar el tamaño (esquina de arriba a la izquierda)',
  ne: 'Cambiar el tamaño (esquina de arriba a la derecha)',
  se: 'Cambiar el tamaño (esquina de abajo a la derecha)',
  sw: 'Cambiar el tamaño (esquina de abajo a la izquierda)',
  n: 'Inclinar: arrastra a los lados',
  s: 'Inclinar: arrastra a los lados',
  e: 'Estirar a lo ancho',
  w: 'Estirar a lo ancho',
  turn: 'Girar (con Mayús, de 15 en 15 grados)',
}

export function SelectionBox() {
  const clip = useChosen()
  const editing = useViewerUi((s) => s.editing)
  const menu = useViewerUi((s) => s.menu)
  const root = useRef<HTMLDivElement>(null)
  const [box, setBox] = useState<LayerBox | null>(null)
  const [rect, setRect] = useState<{ left: number; top: number; width: number; height: number } | null>(null)
  const drag = useRef<{ finish: () => void } | null>(null)
  const id = clip?.id
  // Cambia con el texto y con su aspecto: se vuelve a medir.
  const key = useMemo(() => JSON.stringify([clip?.title, clip?.look, clip?.keys, clip?.channels]), [clip])

  useEffect(() => {
    if (id === undefined) return void setBox(null)
    const measure = () => {
      const stage = root.current?.parentElement
      const canvas = stage?.querySelector('canvas')
      if (!stage || !canvas || player.playing) return void setBox(null)
      const outer = stage.getBoundingClientRect()
      const inner = canvas.getBoundingClientRect()
      setRect({ left: inner.left - outer.left, top: inner.top - outer.top, width: inner.width, height: inner.height })
      setBox(layerBox(id, projectCanvas()))
    }
    measure()
    const stop = player.subscribe(measure)
    window.addEventListener('resize', measure)
    return () => {
      stop()
      window.removeEventListener('resize', measure)
    }
  }, [id, key])

  // Sin una sola capa elegida (o con varias) no hay caja, pero el menú de clic derecho sigue valiendo.
  if (!clip || !box || !rect)
    return (
      <div ref={root} className="sel-layer">
        {menu && <TimelineMenu key={`${menu.x}-${menu.y}`} at={menu} close={() => useViewerUi.getState().openMenu(null)} />}
      </div>
    )

  const px = { left: rect.left + box.x * rect.width, top: rect.top + box.y * rect.height, width: box.width * rect.width, height: box.height * rect.height }
  const ids = new Set([clip.id])
  const centre = () => {
    const inner = root.current!.parentElement!.querySelector('canvas')!.getBoundingClientRect()
    return { x: inner.left + box.x * inner.width, y: inner.top + box.y * inner.height }
  }
  /** Un punto de la pantalla, en el sistema de la caja (sin girar y con su centro en 0). */
  const local = (e: PointerEvent, from: { x: number; y: number }) => {
    const a = (-box.rotate * Math.PI) / 180
    const dx = e.clientX - from.x
    const dy = e.clientY - from.y
    return { x: dx * Math.cos(a) - dy * Math.sin(a), y: dx * Math.sin(a) + dy * Math.cos(a) }
  }

  const events = (handle: Handle) => {
    let start: { centre: { x: number; y: number }; distance: number; clip: Clip; pose: ReturnType<typeof poseNow>; angle: number; skew: number; from: { x: number; y: number } } | null = null
    return {
      onPointerDown(e: PointerEvent<HTMLElement>) {
        e.preventDefault()
        e.stopPropagation()
        e.currentTarget.setPointerCapture(e.pointerId)
        const c = centre()
        const now = useStore.getState().items.find((i) => i.id === clip.id) ?? clip
        start = {
          centre: c,
          distance: Math.max(8, Math.hypot(e.clientX - c.x, e.clientY - c.y)),
          clip: now,
          pose: poseNow(now),
          angle: degrees(Math.atan2(e.clientY - c.y, e.clientX - c.x)),
          skew: now.title?.skew ?? 0,
          from: local(e, c),
        }
        drag.current = { finish: beginChange() }
      },
      onPointerMove(e: PointerEvent<HTMLElement>) {
        if (!start || !drag.current) return
        const { clip: snap, pose, centre: c } = start
        const title = snap.title!
        if (handle === 'turn') {
          const now = degrees(Math.atan2(e.clientY - c.y, e.clientX - c.x))
          let rotate = pose.rotate + (now - start.angle)
          if (e.shiftKey) rotate = Math.round(rotate / 15) * 15
          commands.setLook(ids, { rotate: Math.round((((((rotate + 180) % 360) + 360) % 360) - 180) * 10) / 10 })
        } else if (handle === 'e' || handle === 'w') {
          // Estirar: el borde sigue al puntero, así que la escala cambia en lo que cambia su distancia al centro.
          const side = handle === 'e' ? 1 : -1
          const before = Math.max(8, start.from.x * side)
          const prop = PROPS.find((p) => p.id === 'scaleX')
          if (prop) commands.setProp(snap.id, prop, round((snap.look?.scaleX ?? 1) * ((local(e, c).x * side) / before), 0.05, 6))
        } else if (handle === 'n' || handle === 's') {
          // Arriba y abajo inclinan: mover el borde de un lado desplaza ese borde, no el otro.
          const sideways = (local(e, c).x - start.from.x) * (handle === 'n' ? 1 : -1)
          // La caja de un texto es baja: se mide contra una altura mayor para que el sesgo no se dispare.
          const high = Math.max(48, (box.height * rect.height) / 2)
          commands.setTitle(ids, { skew: round(start.skew + degrees(Math.atan2(sideways, high)), -60, 60) || undefined })
        } else {
          const factor = Math.hypot(e.clientX - c.x, e.clientY - c.y) / start.distance
          if (snap.keys?.length || snap.channels?.zoom) commands.setKeyValue(snap.id, { zoom: round(pose.zoom * factor, 0.05, 5) })
          else if (title.graphic) commands.setTitle(ids, { graphic: { ...title.graphic, size: round((title.graphic.size ?? 1) * factor, 0.2, 4) } })
          else if (title.shape)
            commands.setTitle(ids, { shape: { ...title.shape, width: round(title.shape.width * factor, 0.02, 2), height: round(title.shape.height * factor, 0.005, 1.2) } })
          else commands.setTitle(ids, { size: round(title.size * factor, 0.02, 0.4) })
        }
      },
      onPointerUp() {
        drag.current?.finish()
        drag.current = null
        start = null
      },
    }
  }

  const text = !clip.title!.shape && !clip.title!.graphic
  const handles = (Object.keys(SPOTS) as Handle[]).filter((h) => (text || !['n', 's'].includes(h)) && h !== 'turn')
  // La barrita va debajo, salvo que no quepa: arriba está el tirador de girar.
  const below = px.top + px.height / 2 + 52 < rect.height
  const open = (e: PointerEvent | React.MouseEvent) => {
    const at = (e.currentTarget as HTMLElement).getBoundingClientRect()
    useViewerUi.getState().openMenu({ x: at.left, y: at.bottom + 4, time: player.time, clipId: clip.id, viewer: true })
  }

  return (
    <div ref={root} className="sel-layer">
      <div className="sel-box" style={{ left: px.left, top: px.top, width: px.width, height: px.height, transform: `translate(-50%, -50%) rotate(${box.rotate}deg)` }}>
        {handles.map((h) => (
          <i key={h} className={`sel-h sel-${h}`} style={{ left: `${SPOTS[h][0] * 100}%`, top: `${SPOTS[h][1] * 100}%` }} title={NAMES[h]} {...events(h)} />
        ))}
        <i className="sel-stem" aria-hidden />
        <i className="sel-h sel-turn" style={{ left: '50%', top: 0 }} title={NAMES.turn} {...events('turn')}>
          <RotateCcw size={10} aria-hidden />
        </i>
      </div>
      {!editing && (
        <div className="sel-bar glass" style={{ left: px.left, top: below ? px.top + px.height / 2 + 14 : Math.max(4, px.top - px.height / 2 - 58) }} role="toolbar" aria-label="Opciones del elemento elegido">
          {text && (
            <button title="Escribir el texto aquí (doble clic)" aria-label="Editar el texto" onClick={() => useViewerUi.getState().edit(clip.id)}>
              <Pencil size={14} aria-hidden />
            </button>
          )}
          <button title="Duplicar" aria-label="Duplicar" onClick={() => commands.duplicate()}>
            <Copy size={14} aria-hidden />
          </button>
          <button
            title="Distorsionar: mueve cada esquina por separado"
            aria-label="Distorsionar"
            aria-pressed={useStore.getState().cornerEdit === clip.id}
            onClick={() => useStore.setState({ cornerEdit: useStore.getState().cornerEdit === clip.id ? null : clip.id })}
          >
            <Grid2x2 size={14} aria-hidden />
          </button>
          <button title="Eliminar" aria-label="Eliminar" onClick={() => commands.deleteSelection()}>
            <Trash2 size={14} aria-hidden />
          </button>
          <button title="Más opciones" aria-label="Más opciones" onClick={open}>
            <Ellipsis size={14} aria-hidden />
          </button>
        </div>
      )}
      {editing === clip.id && <Writing clip={clip} left={px.left} top={px.top} width={px.width} height={px.height} />}
      {menu && <TimelineMenu key={`${menu.x}-${menu.y}`} at={menu} close={() => useViewerUi.getState().openMenu(null)} />}
    </div>
  )
}

/** El texto escrito sobre el visor: cada letra se ve cambiar en el video. */
function Writing({ clip, left, top, width, height }: { clip: Clip; left: number; top: number; width: number; height: number }) {
  const area = useRef<HTMLTextAreaElement>(null)
  const finish = useRef<(() => void) | null>(null)
  useEffect(() => {
    area.current?.focus()
    area.current?.select()
    return () => finish.current?.()
  }, [])
  const done = () => {
    finish.current?.()
    finish.current = null
    useViewerUi.getState().edit(null)
  }
  return (
    <textarea
      ref={area}
      className="sel-write"
      aria-label="Escribe el texto"
      value={clip.title!.text}
      style={{ left: left - width / 2, top: top + height / 2 + 8, minWidth: Math.max(width, 220) }}
      onChange={(e) => {
        finish.current ??= beginChange()
        commands.setTitle(new Set([clip.id]), { text: e.target.value })
      }}
      onBlur={done}
      onKeyDown={(e) => {
        e.stopPropagation()
        if (e.key === 'Escape' || (e.key === 'Enter' && (e.ctrlKey || e.metaKey))) done()
      }}
    />
  )
}
