import { Pencil, ChevronLeft, ChevronRight, ImagePlus, Maximize2, Minus, Pause, Play, Plus, Video } from '../icons'
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode, type WheelEvent } from 'react'
import { commands, poseNow } from '../commands'
import { hasChannels, is3D } from '../model/channels'
import { VIEWS, viewName } from '../model/viewcam'
import { setView, turnView, useViewCamera } from '../viewCamera'
import { ViewWireframe } from './ViewWireframe'
import { isBlank } from '../model/background'
import { CornerHandles } from './CornerHandles'
import { PuppetHandles } from './PuppetHandles'
import { SelectionBox } from './SelectionBox'
import { ViewerWriting } from './ViewerWriting'
import { useViewerUi } from '../viewerUi'
import { MaskHandles } from './MaskHandles'
import { PathHandles } from './PathHandles'
import { OwnAdjustHandles } from './OwnAdjustHandles'
import { PenHandles } from './Pen'
import { TrackBox } from './MotionTools'
import { RATIOS, type Ratio } from '../model/compose'
import { duration, type Clip } from '../model/timeline'
import { beginChange, dropLogoOn, player, projectCanvas, useStore, enterCompound, enterGroup } from '../store'
import { drawnAt, layerBox } from '../media/hittest'
import { withGroups } from '../groups'
import { areaBetween, boxAt, inArea, layersNow, moveSelected, selectedVisible, toggleSelected } from '../viewerSelect'
import { MultiSelection } from './MultiSelection'
import { MATERIAL_DRAG, MEDIA_DRAG } from './Timeline'
import { usePrefs } from '../preferences'
import { setBackdrop, useBackdrop, type Backdrop } from '../viewBackdrop'
import { canvasColors, useTheme } from '../theme'
import { fitView, MAX_VIEW, measureView, panView, useViewZoom, zoomView } from '../viewZoom'
import { frames } from './format'
import { phone } from '../demo'
import { Scope } from './Scope'
import { chosenSize, withSize } from '../model/graphics'

