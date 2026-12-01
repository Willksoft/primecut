/** Módulo «Animaciones»: las de cualquier capa, las de texto, las de letras, las de formas y los recorridos. */
import { useState } from 'react'
import { commands } from '../commands'
import { SIDE } from '../media/sample'
import { drawShape } from '../media/shapes'
import { drawTitle } from '../media/titles'
import { KINDS, LOOPS, motionId } from '../model/anim'
import { ANIMATOR_PRESETS, fromPreset } from '../model/animators'
import { poseAt } from '../model/keyframes'
import { COMBOS, DEFAULT_MOVE, ENTRANCES, type Move } from '../model/motion'
import { projectLibrary } from '../model/library'
import { PATH_PRESETS } from '../model/path-presets'
import { MOVES, shaped } from '../model/shapes'
import { styled, type Title } from '../model/title'
import { dropText, notify, player, useStore } from '../store'
import { Catalog } from './Catalog'
import { paintMove } from './MotionPanel'
import { Tile } from './Tile'

type Kind = 'layer' | 'combo' | 'text' | 'loop' | 'letters' | 'shape' | 'path' | 'project'

interface Entry {
  id: string
  group: string
  name: string
  kind: Kind
  ref: string
}

const entry = (kind: Kind, group: string, ref: string, name: string): Entry => ({ id: `${kind}:${ref}`, group, name, kind, ref })

const ENTRIES: Entry[] = [
  ...PATH_PRESETS.map((p) => entry('path', 'Recorridos', p.id, p.name)),
  ...ANIMATOR_PRESETS.map((p) => entry('letters', 'Letra a letra', p.id, p.name)),
  ...MOVES.map(([id, name]) => entry('shape', 'Formas', id, name)),
  ...ENTRANCES.map((m) => entry('layer', 'Capas', m.id, m.name)),
  ...COMBOS.map((m) => entry('combo', 'Capas sin parar', m.id, m.name)),
  ...KINDS.map((k) => entry('text', 'Texto', k.id, k.name)),
  ...LOOPS.map((l) => entry('loop', 'Texto sin parar', l.id, l.name)),
]

/** Los de siempre y los movimientos sacados de los proyectos. */
const everything = (): Entry[] => [...ENTRIES, ...projectLibrary().moves.map((m) => entry('project', 'De proyectos', m.id, m.name))]

const SIZE = { width: SIDE, height: SIDE }
const sample = (text = 'Hola'): Title => ({ ...styled('title', text), size: 0.24, bold: true, x: 0.5, y: 0.5 })
const figure = (anim?: string): Title => ({ ...shaped('rect'), x: 0.5, y: 0.5, color: '#c6f432', shape: { kind: 'p-star-5-40-0', width: 0.55, height: 0.55, ...(anim ? { anim } : {}) } })

function paint(g: CanvasRenderingContext2D, item: Entry, leaving: boolean, t: number): void {
  if (item.kind === 'layer' || item.kind === 'combo') {
    const slot = item.kind === 'combo' ? 'combo' : leaving ? 'out' : 'in'
    return paintMove(g, slot, { ...DEFAULT_MOVE[slot], id: item.ref }, t)
  }
  g.fillStyle = '#16161a'
  g.fillRect(0, 0, SIDE, SIDE)
  const length = 2
  const time = t % length
  if (item.kind === 'shape') {
    drawShape(g, figure(item.ref), SIZE, t % 3, 3)
    return
  }
  if (item.kind === 'path' || item.kind === 'project') {
    const keys = item.kind === 'path' ? PATH_PRESETS.find((p) => p.id === item.ref)!.keys(length) : projectLibrary().moves.find((m) => m.id === item.ref)!.keys
    const pose = poseAt(keys, time, 'smooth')
    g.save()
    g.globalAlpha = pose.opacity
    g.translate(SIDE * (0.5 + pose.x), SIDE * (0.5 + pose.y))
    g.rotate((pose.rotate * Math.PI) / 180)
    g.scale(pose.zoom, pose.zoom)
    g.fillStyle = '#c6f432'
    g.beginPath()
    g.roundRect(-SIDE * 0.18, -SIDE * 0.13, SIDE * 0.36, SIDE * 0.26, 10)
    g.fill()
    g.restore()
    return
  }
  let title = sample()
  let moment = { time, length }
  if (item.kind === 'text') {
    title = { ...title, ...(leaving ? { animOut: motionId(item.ref, 'char', 'forward') } : { animIn: motionId(item.ref, 'char', 'forward') }) }
  } else if (item.kind === 'loop') {
    title = { ...title, animLoop: item.ref }
    moment = { time: t, length: 600 }
  } else {
    const made = fromPreset(item.ref, 0, length)!
    // El recorrido del selector, puesto en su instante.
    const [first, last] = made.offset?.keys ?? []
    const offset = first ? first[1] + (last[1] - first[1]) * Math.min(1, time / last[0]) : 0
    title = { ...title, animators: [{ ...made.animator, offset }] }
    moment = { time: t, length: 600 }
  }
  g.drawImage(drawTitle(title, SIZE, moment), 0, 0)
}

