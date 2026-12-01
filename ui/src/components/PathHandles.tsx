/** El recorrido de la capa elegida, dibujado sobre el visor, con los tiradores del tramo en el que está el cursor. */
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { commands, keyMoment } from '../commands'
import { poseAt, type SpatialPath } from '../model/keyframes'
import { handlesOf } from '../model/paths'
import { beginChange, player, useStore } from '../store'

export function PathHandles() {
  const clip = useStore((s) => {
    if (s.inspectorTab !== 'motion' || s.selection.length !== 1) return undefined
    const found = s.items.find((c) => c.id === s.selection[0]) ?? s.clips.find((c) => c.id === s.selection[0])
    return found?.keys && found.keys.length > 1 && !found.follow ? found : undefined
  })
  const [, redraw] = useState(0)
  const box = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; y: number; finish: () => void } | null>(null)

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

  const canvas = box.current?.parentElement?.querySelector('canvas')
  const keys = clip?.keys ?? []
  // Dónde está el centro de la capa cuando no se mueve.
  const base = clip?.title ? { x: clip.title.x, y: clip.title.y } : { x: 0.5, y: 0.5 }
  const outer = box.current?.parentElement?.getBoundingClientRect()
  const inner = canvas?.getBoundingClientRect()
  const screen = (x: number, y: number): [number, number] =>
    inner && outer ? [inner.left - outer.left + (base.x + x) * inner.width, inner.top - outer.top + (base.y + y) * inner.height] : [0, 0]

  const moves = keys.some((k) => Math.abs(k.x - keys[0].x) > 0.002 || Math.abs(k.y - keys[0].y) > 0.002)
  const at = clip ? keyMoment(clip.id) : null
  const stretch = at === null ? -1 : Math.min(keys.length - 2, Math.max(0, keys.findLastIndex((k) => k.at <= at + 0.02)))

  const line = clip && inner && moves
    ? keys
        .slice(0, -1)
        .flatMap((a, i) =>
          Array.from({ length: 25 }, (_, n) => {
            const pose = poseAt(keys, a.at + ((keys[i + 1].at - a.at) * n) / 24, 'linear')
            return screen(pose.x, pose.y)
          }),
        )
        .map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`)
        .join(' ')
    : ''

  const handles = stretch >= 0 && moves ? handlesOf(keys[stretch], keys[stretch + 1]) : null
  const ends = handles
    ? ([0, 1] as const).map((side) => {
        const key = keys[stretch + side]
        return { from: screen(key.x, key.y), to: screen(key.x + handles[side * 2], key.y + handles[side * 2 + 1]) }
      })
    : []

  const nudge = (side: 0 | 1, dx: number, dy: number) => {
    if (!clip || !inner || stretch < 0) return
    const now = useStore.getState()
    const found = [...now.items, ...now.clips].find((c) => c.id === clip.id)?.keys
    if (!found?.[stretch + 1]) return
    const path = [...handlesOf(found[stretch], found[stretch + 1])] as SpatialPath
    path[side * 2] += dx / inner.width
    path[side * 2 + 1] += dy / inner.height
    commands.setKeyPath(clip.id, stretch, path, true)
  }

  const events = (side: 0 | 1) => ({
    onPointerDown(e: PointerEvent<HTMLButtonElement>) {
      e.preventDefault()
      e.currentTarget.setPointerCapture(e.pointerId)
      drag.current = { x: e.clientX, y: e.clientY, finish: beginChange() }
    },
    onPointerMove(e: PointerEvent<HTMLButtonElement>) {
      const current = drag.current
      if (!current) return
      nudge(side, e.clientX - current.x, e.clientY - current.y)
      current.x = e.clientX
      current.y = e.clientY
    },
    onPointerUp() {
      drag.current?.finish()
      drag.current = null
    },
    onKeyDown(e: KeyboardEvent<HTMLButtonElement>) {
      const step = e.shiftKey ? 10 : 2
      const by = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key]
      if (!by) return
      e.preventDefault()
      e.stopPropagation()
      const finish = beginChange()
      nudge(side, by[0], by[1])
      finish()
    },
  })

  return (
    <div ref={box} className="path-handles">
      {line && (
        <svg aria-hidden="true">
          <path className="route" d={line} />
          {ends.map(({ from, to }, i) => (
            <line key={i} className="arm" x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} />
          ))}
          {keys.map((k, i) => {
            const [x, y] = screen(k.x, k.y)
            return <rect key={i} className="dot" x={x - 3.5} y={y - 3.5} width={7} height={7} />
          })}
        </svg>
      )}
      {line &&
        ends.map(({ to }, side) => {
          const name = side ? 'Tirador de llegada del recorrido' : 'Tirador de salida del recorrido'
          return <button key={side} style={{ left: to[0], top: to[1] }} aria-label={name} title={name} {...events(side as 0 | 1)} />
        })}
    </div>
  )
}
