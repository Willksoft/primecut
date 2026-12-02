/** Los proyectos listos, como fichas: se ve cómo son y al abrirlos traen todas sus piezas. */
import { useEffect, useRef, useState } from 'react'
import { drawTitle, fontsReady } from '../media/titles'
import { titleAt } from '../model/fxanim'
import { fullPose } from '../model/channels'
import type { MotionPlan } from '../model/motionplans'
import { READY, type ReadyProject } from '../model/ready'
import { templateWithMedia, useMyLibrary } from '../myLibrary'
import { notify, openReady, openTemplateFile } from '../store'
import { clock } from './format'

const WIDE = 220

/** Las capas que se ven en el segundo `time`, de abajo arriba. */
export function paint(canvas: HTMLCanvasElement, plan: MotionPlan, time: number): void {
  const g = canvas.getContext('2d')!
  const size = { width: canvas.width, height: canvas.height }
  g.fillStyle = '#000'
  g.fillRect(0, 0, size.width, size.height)
  const showing = plan.items.filter((i) => i.title && time >= i.at && time < i.at + i.to).sort((a, b) => a.lane - b.lane)
  // Los fondos vienen a media medida: se estiran a la ficha.
  for (const item of showing) {
    const at = time - item.at
    const shown = titleAt(item.title!, at)
    const title = item.mask ? { ...shown, clipMask: { mask: item.mask } } : shown
    const picture = drawTitle(title, size, { time: at, length: item.to })
    const pose = fullPose(item, at)
    // La capa se mueve y se amplía sobre su propio centro, como en el visor.
    const x = title.x * size.width
    const y = title.y * size.height
    g.save()
    g.globalAlpha = pose.opacity
    g.translate(x + pose.x * size.width, y + pose.y * size.height)
    g.rotate((pose.rotate * Math.PI) / 180)
    g.scale(pose.zoom * pose.scaleX, pose.zoom * pose.scaleY)
    g.drawImage(picture, -x, -y, size.width, size.height)
    g.restore()
  }
}

function Card({ project }: { project: ReadyProject }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [plan] = useState(() => project.plan([]))
  const [playing, setPlaying] = useState(false)
  const tall = Math.round((WIDE * 9) / 16)
  const [wide, high] = plan.ratio === '16:9' ? [WIDE, tall] : plan.ratio === '4:5' ? [Math.round(WIDE * 0.6), Math.round(WIDE * 0.75)] : [tall, WIDE]

  useEffect(() => {
    const target = canvas.current!
    if (!playing) {
      let alive = true
      const still = () => alive && paint(target, plan, project.poster)
      const timer = window.setTimeout(still, 0)
      void fontsReady.then(still)
      return () => {
        alive = false
        clearTimeout(timer)
      }
    }
    // Con el cursor encima se reproduce entero, sin sonido.
    const from = performance.now()
    let frame = 0
    let drawn = 0
    const tick = (now: number) => {
      if (now - drawn > 40) {
        drawn = now
        paint(target, plan, ((now - from) / 1000) % plan.seconds)
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [playing, plan, project])

  return (
    <button
      className="ready-card"
      title={project.note}
      aria-label={`Abrir «${project.name}»`}
      onClick={() => {
        if (!project.file) return void openReady(project.name, project.plan)
        // Con videos o sonidos de la biblioteca se abre el proyecto entero, con las rutas de este equipo.
        const found = templateWithMedia(project.file)
        if (found.problem) return void notify(found.problem, { kind: 'error' })
        void openTemplateFile(project.name, found.file)
      }}
      onPointerEnter={() => setPlaying(true)}
      onPointerLeave={() => setPlaying(false)}
      onFocus={() => setPlaying(true)}
      onBlur={() => setPlaying(false)}
    >
      <span className="ready-view">
        <canvas ref={canvas} width={wide} height={high} />
        <b>{clock(plan.seconds)}</b>
      </span>
      <strong>{project.name}</strong>
      <small>
        {plan.ratio} · {plan.items.length} piezas
      </small>
    </button>
  )
}

export function ProjectGallery() {
  // Las plantillas propias entran y salen de la lista: se repinta cuando cambian.
  useMyLibrary((s) => s.proyectos)
  return (
    <div className="ready-grid">
      {READY.map((project) => (
        <Card key={project.id} project={project} />
      ))}
    </div>
  )
}
