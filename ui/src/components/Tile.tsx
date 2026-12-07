import { useEffect, useRef, useState } from 'react'
import { loaded, SIDE } from '../media/sample'
import { fontsReady } from '../media/titles'
import { player } from '../store'
import { toggleFavorite, used, useFavorites } from '../favorites'

/** Ficha cuadrada con una muestra dibujada; se puede animar y arrastrar al timeline. */
export function Tile({
  name,
  pressed,
  onClick,
  paint,
  animate,
  rest = 0.5,
  drag,
  loop,
  fav,
  hint,
}: {
  name: string
  pressed?: boolean
  onClick: () => void
  paint: (g: CanvasRenderingContext2D, progress: number) => void
  /** Al pasar el ratón se ve en marcha. */
  animate?: boolean
  /** En qué punto se enseña quieta. */
  rest?: number
  /** Si se puede arrastrar al timeline, qué se lleva: [tipo, contenido]. */
  drag?: [type: string, data: string]
  /** Se mueve siempre que esté a la vista; `progress` son entonces segundos. */
  loop?: boolean
  /** Con ella se puede marcar como favorito y queda en «Recientes»: [tipo, identificador]. */
  fav?: [kind: string, id: string]
  /** Para qué sirve, en una frase: sale al dejar el ratón encima. */
  hint?: string
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [moving, setMoving] = useState(false)
  const [, setReady] = useState(false)
  const [visible, setVisible] = useState(false)
  const latest = useRef(paint)
  latest.current = paint

  useEffect(() => {
    void Promise.all([loaded, fontsReady]).then(() => setReady(true))
  }, [])

  // Con cientos de fichas, solo trabajan las que se ven.
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin: '120px' })
    observer.observe(canvas.current!)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!loop || !visible) return
    const g = canvas.current!.getContext('2d')!
    const start = performance.now()
    // Doce cuadros por segundo bastan para la muestra y no cargan el equipo.
    const timer = window.setInterval(() => latest.current(g, (performance.now() - start) / 1000), 83)
    return () => window.clearInterval(timer)
  }, [loop, visible])

  useEffect(() => {
    if (!visible || loop) return
    const g = canvas.current!.getContext('2d')!
    if (!moving) return paint(g, rest)
    let frame = 0
    const start = performance.now()
    const draw = () => {
      // Un segundo en marcha y medio de pausa.
      paint(g, Math.min(1, ((performance.now() - start) % 1500) / 1000))
      frame = requestAnimationFrame(draw)
    }
    draw()
    return () => cancelAnimationFrame(frame)
  })

  const starred = useFavorites((s) => Boolean(fav && s.marked[fav[0]]?.includes(fav[1])))
  const use = () => fav && used(...fav)

  const tile = (
    <button
      className="fx-tile"
      aria-pressed={pressed}
      onClick={() => {
        use()
        onClick()
      }}
      draggable={Boolean(drag)}
      onDragStart={
        drag &&
        ((e) => {
          e.dataTransfer.setData(...drag)
          e.dataTransfer.effectAllowed = 'copy'
          player.pause()
          use()
        })
      }
      // El nombre va primero: en las fichas estrechas se corta y aquí se lee entero.
      title={[name, hint, drag && 'Clic para ponerlo, o arrástralo al timeline'].filter(Boolean).join('\n\n')}
      onPointerEnter={animate ? () => setMoving(true) : undefined}
      onPointerLeave={animate ? () => setMoving(false) : undefined}
    >
      <canvas ref={canvas} width={SIDE} height={SIDE} aria-hidden />
      <span>{name}</span>
    </button>
  )
  if (!fav) return tile
  return (
    <div className="tile-wrap">
      {tile}
      <button
        className="star"
        aria-pressed={starred}
        aria-label={starred ? `Quitar ${name} de favoritos` : `Guardar ${name} en favoritos`}
        title={starred ? 'Quitar de favoritos' : 'Favorito'}
        onClick={() => toggleFavorite(...fav)}
      >
        ★
      </button>
    </div>
  )
}
