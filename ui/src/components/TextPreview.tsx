/**
 * La vista previa del editor de texto: dibuja el texto con el mismo código del visor (drawTitle), así lo que se ve aquí
 * es lo que sale en el video, y lo reproduce con su entrada, su permanencia, su salida y su bucle.
 */
import { Pause, Play, RotateCcw, SkipForward } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ANIMATION_TIME, emphasisWindow, loopOf, motionOf } from '../model/anim'
import { loadFontsIn } from '../media/webfonts'
import { drawTitle, fontsReady } from '../media/titles'
import type { Title } from '../model/title'

const W = 720
const H = 405
const HOLD = 1.1
const BACKS = [
  ['Oscuro', '#0b0b0d'],
  ['Claro', '#e9e9ee'],
  ['Verde', '#0a8f4a'],
] as const

/** Lo que dura la muestra: entrada, un rato quieto y salida; con solo un bucle, unos segundos. */
export function previewLength(title: Title): number {
  const span = title.animTime ?? ANIMATION_TIME
  const moves = Boolean(motionOf(title.animIn) || title.animators?.some((a) => a.when === 'in'))
  const leaves = Boolean(motionOf(title.animOut) || title.animators?.some((a) => a.when === 'out'))
  const base = (moves ? span : 0) + HOLD + (leaves ? span : 0)
  // El énfasis se hace entre la entrada y la salida: la muestra dura lo que haga falta para verlo entero.
  const stress = emphasisWindow(title, 600)
  const needed = stress ? stress[1] + (leaves ? span : 0) + 0.4 : 0
  return loopOf(title.animLoop) || title.animators?.some((a) => !a.when) ? Math.max(base, needed, 3) : Math.max(base, needed, 1.6)
}

export function TextPreview({ title }: { title: Title }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [time, setTime] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [back, setBack] = useState(0)
  const [ready, setReady] = useState(0)
  const length = useMemo(() => previewLength(title), [title])
  const clock = useRef({ from: 0, at: 0 })

  // Las letras que se bajan de internet tienen que estar antes de dibujar.
  useEffect(() => {
    let alive = true
    void Promise.all([fontsReady, loadFontsIn(title)]).then(() => alive && setReady((n) => n + 1))
    return () => {
      alive = false
    }
  }, [title.font])

  // Cada cambio del texto vuelve a empezar: así se ve cómo queda lo que se acaba de tocar.
  const key = useMemo(() => JSON.stringify({ ...title, text: undefined, x: 0, y: 0 }), [title])
  useEffect(() => {
    clock.current = { from: performance.now(), at: 0 }
    setTime(0)
    setPlaying(true)
  }, [key])

  useEffect(() => {
    if (!playing) return
    let frame = 0
    const loops = Boolean(loopOf(title.animLoop) || title.animators?.some((a) => !a.when))
    const tick = () => {
      const t = clock.current.at + (performance.now() - clock.current.from) / 1000
      if (t >= length && !loops) {
        setTime(length - 0.001)
        setPlaying(false)
        return
      }
      setTime(loops ? t % Math.max(length, 0.5) : t)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [playing, length, title.animLoop, title.animators])

  useEffect(() => {
    const el = canvas.current
    const g = el?.getContext('2d')
    if (!el || !g) return
    g.fillStyle = BACKS[back][1]
    g.fillRect(0, 0, W, H)
    g.fillStyle = back === 1 ? 'rgb(0 0 0 / 0.1)' : 'rgb(255 255 255 / 0.07)'
    for (let x = 18; x < W; x += 24) for (let y = 18; y < H; y += 24) g.fillRect(x, y, 1.6, 1.6)
    if (!title.text.trim()) return
    // Siempre al centro de la muestra: allí se ve mejor cómo se mueve, esté donde esté en el cuadro.
    const shown: Title = { ...title, x: 0.5, y: 0.5 }
    const picture = drawTitle(shown, { width: W, height: H }, { time: Math.min(time, length), length })
    g.drawImage(picture, 0, 0)
  }, [title, time, length, back, ready])

  const play = () => {
    clock.current = { from: performance.now(), at: playing ? time : time >= length - 0.01 ? 0 : time }
    setPlaying((p) => !p)
  }
  const restart = () => {
    clock.current = { from: performance.now(), at: 0 }
    setTime(0)
    setPlaying(true)
  }

  return (
    <div className="studio-preview">
      <div className="studio-screen">
        <canvas ref={canvas} width={W} height={H} aria-label="Vista previa del texto" />
        <span className="studio-live">VISTA PREVIA</span>
        <button className="studio-back" onClick={() => setBack((b) => (b + 1) % BACKS.length)} title="Cambiar el fondo de la vista previa">
          Fondo: {BACKS[back][0]}
        </button>
      </div>
      <div className="studio-transport">
        <button className="studio-play" onClick={play}>
          {playing ? <Pause size={15} aria-hidden /> : <Play size={15} aria-hidden />} {playing ? 'Pausar' : 'Reproducir'}
        </button>
        <button className="studio-square" onClick={() => setTime(Math.min(length - 0.001, time + 0.1))} aria-label="Avanzar un instante" title="Avanzar">
          <SkipForward size={14} aria-hidden />
        </button>
        <button className="studio-square" onClick={restart} aria-label="Volver a empezar" title="Volver a empezar">
          <RotateCcw size={14} aria-hidden />
        </button>
      </div>
      <div className="studio-scrub">
        <input
          type="range"
          className="slider"
          min={0}
          max={length}
          step={0.01}
          value={Math.min(time, length)}
          aria-label="Momento de la muestra"
          style={{ '--filled': `${(Math.min(time, length) / length) * 100}%` } as React.CSSProperties}
          onChange={(e) => {
            setPlaying(false)
            setTime(Number(e.target.value))
          }}
        />
        <output>
          {Math.min(time, length).toFixed(2)} / {length.toFixed(2)} s
        </output>
      </div>
    </div>
  )
}
