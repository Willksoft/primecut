/** Los puntos de la marioneta sobre el video: pulsar clava uno, arrastrarlo lo mueve en este instante. */
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { commands } from '../commands'
import { MOST_PINS, movePin, pinAt, type Point } from '../model/puppet'
import { place, speedOf, type Clip } from '../model/timeline'
import { beginChange, currentComposition, player, useStore } from '../store'

const findClip = (id: number): Clip | undefined => {
  const { clips, items } = useStore.getState()
  return clips.find((c) => c.id === id) ?? items.find((c) => c.id === id)
}

/** El segundo del original que se está viendo de ese clip. */
export function puppetClock(clip: Clip): number {
  const { clips, items } = useStore.getState()
  const start = items.find((i) => i.id === clip.id)?.at ?? place(clips).find((p) => p.clip.id === clip.id)?.start ?? 0
  return clip.from + Math.max(0, player.time - start) * speedOf(clip)
}

/** Dónde va la capa del clip en el instante que se ve, como fracciones del cuadro. */
function placed(clipId: number) {
  const time = player.time
  const layer = currentComposition()
    .tracks.flat()
    .filter((l) => l.clipId === clipId && l.at <= time + 0.002)
    .sort((a, b) => b.at - a.at)[0]
  if (!layer) return null
  return layer.keyed ? layer.keyed(time - layer.at).geometry : layer.geometry
}

export function PuppetHandles() {
  const clip = useStore((s) => {
    const id = s.puppetEdit
    if (id === null || !s.selection.includes(id)) return undefined
    return s.clips.find((c) => c.id === id) ?? s.items.find((c) => c.id === id)
  })
  const [, redraw] = useState(0)
  const box = useRef<HTMLDivElement>(null)
  const drag = useRef<{ pin: number; finish: () => void } | null>(null)

  useEffect(() => {
    if (!clip) return
    const update = () => redraw((n) => n + 1)
    update()
    const stop = player.subscribe(update)
    window.addEventListener('resize', update)
    return () => {
      stop()
      window.removeEventListener('resize', update)
    }
  }, [clip])

  if (!clip) return null
  const geometry = placed(clip.id)
  const stage = box.current?.parentElement
  const canvas = stage?.querySelector('canvas')
  const pins = clip.puppet?.pins ?? []
  const now = puppetClock(clip)

  /** De fracción de la capa a píxeles del visor. */
  const onScreen = ([u, v]: Point): Point => {
    if (!geometry || !stage || !canvas) return [-100, -100]
    const outer = stage.getBoundingClientRect()
    const inner = canvas.getBoundingClientRect()
    const angle = (geometry.rotate * Math.PI) / 180
    const x = (u - 0.5) * geometry.width * inner.width
    const y = (v - 0.5) * geometry.height * inner.height
    return [
      inner.left - outer.left + geometry.x * inner.width + x * Math.cos(angle) - y * Math.sin(angle),
      inner.top - outer.top + geometry.y * inner.height + x * Math.sin(angle) + y * Math.cos(angle),
    ]
  }

  /** De la posición del puntero a fracción de la capa. */
  const onLayer = (e: { clientX: number; clientY: number }): Point | null => {
    const inner = canvas?.getBoundingClientRect()
    if (!geometry || !inner) return null
    const angle = (-geometry.rotate * Math.PI) / 180
    const dx = e.clientX - inner.left - geometry.x * inner.width
    const dy = e.clientY - inner.top - geometry.y * inner.height
    return [
      (dx * Math.cos(angle) - dy * Math.sin(angle)) / (geometry.width * inner.width) + 0.5,
      (dx * Math.sin(angle) + dy * Math.cos(angle)) / (geometry.height * inner.height) + 0.5,
    ]
  }

  const move = (pin: number, to: Point) => {
    const latest = findClip(clip.id)
    const list = latest?.puppet?.pins
    if (!latest || !list?.[pin]) return
    commands.setPuppet(clip.id, { pins: list.map((p, i) => (i === pin ? movePin(p, puppetClock(latest), to, latest.from) : p)) })
  }

  const events = (pin: number) => ({
    onPointerDown(e: PointerEvent<HTMLButtonElement>) {
      e.preventDefault()
      e.stopPropagation()
      e.currentTarget.setPointerCapture(e.pointerId)
      drag.current = { pin, finish: beginChange() }
    },
    onPointerMove(e: PointerEvent<HTMLButtonElement>) {
      const to = drag.current && onLayer(e)
      if (to) move(pin, to)
    },
    onPointerUp() {
      drag.current?.finish()
      drag.current = null
    },
    onDoubleClick() {
      commands.setPuppet(clip.id, { pins: pins.filter((_, i) => i !== pin) })
    },
    onKeyDown(e: KeyboardEvent<HTMLButtonElement>) {
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault()
        e.stopPropagation()
        commands.setPuppet(clip.id, { pins: pins.filter((_, i) => i !== pin) })
        return
      }
      const step = e.shiftKey ? 0.03 : 0.008
      const by = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key]
      if (!by) return
      e.preventDefault()
      e.stopPropagation()
      const at = pinAt(pins[pin], now)
      const finish = beginChange()
      move(pin, [at[0] + by[0], at[1] + by[1]])
      finish()
    },
  })

  return (
    <div
      ref={box}
      className="corner-handles puppet-handles"
      onPointerDown={(e) => {
        const at = onLayer(e)
        if (!at || pins.length >= MOST_PINS || at.some((v) => v < 0 || v > 1)) return
        e.preventDefault()
        commands.setPuppet(clip.id, { pins: [...pins, { x: at[0], y: at[1] }] })
      }}
    >
      {pins.map((pin, i) => {
        const [x, y] = onScreen(pinAt(pin, now))
        return <button key={i} style={{ left: x, top: y }} data-still={!pin.keys || undefined} aria-label={`Punto ${i + 1} de la marioneta`} title="Arrastra para mover; doble clic para quitar" {...events(i)} />
      })}
    </div>
  )
}
