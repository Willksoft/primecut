import { useEffect, useRef } from 'react'
import { fullPose, is3D } from '../model/channels'
import { cameraAt } from '../model/cameras'
import { projectPoint, orient, NO_CAMERA, viewDistance, type Camera } from '../model/solid3d'
import { viewCamera } from '../model/viewcam'
import { player, projectCanvas, useStore } from '../store'
import { length, sourceAt } from '../model/timeline'
import { LETRA_INTERFAZ } from '../theme'
import { useViewCamera } from '../viewCamera'
import { tr } from '../i18n/lang'

type P = [number, number, number]

/** Un tamaño aproximado de la capa, en fracciones del alto del cuadro (ancho, alto): es un esquema, no su medida exacta. */
function sizeOf(clip: { title?: { text?: string; size?: number; shape?: { width: number; height: number }; graphic?: unknown }; mediaId: string }): [number, number] {
  const t = clip.title
  if (t?.shape) return [t.shape.width, t.shape.height]
  if (t && !t.graphic) {
    const lines = (t.text ?? '').split('\n')
    const size = t.size ?? 0.1
    return [Math.min(1.6, size * 0.55 * Math.max(...lines.map((l) => l.length), 1)), size * 1.3 * lines.length]
  }
  return [1.2, 0.9]
}

/**
 * El esquema de las vistas (como los marcos de After Effects): cada capa en 3D como un marco con su nombre y la
 * cámara activa como una pirámide. Así, desde un lado, se ve a qué profundidad está cada cosa aunque la capa,
 * que es plana, se vea de canto.
 */
export function ViewWireframe() {
  const view = useViewCamera((s) => s.view)
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (view === 'active') return
    const draw = () => {
      const canvas = ref.current
      const stage = document.querySelector<HTMLCanvasElement>('.stage canvas')
      if (!canvas || !stage) return
      const box = stage.getBoundingClientRect()
      const parent = canvas.parentElement!.getBoundingClientRect()
      const dpr = window.devicePixelRatio || 1
      Object.assign(canvas.style, { left: `${box.left - parent.left}px`, top: `${box.top - parent.top}px`, width: `${box.width}px`, height: `${box.height}px` })
      if (canvas.width !== Math.round(box.width * dpr) || canvas.height !== Math.round(box.height * dpr)) {
        canvas.width = Math.round(box.width * dpr)
        canvas.height = Math.round(box.height * dpr)
      }
      const g = canvas.getContext('2d')!
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      g.clearRect(0, 0, box.width, box.height)
      const state = useStore.getState()
      const frame = projectCanvas(state)
      const aspect = frame.width / frame.height
      const looking = useViewCamera.getState()
      const eye: Camera = viewCamera(looking.view, looking.orbit, aspect) ?? NO_CAMERA
      const time = player.time
      const at = (p: P): [number, number] | null => {
        const r = projectPoint(p, eye, aspect)
        return r.depth > 0.15 ? [r.at[0] * box.width, r.at[1] * box.height] : null
      }
      const line = (points: (P | null)[], close = false) => {
        const flat = points.map((p) => (p ? at(p) : null))
        if (flat.some((p) => !p)) return
        g.beginPath()
        flat.forEach((p, i) => (i ? g.lineTo(p![0], p![1]) : g.moveTo(p![0], p![1])))
        if (close) g.closePath()
        g.stroke()
      }
      g.lineWidth = 1.5
      g.font = `11px ${LETRA_INTERFAZ}`
      // Cada capa en 3D: un marco girado como ella, y su nombre.
      for (const clip of [...state.items].sort((a, b) => a.lane - b.lane)) {
        if (clip.cam || clip.hidden || !is3D(clip) || clip.at > time || time >= clip.at + length(clip)) continue
        const pose = fullPose(clip, sourceAt(clip, time - clip.at))
        const own = clip.title && !clip.title.graphic ? clip.title : null
        const centre: [number, number] = [(own ? own.x : 0.5) + pose.x, (own ? own.y : 0.5) + pose.y]
        const [w, h] = sizeOf(clip)
        const turn = orient(pose.rotX, pose.rotY)
        const corner = (sx: number, sy: number): P => {
          const v: P = [(sx * w * pose.zoom) / 2, (sy * h * pose.zoom) / 2, 0]
          const r = [turn[0] * v[0] + turn[1] * v[1], turn[3] * v[0] + turn[4] * v[1], turn[6] * v[0] + turn[7] * v[1]]
          return [(centre[0] - 0.5) * aspect + r[0], centre[1] - 0.5 + r[1], pose.z + r[2]]
        }
        const picked = state.selection.includes(clip.id)
        g.strokeStyle = picked ? '#ffd60a' : 'rgb(120 200 255 / 0.9)'
        g.fillStyle = g.strokeStyle
        const quad = [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)]
        line(quad, true)
        const label = at(corner(-1, -1))
        if (label) g.fillText(clip.name ?? clip.title?.text ?? tr('Capa'), label[0] + 2, label[1] - 4)
      }
      // La cámara activa del proyecto: una pirámide desde su ojo hacia lo que mira.
      const camera = cameraAt(state.items, time, aspect)
      if (camera) {
        const d = viewDistance(camera.lens)
        const from: P = [camera.x * aspect, camera.y, camera.z - d]
        const look = orient(camera.rotX, camera.rotY)
        const forward = [look[2], look[5], look[8]]
        const right = [look[0], look[3], look[6]]
        const down = [look[1], look[4], look[7]]
        const far = d
        const corner = (sx: number, sy: number): P => [
          from[0] + forward[0] * far + (right[0] * sx * aspect) / 2 * 1 + (down[0] * sy) / 2,
          from[1] + forward[1] * far + (right[1] * sx * aspect) / 2 + (down[1] * sy) / 2,
          from[2] + forward[2] * far + (right[2] * sx * aspect) / 2 + (down[2] * sy) / 2,
        ]
        g.strokeStyle = '#30d158'
        g.fillStyle = '#30d158'
        const rect = [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)]
        line(rect, true)
        for (const c of rect) line([from, c])
        const label = at(from)
        if (label) g.fillText(tr('Cámara'), label[0] + 4, label[1] - 4)
      }
    }
    draw()
    const off = player.subscribe(draw)
    const redraw = useStore.subscribe(draw)
    const redrawView = useViewCamera.subscribe(draw)
    window.addEventListener('resize', draw)
    return () => {
      off()
      redraw()
      redrawView()
      window.removeEventListener('resize', draw)
    }
  }, [view])

  if (view === 'active') return null
  return <canvas ref={ref} className="view-wireframe" aria-hidden />
}
