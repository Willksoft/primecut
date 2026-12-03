/** Módulo «Animaciones»: las de cualquier capa, las de texto, las de letras, las de formas y los recorridos. */
import { useState } from 'react'
import { commands } from '../commands'
import { SIDE } from '../media/sample'
import { drawShape } from '../media/shapes'
import { drawTitle } from '../media/titles'
import { KINDS, LOOPS, motionId } from '../model/anim'
import { ANIMATOR_PRESETS, fromPreset, withAnimator } from '../model/animators'
import { trackValue } from '../model/fxanim'
import { poseAt } from '../model/keyframes'
import { COMBOS, DEFAULT_MOVE, ENTRANCES, type Move } from '../model/motion'
import { projectLibrary } from '../model/library'
import { PATH_PRESETS } from '../model/path-presets'
import { MOVES, shaped } from '../model/shapes'
import { styled, type Title } from '../model/title'
import { dropText, notify, player, useStore, type TextDrag } from '../store'
import { ALL, Catalog, filterChoices, groupNames } from './Catalog'
import { ModuleHeader } from './ModuleHeader'
import { paintMove } from './MotionPanel'
import { Tile } from './Tile'
import { TEXT_DRAG } from './Timeline'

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

/** Lo que se arrastra al timeline: las de texto, sobre un texto o para crear uno. */
function dragOf(item: Entry, leaving: boolean): [string, string] | undefined {
  let data: TextDrag | undefined
  if (item.kind === 'text') data = { animation: { kind: leaving ? 'animOut' : 'animIn', id: motionId(item.ref, 'char', 'forward') } }
  else if (item.kind === 'loop') data = { animation: { kind: 'animLoop', id: item.ref } }
  else if (item.kind === 'letters') data = { animator: { preset: item.ref, mode: leaving ? 'out' : 'in' } }
  return data && [TEXT_DRAG, JSON.stringify(data)]
}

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
    const made = fromPreset(item.ref, 0, length, leaving ? 'out' : 'in')!
    // El recorrido del selector, puesto en su instante.
    const offset = made.offset ? trackValue(made.offset, time) : 0
    title = { ...title, animators: [{ ...made.animator, offset }] }
    moment = { time: t, length: 600 }
  }
  g.drawImage(drawTitle(title, SIZE, moment), 0, 0)
}

const plain = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

export function AnimationsPanel({ filter = '', onFilter }: { filter?: string; onFilter?: (value: string) => void }) {
  const [leaving, setLeaving] = useState(false)
  const [entries] = useState(everything)
  const [chosenGroup, setChosenGroup] = useState(ALL)
  const selection = useStore((s) => s.selection)
  const items = useStore((s) => s.items)
  const clips = useStore((s) => s.clips)
  const chosen = [...clips, ...items].filter((c) => c.mediaId && selection.includes(c.id))
  const texts = chosen.filter((c) => c.title && !c.title.shape && !c.title.graphic)
  const shapes = chosen.filter((c) => c.title?.shape)
  // Una forma o una pieza no tiene letras: entra, sale y se repite entera, como un bloque.
  const blocks = chosen.filter((c) => c.title && (c.title.shape || c.title.graphic))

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
    const mode = leaving ? 'out' : 'in'
    const withTitle = [...texts, ...blocks]
    if (item.kind === 'letters') {
      if (withTitle.length) return withTitle.forEach((c) => commands.addAnimator(c.id, item.ref, mode))
      // Un texto nuevo de 3 s: el recorrido del selector cabe en él.
      const made = fromPreset(item.ref, 0, 3, mode)!
      return create(withAnimator(base, made))
    }
    const kind = item.kind === 'loop' ? 'animLoop' : leaving ? 'animOut' : 'animIn'
    // Cada una por su unidad: las letras por letras; las formas y piezas, enteras.
    const effect = (c: { title?: Title }) => (item.kind === 'loop' ? item.ref : motionId(item.ref, c.title?.shape || c.title?.graphic ? 'all' : 'char', 'forward'))
    if (withTitle.length) return withTitle.forEach((c) => commands.setAnimation(kind, effect(c), c.id))
    create({ ...base, [kind]: effect({}) })
  }

  const what = chosen.length === 1 ? 'la capa elegida' : `las ${chosen.length} capas elegidas`
  const wanted = plain(filter.trim())
  const shown = entries.filter((item) => !wanted || plain(`${item.name} ${item.group}`).includes(wanted))
  return (
    <>
      <ModuleHeader
        title="Animaciones"
        count={shown.length}
        search={filter}
        onSearch={(value) => onFilter?.(value)}
        searchPlaceholder={`Buscar entre ${entries.length.toLocaleString('es')} animaciones`}
        filterOptions={filterChoices(groupNames(entries))}
        filterValue={chosenGroup}
        onFilter={setChosenGroup}
        action={
          <div className="segmented" role="tablist" aria-label="Cuándo">
            <button role="tab" aria-selected={!leaving} aria-pressed={!leaving} onClick={() => setLeaving(false)}>
              Al entrar
            </button>
            <button role="tab" aria-selected={leaving} aria-pressed={leaving} onClick={() => setLeaving(true)}>
              Al salir
            </button>
          </div>
        }
      />
      <p className="note">
        {chosen.length
          ? `Clic: se aplica a ${what}.`
          : 'Elige una capa para animarla; sin nada elegido, las de texto y formas crean una.'}
      </p>
      <Catalog
        kind="animation"
        entries={shown}
        chosen={chosenGroup}
        onChosen={setChosenGroup}
        resetKey={`${filter}|${leaving ? 'out' : 'in'}`}
        render={(item) => (
          <Tile key={item.id} name={item.name} fav={['animation', item.id]} loop drag={dragOf(item, leaving)} onClick={() => apply(item)} paint={(g, seconds) => paint(g, item, leaving, seconds)} />
        )}
      />
      <p className="note">Ajustes, velocidad y orden: en la pestaña «Animar» de la capa.</p>
    </>
  )
}