export function AnimationsPanel() {
  const [leaving, setLeaving] = useState(false)
  const [entries] = useState(everything)
  const selection = useStore((s) => s.selection)
  const items = useStore((s) => s.items)
  const clips = useStore((s) => s.clips)
  const chosen = [...clips, ...items].filter((c) => c.mediaId && selection.includes(c.id))
  const texts = chosen.filter((c) => c.title && !c.title.shape && !c.title.graphic)
  const shapes = chosen.filter((c) => c.title?.shape)

  const create = (title: Title) => dropText({ shape: title }, player.time, 0)
  const apply = (item: Entry) => {
    const ids = (list: typeof chosen) => new Set(list.map((c) => c.id))
    if (item.kind === 'layer' || item.kind === 'combo' || item.kind === 'path' || item.kind === 'project') {
      if (!chosen.length) return notify('Elige primero una capa en el timeline.')
      if (item.kind === 'path') return commands.applyPath(ids(chosen), item.ref)
      if (item.kind === 'project') return commands.applyProjectMove(ids(chosen), item.ref)
      const slot = item.kind === 'combo' ? 'combo' : leaving ? 'out' : 'in'
      const move: Move = { ...DEFAULT_MOVE[slot], id: item.ref }
      return commands.setMotion(ids(chosen), slot, move)
    }
    if (item.kind === 'shape') {
      if (shapes.length) return commands.setShapeMove(ids(shapes), item.ref)
      return create({ ...figure(item.ref), shape: { ...figure(item.ref).shape!, width: 0.3, height: 0.3 } })
    }
    const text = sample('Tu texto')
    const base = { ...text, size: 0.12 }
    if (item.kind === 'letters') {
      if (texts.length) return texts.forEach((c) => commands.addAnimator(c.id, item.ref))
      const made = fromPreset(item.ref, 0, 5)!
      return create({ ...base, animators: [made.animator], ...(made.offset ? { propKeys: { 'anim.0.offset': made.offset } } : {}) })
    }
    const change: Partial<Title> =
      item.kind === 'loop' ? { animLoop: item.ref } : leaving ? { animOut: motionId(item.ref, 'char', 'forward') } : { animIn: motionId(item.ref, 'char', 'forward') }
    if (texts.length) return commands.setTitle(ids(texts), change)
    create({ ...base, ...change })
  }

  const what = chosen.length === 1 ? 'la capa elegida' : `las ${chosen.length} capas elegidas`
  return (
    <>
      <p className="note">
        {chosen.length
          ? `Clic: se aplica a ${what}. Las de texto y formas, solo a las que lo sean.`
          : 'Elige una capa para animarla. Las de texto y formas, sin nada elegido, crean una nueva.'}
      </p>
      <div className="segmented" role="tablist" aria-label="Cuándo">
        <button role="tab" aria-selected={!leaving} aria-pressed={!leaving} onClick={() => setLeaving(false)}>
          Al entrar
        </button>
        <button role="tab" aria-selected={leaving} aria-pressed={leaving} onClick={() => setLeaving(true)}>
          Al salir
        </button>
      </div>
      <Catalog
        kind="animation"
        entries={entries}
        render={(item) => (
          <Tile key={item.id} name={item.name} fav={['animation', item.id]} loop onClick={() => apply(item)} paint={(g, seconds) => paint(g, item, leaving, seconds)} />
        )}
      />
      <p className="note">Ajustes, velocidad y orden: en la pestaña «Animar» de la capa.</p>
    </>
  )
}