export function Viewer() {
  const canvas = useRef<HTMLCanvasElement>(null)
  // Sin nada montado (solo el fondo por defecto) el visor se ve igual y encima va una invitación.
  const empty = useStore((s) => isBlank(s.clips, s.items))
  const backdrop = useBackdrop((s) => s.mode)
  const ratio = useStore((s) => {
    const size = projectCanvas(s)
    return size.width / size.height
  })
  const scope = useStore((s) => s.scope)
  const hasMedia = useStore((s) => s.order.length > 0)

  useEffect(() => {
    player.attach(canvas.current)
    return () => player.attach(null)
  }, [])
  const framing = useFraming()
  const view = useViewZoom()

  return (
    <section className="viewer">
      <ProjectName />
      <FormatPicker />
      <Meter />
      <div
        className="stage"
        onDragOver={(e) => {
          if (e.dataTransfer.types.includes(MATERIAL_DRAG) || e.dataTransfer.types.includes(MEDIA_DRAG)) e.preventDefault()
        }}
        onDrop={(e) => {
          const preset = e.dataTransfer.getData(MATERIAL_DRAG)
          const box = canvas.current?.getBoundingClientRect()
          // Una imagen de la biblioteca soltada sobre una intro (o cualquier pieza con logo) se lo reemplaza.
          const picture = e.dataTransfer.getData(MEDIA_DRAG)
          if (picture && box) {
            const under = drawnAt((e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height, projectCanvas())
            const piece = under ?? useStore.getState().selection[0]
            if (piece !== undefined && piece !== null && dropLogoOn(piece, picture)) {
              e.preventDefault()
              e.stopPropagation()
            }
            return
          }
          if (!preset || !box) return
          e.preventDefault()
          e.stopPropagation()
          const target = drawnAt((e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height, projectCanvas())
          // Fuera de toda capa vale la elegida; sin ella, se crea una.
          const chosen = useStore.getState().selection.find((id) => useStore.getState().items.some((i) => i.id === id && i.title && !i.title.graphic))
          commands.dropMaterial(preset, target ?? chosen ?? null, player.time, 0)
        }}
      >
        <ViewBadge />
        <ViewWireframe />
        <canvas
          ref={canvas}
          {...framing}
          onDoubleClick={(e) => {
            // Sobre un texto, escribirlo allí mismo; en cualquier otro sitio, pantalla completa.
            const hit = hitAt(e)
            const target = hit !== null ? useStore.getState().items.find((i) => i.id === hit) : undefined
            // En un grupo, el doble clic entra en él; un texto además se puede escribir ya.
            const entered = target ? enterGroup(target.id) : false
            if (target && isPlainText(target.id)) useViewerUi.getState().edit(target.id)
            else if (target?.inner) void enterCompound(target.id)
            else if (!entered) commands.fullScreen()
          }}
          onContextMenu={(e) => {
            // El clic derecho sobre un elemento elegido da sus opciones.
            const hit = hitAt(e)
            if (hit === null) return
            e.preventDefault()
            if (!useStore.getState().selection.includes(hit)) useStore.setState({ selection: [hit] })
            useViewerUi.getState().openMenu({ x: e.clientX, y: e.clientY, time: player.time, clipId: hit, viewer: true })
          }}
          data-zoomed={view.scale > 1 || undefined}
          data-backdrop={backdrop}
          style={
            {
              '--ratio': ratio,
              '--zoom': view.scale,
              ...(view.scale > 1 ? { transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})` } : {}),
            } as CSSProperties
          }
        />
        <MultiSelection />
        <SelectionBox />
        <ViewerWriting />
        <CornerHandles />
        <PuppetHandles />
        <MaskHandles />
        <PathHandles />
        <OwnAdjustHandles />
        <PenHandles />
        <TrackBox />
        {empty && (
          <button className="empty" style={{ '--ratio': ratio } as CSSProperties} onClick={commands.importVideos}>
            <ImagePlus size={26} aria-hidden />
            <strong>{hasMedia ? 'Añade un video al timeline' : phone ? 'Toca para añadir tus videos y fotos' : 'Arrastra tus videos, fotos y música aquí'}</strong>
            {phone || hasMedia ? (
              <span>{phone ? 'O elige una plantilla en la barra de abajo' : 'Doble clic en un video de la izquierda, o arrástralo abajo'}</span>
            ) : (
              <span className="empty-pick">
                Elegir archivos <kbd>Ctrl+O</kbd>
              </span>
            )}
          </button>
        )}
      </div>
      {scope && !empty && <Scope />}
      <Transport />
    </section>
  )
}

/** El texto, la forma o la pieza que hay bajo el puntero (su identificador), si hay alguno. */
function hitAt(e: { clientX: number; clientY: number; currentTarget: HTMLCanvasElement }): number | null {
  const box = e.currentTarget.getBoundingClientRect()
  const x = (e.clientX - box.left) / box.width
  const y = (e.clientY - box.top) / box.height
  return drawnAt(x, y, projectCanvas()) ?? insideChosenText(x, y, box)
}

/** Entre dos líneas o entre letras no hay nada pintado: con un texto elegido, pulsar dentro de su caja sigue siendo él. */
function insideChosenText(x: number, y: number, canvas: DOMRect): number | null {
  const { selection } = useStore.getState()
  if (selection.length !== 1 || !isPlainText(selection[0])) return null
  const found = layerBox(selection[0], projectCanvas())
  if (!found) return null
  const angle = (-found.rotate * Math.PI) / 180
  const dx = (x - found.x) * canvas.width
  const dy = (y - found.y) * canvas.height
  const across = dx * Math.cos(angle) - dy * Math.sin(angle)
  const down = dx * Math.sin(angle) + dy * Math.cos(angle)
  return Math.abs(across) <= (found.width * canvas.width) / 2 && Math.abs(down) <= (found.height * canvas.height) / 2 ? selection[0] : null
}

/** ¿Es un texto de los que se escriben? Las formas y las piezas no. */
function isPlainText(id: number): boolean {
  const title = useStore.getState().items.find((i) => i.id === id)?.title
  return Boolean(title && !title.shape && !title.graphic)
}

/** Lo que se está arrastrando sobre el visor. */
interface Drag {
  x: number
  y: number
  lastX: number
  lastY: number
  clips: Clip[]
  pan: boolean
  moved: boolean
  hit: number | null
  again: boolean
  only: number | null
  more: boolean
  wrote: boolean
  marquee: { from: { x: number; y: number }; base: number[]; layers: ReturnType<typeof layersNow> | null } | null
  finish?: () => void
}

/** El punto del puntero, en fracciones del cuadro. */
function pointIn(e: { clientX: number; clientY: number; currentTarget: HTMLCanvasElement }) {
  const box = e.currentTarget.getBoundingClientRect()
  return { x: (e.clientX - box.left) / box.width, y: (e.clientY - box.top) / box.height }
}

/**
 * La rueda acerca el visor para mirar de cerca, y entonces arrastrar mueve la vista.
 * Con un clip elegido, arrastrar lo mueve en el cuadro y Alt + rueda lo agranda: eso
 * sí cambia el video. Un clic sin arrastrar sigue siendo reproducir o pausar.
 * Con Mayús o Ctrl se suman capas; un recuadro arrastrado elige las que toque.
 */
function useFraming() {
  const drag = useRef<Drag | null>(null)
  const wheel = useRef<{ finish: () => void; timer: number } | null>(null)

  return {
    onPointerDown(e: PointerEvent<HTMLCanvasElement>) {
      // El botón central mueve la vista aunque haya un clip elegido.
      if (e.button !== 0 && e.button !== 1) return
      e.preventDefault()
      e.currentTarget.setPointerCapture(e.pointerId)
      const more = e.button === 0 && (e.shiftKey || e.ctrlKey || e.metaKey)
      const pan = e.button === 1 || (useViewZoom.getState().scale > 1 && !e.altKey && !more)
      // Pulsar fuera de lo que se está escribiendo termina de escribir.
      const writing = useViewerUi.getState().editing
      if (writing !== null) useViewerUi.getState().edit(null)
      const at = pointIn(e)
      // Pulsar sobre un texto, forma o pieza lo elige (y ya se puede arrastrar).
      const hit = pan || e.button !== 0 ? null : (hitAt(e) ?? (more ? boxAt(at.x, at.y) : null))
      const chosen = useStore.getState().selection
      // Otro clic sobre el texto que ya estaba elegido es para escribirlo.
      const again = writing === null && hit !== null && chosen.length === 1 && chosen[0] === hit && !more && !e.altKey
      // Un clic sin arrastrar sobre una de varias elegidas se queda solo con ella.
      const only = !more && hit !== null && chosen.length > 1 && chosen.includes(hit) ? hit : null
      let removed = false
      if (more && hit !== null) removed = !toggleSelected(hit)
      else if (hit !== null && !chosen.includes(hit)) useStore.setState({ selection: withGroups([hit]) })
      // Arrastrar en vacío dibuja un recuadro: siempre con Mayús o Ctrl, y sin ellas cuando no hay nada que mover.
      const framing = !pan && e.button === 0 && hit === null && (more || !selectedVisible().length)
      drag.current = {
        x: e.clientX,
        y: e.clientY,
        lastX: e.clientX,
        lastY: e.clientY,
        clips: pan || framing || removed ? [] : selectedVisible(),
        pan,
        moved: false,
        hit,
        again,
        only,
        more,
        wrote: writing !== null,
        marquee: framing ? { from: at, base: more ? useStore.getState().selection : [], layers: null } : null,
      }
    },
    onPointerMove(e: PointerEvent<HTMLCanvasElement>) {
      const current = drag.current
      if (!current || (!current.clips.length && !current.pan && !current.marquee)) return
      const dx = e.clientX - current.x
      const dy = e.clientY - current.y
      if (!current.moved && Math.hypot(dx, dy) < 5) return
      current.moved = true
      if (current.marquee) {
        // Las cajas se miden una sola vez: mientras se arrastra no cambian.
        current.marquee.layers ??= layersNow()
        const area = areaBetween(current.marquee.from, pointIn(e))
        // Se elige al soltar: elegir a mitad de arrastre abre el panel derecho y el visor se movería bajo el puntero.
        useViewerUi.setState({ marquee: { area, ids: [...new Set([...current.marquee.base, ...inArea(current.marquee.layers, area)])] } })
        return
      }
      if (current.pan) {
        panView(dx, dy)
        current.x = e.clientX
        current.y = e.clientY
        return
      }
      current.finish ??= beginChange()
      const box = e.currentTarget.getBoundingClientRect()
      const step = { x: (e.clientX - current.lastX) / box.width, y: (e.clientY - current.lastY) / box.height }
      current.lastX = e.clientX
      current.lastY = e.clientY
      if (current.clips.length > 1) return moveSelected(current.clips, { x: dx / box.width, y: dy / box.height }, step)
      const [clip] = current.clips
      if (clip.keys?.length || hasChannels(clip)) {
        // El movimiento se mide desde el último punto: la posición cambia con la clave.
        const pose = poseNow(clip)
        commands.setKeyValue(clip.id, { x: pose.x + dx / box.width, y: pose.y + dy / box.height })
        current.x = e.clientX
        current.y = e.clientY
        current.clips = selectedVisible()
        return
      }
      if (clip.title) {
        const inside = (v: number) => Math.round(Math.max(0, Math.min(1, v)) * 1000) / 1000
        commands.setTitle(new Set([clip.id]), { x: inside(clip.title.x + dx / box.width), y: inside(clip.title.y + dy / box.height) })
        return
      }
      commands.setLook(new Set([clip.id]), {
        x: (clip.look?.x ?? 0) + dx / box.width,
        y: (clip.look?.y ?? 0) + dy / box.height,
      })
    },
    onPointerUp(e: PointerEvent<HTMLCanvasElement>) {
      const current = drag.current
      drag.current = null
      if (!current) return
      const picked = current.marquee ? useViewerUi.getState().marquee : null
      if (current.marquee) useViewerUi.setState({ marquee: null })
      if (picked) useStore.setState({ selection: picked.ids })
      else if (current.moved) current.finish?.()
      else if (current.only !== null) useStore.setState({ selection: withGroups([current.only]) })
      else if (e.button === 0 && current.again && current.hit !== null) {
        if (isPlainText(current.hit)) useViewerUi.getState().edit(current.hit)
      } else if (e.button === 0 && current.hit === null && !current.more) {
        // Un clic en un sitio vacío suelta lo elegido; si no había un texto elegido, reproduce o pausa como siempre.
        const { items, selection } = useStore.getState()
        const chosen = items.some((i) => selection.includes(i.id) && i.title)
        if (chosen) useStore.setState({ selection: [] })
        // El clic con el que se termina de escribir no pone el video en marcha.
        else if (!current.wrote) commands.togglePlay()
      }
    },
    onPointerCancel() {
      drag.current?.finish?.()
      drag.current = null
      useViewerUi.setState({ marquee: null })
    },
    onWheel(e: WheelEvent<HTMLCanvasElement>) {
      if (!e.altKey) {
        const canvas = e.currentTarget
        const box = canvas.getBoundingClientRect()
        const { x, y } = useViewZoom.getState()
        measureView(canvas.offsetWidth, canvas.offsetHeight)
        zoomView(Math.exp(-e.deltaY / 400), {
          x: e.clientX - (box.left + box.width / 2) + x,
          y: e.clientY - (box.top + box.height / 2) + y,
        })
        return
      }
      const [clip] = selectedVisible()
      if (!clip) return
      // Varios pasos seguidos de rueda cuentan como un solo cambio.
      if (wheel.current) clearTimeout(wheel.current.timer)
      const finish = wheel.current?.finish ?? beginChange()
      const grow = Math.exp(-e.deltaY / 1000)
      const round = (v: number, least: number, most: number) => Math.round(Math.min(most, Math.max(least, v)) * 1000) / 1000
      const { title } = clip
      if (clip.keys?.length || clip.channels?.zoom) commands.setKeyValue(clip.id, { zoom: round(poseNow(clip).zoom * grow, 0.05, 5) })
      else if (title?.graphic) commands.setTitle(new Set([clip.id]), { graphic: withSize(title.graphic, round(chosenSize(title.graphic) * grow, 0.2, 4)) })
      else if (title?.shape)
        commands.setTitle(new Set([clip.id]), {
          shape: { ...title.shape, width: round(title.shape.width * grow, 0.02, 2), height: round(title.shape.height * grow, 0.005, 1.2) },
        })
      else if (title) commands.setTitle(new Set([clip.id]), { size: round(title.size * grow, 0.02, 0.4) })
      else commands.setLook(new Set([clip.id]), { zoom: round((clip.look?.zoom ?? 1) * grow, 0.1, 4) })
      wheel.current = {
        finish,
        timer: window.setTimeout(() => {
          wheel.current?.finish()
          wheel.current = null
        }, 400),
      }
    },
  }
}

/** Nivel de lo que suena: verde, amarillo cerca del tope y rojo al saturar. */
function Meter() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!
    const g = canvas.getContext('2d')!
    const samples = new Float32Array(1024)
    let level = 0
    let hold = 0
    let frame = 0
    const draw = () => {
      frame = requestAnimationFrame(draw)
      const meter = player.playing ? player.meter : null
      let peak = 0
      if (meter) {
        meter.getFloatTimeDomainData(samples)
        for (const v of samples) peak = Math.max(peak, Math.abs(v))
      }
      // De -48 dB (abajo) a 0 dB (arriba).
      const next = peak > 0 ? Math.max(0, 1 + (20 * Math.log10(peak)) / 48) : 0
      const shown = Math.max(next, level - 0.02)
      if (shown === level && !meter) return
      level = shown
      hold = Math.max(next, hold - 0.004)
      const { width, height } = canvas
      g.clearRect(0, 0, width, height)
      g.fillStyle = level > 0.99 ? '#ff453a' : level > 0.875 ? '#ffd60a' : '#30d158'
      g.fillRect(0, height * (1 - level), width, height * level)
      if (hold > 0.01) {
        g.fillStyle = canvasColors(useTheme.getState().dark).peak
        g.fillRect(0, height * (1 - hold), width, 2)
      }
    }
    draw()
    return () => cancelAnimationFrame(frame)
  }, [])
  return <canvas ref={ref} className="meter" width={6} height={160} role="img" aria-label="Medidor de nivel de audio" />
}

/** El nombre del proyecto abierto, con el aviso de cambios sin guardar. */
function ProjectName() {
  const project = useStore((s) => s.project)
  const projectId = useStore((s) => s.projectId)
  const asking = usePrefs((s) => s.saveMode === 'ask')
  const unsaved = useStore((s) => s.unsaved) && asking

  return (
    <div className="viewer-title">
      <h1 title={project ?? undefined}>{project}</h1>
      {unsaved && <span className="unsaved" title="Cambios sin guardar" aria-label="Cambios sin guardar" role="img" />}
      {projectId && (
        <button className="icon rename" onClick={() => commands.renameProject(projectId)} title="Cambiar nombre" aria-label="Cambiar el nombre del video">
          <Pencil size={13} />
        </button>
      )}
    </div>
  )
}

/** Forma del cuadro del proyecto. */
function FormatPicker() {
  const format = useStore((s) => s.format)
  return (
    <select
      className="ratio"
      value={format}
      onChange={(e) => commands.setFormat(e.target.value as Ratio)}
      aria-label="Formato del video"
      title="Formato del video"
    >
      {RATIOS.map((r) => (
        <option key={r.id} value={r.id}>
          {r.label}
        </option>
      ))}
    </select>
  )
}

/** Zoom del visor: la rueda sobre la imagen hace lo mismo. */
function ViewControls({ disabled }: { disabled: boolean }) {
  const scale = useViewZoom((s) => s.scale)
  const zoom = (factor: number) => {
    const canvas = document.querySelector<HTMLCanvasElement>('.stage canvas')!
    measureView(canvas.offsetWidth, canvas.offsetHeight)
    zoomView(factor)
  }
  return (
    <div className="view-zoom" role="group" aria-label="Zoom del visor">
      <button className="icon" onClick={() => zoom(1 / 1.25)} disabled={disabled || scale <= 1} title="Alejar el visor" aria-label="Alejar el visor">
        <Minus size={14} />
      </button>
      <button onClick={fitView} disabled={disabled || scale <= 1} title="Ver la imagen entera" aria-label="Ver la imagen entera">
        {Math.round(scale * 100)} %
      </button>
      <button className="icon" onClick={() => zoom(1.25)} disabled={disabled || scale >= MAX_VIEW} title="Acercar el visor (o rueda sobre la imagen)" aria-label="Acercar el visor">
        <Plus size={14} />
      </button>
    </div>
  )
}

const SQUARE: CSSProperties = { display: 'block' }

/** Un cuadrado negro: el fondo del proyecto. */
const BlackIcon = () => (
  <svg width="15" height="15" viewBox="0 0 16 16" style={SQUARE} aria-hidden="true">
    <rect x="1.5" y="1.5" width="13" height="13" rx="2.5" fill="#000" stroke="currentColor" strokeWidth="1.4" />
  </svg>
)

/** Cuadros grises y blancos: la cuadrícula de transparencia. */
const GridIcon = () => (
  <svg width="15" height="15" viewBox="0 0 16 16" style={SQUARE} aria-hidden="true">
    <rect x="1.5" y="1.5" width="13" height="13" rx="2.5" fill="#fff" />
    <path d="M1.5 4a2.5 2.5 0 0 1 2.5-2.5h4v6.5H1.5zM8 8h6.5v4a2.5 2.5 0 0 1-2.5 2.5H8z" fill="#9aa0ab" />
    <rect x="1.5" y="1.5" width="13" height="13" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
  </svg>
)

const BACKDROPS: { id: Backdrop; label: string; title: string; icon: ReactNode }[] = [
  { id: 'black', label: 'Fondo negro', title: 'Fondo negro: el del video, así se exporta. Solo cambia cómo lo ves', icon: <BlackIcon /> },
  {
    id: 'grid',
    label: 'Transparencia (cuadrícula)',
    title: 'Transparencia (cuadrícula): lo que no tiene fondo deja ver los cuadros, como en cualquier imagen sin fondo. Solo cambia cómo lo ves',
    icon: <GridIcon />,
  },
]

/**
 * Qué se ve detrás de lo montado: el fondo negro o la cuadrícula de transparencia. Es solo del visor: no
 * cambia el proyecto ni lo que se exporta. Si se añade otro control del visor, va al lado de este.
 */
export function ViewBackground() {
  const mode = useBackdrop((s) => s.mode)
  return (
    <div className="view-backdrop" role="group" aria-label="Fondo del visor">
      {BACKDROPS.map(({ id, label, title, icon }) => (
        <button key={id} className="icon" aria-pressed={mode === id} aria-label={label} title={title} onClick={() => setBackdrop(id)}>
          {icon}
        </button>
      ))}
    </div>
  )
}

/** ¿Hay algo que mirar desde otras vistas? Una cámara (encendida o no) o alguna capa en 3D. */
const useHasSolids = () => useStore((s) => s.items.some((i) => i.cam || is3D(i)))

/**
 * Desde dónde se mira: la cámara activa o la escena desde delante, detrás, los lados, arriba, abajo o girando
 * a mano. Como las vistas de After Effects: solo cambia cómo lo ves, no el proyecto ni lo que se exporta.
 */
export function ViewPerspective() {
  const view = useViewCamera((s) => s.view)
  const has = useHasSolids()
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)

  // Se cierra al pulsar fuera o con Escape.
  useEffect(() => {
    if (!open) return
    const away = (e: Event) => !box.current?.contains(e.target as Node) && setOpen(false)
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', away)
    document.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('pointerdown', away)
      document.removeEventListener('keydown', key)
    }
  }, [open])

  // Sin cámaras ni 3D no hay desde dónde mirar: se vuelve a lo de siempre.
  useEffect(() => {
    if (!has && useViewCamera.getState().view !== 'active') setView('active')
  }, [has])

  // En la vista personalizada, arrastrar sobre la imagen gira alrededor de la escena.
  useEffect(() => {
    if (view !== 'custom') return
    const canvas = document.querySelector<HTMLCanvasElement>('.stage canvas')
    if (!canvas) return
    const down = (e: globalThis.PointerEvent) => {
      if (e.button !== 0) return
      e.preventDefault()
      e.stopPropagation()
      let last: [number, number] = [e.clientX, e.clientY]
      const move = (m: globalThis.PointerEvent) => {
        turnView((m.clientX - last[0]) * 0.4, (m.clientY - last[1]) * 0.4)
        last = [m.clientX, m.clientY]
      }
      const up = () => {
        window.removeEventListener('pointermove', move)
        window.removeEventListener('pointerup', up)
      }
      window.addEventListener('pointermove', move)
      window.addEventListener('pointerup', up)
    }
    canvas.addEventListener('pointerdown', down, true)
    return () => canvas.removeEventListener('pointerdown', down, true)
  }, [view])

  if (!has) return null
  return (
    <div className="view-camera" ref={box}>
      <button className="view-camera-button" aria-haspopup="menu" aria-expanded={open} aria-label={`Vista de cámara: ${viewName(view)}`} title="Desde dónde se mira (solo cambia cómo lo ves)" onClick={() => setOpen(!open)}>
        <Video size={14} aria-hidden /> {viewName(view)}
      </button>
      {open && (
        <div className="view-camera-menu" role="menu" aria-label="Vistas de cámara">
          {VIEWS.map((v) => (
            <button key={v.id} role="menuitemradio" aria-checked={view === v.id} title={v.about} onClick={() => (setView(v.id), setOpen(false))}>
              {v.name}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

/** Un aviso sobre la imagen cuando no se mira por la cámara activa: lo que se exporta sigue con la de siempre. */
function ViewBadge() {
  const view = useViewCamera((s) => s.view)
  if (view === 'active') return null
  return (
    <div className="view-badge" role="status">
      <span>Vista: {viewName(view)} · solo para mirar, no cambia el video</span>
      <button onClick={() => setView('active')}>Cámara activa</button>
    </div>
  )
}

/** El tiempo se escribe directo en el DOM: no hace falta redibujar React en cada cuadro. */
function Transport() {
  const time = useRef<HTMLSpanElement>(null)
  const total = useStore((s) => duration(s.clips))
  const fps = useStore((s) => s.fps || s.media[s.clips.find((c) => c.mediaId)?.mediaId ?? '']?.info.fps || 30)
  const [state, setState] = useState({ playing: false, rate: 0 })

  useEffect(() => {
    const update = () => {
      if (time.current) time.current.textContent = frames(player.time, fps)
      setState((old) =>
        old.playing === player.playing && old.rate === player.rate
          ? old
          : { playing: player.playing, rate: player.rate },
      )
    }
    update()
    return player.subscribe(update)
  }, [fps])

  const disabled = total === 0

  return (
    <div className="transport">
      <div className="time">
        <span ref={time}>00:00:00:00</span> <em>/ {frames(total, fps)}</em>
      </div>
      <div className="playback">
        <button className="icon" onClick={commands.previousCut} disabled={disabled} title="Corte anterior (↑)" aria-label="Corte anterior">
          <ChevronLeft size={18} />
        </button>
        <button className="play" onClick={commands.togglePlay} disabled={disabled} title="Reproducir o pausar (Espacio)" aria-label="Reproducir o pausar">
          {state.playing ? <Pause size={17} fill="currentColor" /> : <Play size={17} fill="currentColor" />}
        </button>
        <button className="icon" onClick={commands.nextCut} disabled={disabled} title="Corte siguiente (↓)" aria-label="Corte siguiente">
          <ChevronRight size={18} />
        </button>
      </div>
      <div className="rate">
        <span aria-live="polite">{state.playing && state.rate !== 1 ? `${state.rate}×` : ''}</span>
        <ViewPerspective />
        <ViewBackground />
        <ViewControls disabled={disabled} />
        <button className="icon" onClick={commands.fullScreen} disabled={disabled} title="Pantalla completa (F)" aria-label="Pantalla completa">
          <Maximize2 size={15} />
        </button>
      </div>
    </div>
  )
}
