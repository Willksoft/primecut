/** Todo lo que traen los proyectos, para ponerlo suelto: fondos, partes de interfaz y textos. */
import { useMemo } from 'react'
import { sample, SIDE } from '../media/sample'
import { drawTitle } from '../media/titles'
import { CANVAS_BLEND } from '../model/blend'
import { fullPose } from '../model/channels'
import { ADJUSTMENT } from '../model/fx'
import { fxAt, titleAt, trackValue } from '../model/fxanim'
import { projectLibrary, type ProjectElement, type ProjectText } from '../model/library'
import { useMyLibrary } from '../myLibrary'
import { dropText, insertElement, player } from '../store'
import { TEXT_DRAG } from './Timeline'
import { Catalog } from './Catalog'
import { Tile } from './Tile'
import { useReady } from '../useReady'

const FRAMES = { '16:9': [384, 216], '9:16': [216, 384], '4:5': [256, 320] } as const

/** El cuadro entero en ese instante, transparente donde no hay nada. */
function frame(element: ProjectElement, time: number): OffscreenCanvas {
  const [width, height] = FRAMES[element.ratio]
  const canvas = new OffscreenCanvas(width, height)
  const g = canvas.getContext('2d')!
  for (const item of [...element.items].sort((a, b) => a.lane - b.lane)) {
    // Las capas de ajuste no dibujan nada por sí solas: sus efectos se ven en las transiciones (ver `transitionPicture`).
    if (!item.title) continue
    const long = item.to - item.from
    if (time < item.at || time >= item.at + long) continue
    const inside = time - item.at
    const shown = titleAt(item.title!, inside)
    const title = item.mask ? { ...shown, clipMask: { mask: item.mask } } : shown
    const pose = fullPose(item, inside)
    const [x, y] = [title.x * width, title.y * height]
    g.save()
    g.globalAlpha = pose.opacity
    g.translate(x + pose.x * width, y + pose.y * height)
    g.rotate((pose.rotate * Math.PI) / 180)
    g.scale(pose.zoom * pose.scaleX, pose.zoom * pose.scaleY)
    g.drawImage(drawTitle(title, { width, height }, { time: inside, length: long }), -x, -y, width, height)
    g.restore()
  }
  return canvas
}

const LIGHT = '#e9eaee'
const DIM = '#26262c'

/** Lo oscuro se enseña sobre claro: si no, la ficha parece vacía. */
function behind(canvas: OffscreenCanvas): string {
  const data = canvas.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, canvas.width, canvas.height).data
  let [sum, count] = [0, 0]
  for (let i = 0; i < data.length; i += 32)
    if (data[i + 3] > 60) {
      sum += data[i] * 0.3 + data[i + 1] * 0.59 + data[i + 2] * 0.11
      count++
    }
  return count && sum / count < 80 ? LIGHT : DIM
}

/** La parte del cuadro donde hay algo, para que lo pequeño se vea en la ficha. */
function bounds(canvas: OffscreenCanvas): [number, number, number, number] {
  const { width, height } = canvas
  const data = canvas.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, width, height).data
  let [left, top, right, bottom] = [width, height, 0, 0]
  for (let y = 0; y < height; y += 2)
    for (let x = 0; x < width; x += 2)
      if (data[(y * width + x) * 4 + 3] > 20) {
        left = Math.min(left, x)
        right = Math.max(right, x)
        top = Math.min(top, y)
        bottom = Math.max(bottom, y)
      }
  if (right <= left) return [0, 0, width, height]
  const side = Math.max(right - left, bottom - top) * 1.08 + 8
  return [(left + right) / 2 - side / 2, (top + bottom) / 2 - side / 2, side, side]
}

const looks = new Map<string, { crop: [number, number, number, number]; back: string }>()

/**
 * La muestra de una transición: una foto a la que se le aplica lo que hacen sus capas de ajuste (desenfoque, brillo y zoom)
 * y su velo, en ese instante. Es una aproximación: sirve para ver cómo es, no para medirla.
 */
function transitionPicture(g: CanvasRenderingContext2D, element: ProjectElement, time: number): void {
  let blur = 0
  let bright = 0
  let zoom = 1
  let veil = 0
  for (const item of element.items) {
    const inside = time - item.at
    if (inside < 0 || inside > item.to - item.from) continue
    if (item.mediaId === ADJUSTMENT) {
      const fx = fxAt(item.fx, item.fxKeys, inside)
      blur += fx?.blur ?? 0
      bright += fx?.brightness ?? 0
      for (const e of item.effects ?? []) {
        const amount = e.amountKeys ? trackValue(e.amountKeys, inside) : e.amount
        if (e.id === 'a-dolly') {
          zoom += 0.1 * amount
          blur += 0.02 * amount
        } else if (e.id === 'a-zoomblur') blur += 0.03 * amount
        else if (e.id === 'a-moved' || e.id === 'a-spinblur') blur += 0.02 * amount
      }
    } else if (item.title?.shape) veil = Math.max(veil, fullPose(item, inside).opacity)
  }
  g.save()
  g.filter = `blur(${(blur * SIDE * 1.6).toFixed(2)}px) brightness(${1 + bright * 1.6})`
  g.translate(SIDE / 2, SIDE / 2)
  g.scale(zoom, zoom)
  g.drawImage(sample(0), -SIDE / 2, -SIDE / 2)
  g.restore()
  if (veil > 0) {
    g.fillStyle = `rgba(255,255,255,${Math.min(1, veil)})`
    g.fillRect(0, 0, SIDE, SIDE)
  }
}

function ElementTile({ element }: { element: ProjectElement }) {
  const span = Math.max(...element.items.map((i) => i.at + i.to - i.from))
  // Quieto, se enseña cuando ya han entrado sus capas.
  const last = Math.max(...element.items.map((i) => i.at))
  const rest = Math.max(0, Math.min(span - 0.03, Math.max(last + 0.05, Math.min(span * 0.55, last + 0.9))))
  return (
    <Tile
      name={`${element.name} · ${element.project}`}
      loop
      rest={rest}
      onClick={() => void insertElement({ name: element.name, items: element.items })}
      paint={(g, time) => {
        if (element.group === 'Transiciones') return transitionPicture(g, element, time % (span + 0.4))
        let look = looks.get(element.id)
        if (!look) {
          const still = frame(element, rest)
          looks.set(element.id, (look = { crop: element.group === 'Fondos' ? [0, 0, ...FRAMES[element.ratio]] : bounds(still), back: behind(still) }))
        }
        g.fillStyle = look.back
        g.fillRect(0, 0, SIDE, SIDE)
        g.drawImage(frame(element, time % (span + 0.5)), ...look.crop, 0, 0, SIDE, SIDE)
      }}
    />
  )
}

function TextTile({ text }: { text: ProjectText }) {
  // En la ficha la letra se agranda para que se lea.
  const shown = { ...text.title, size: Math.min(0.2, 1.5 / Math.max(6, text.title.text.length)) }
  return (
    <Tile
      name={text.name}
      loop
      rest={1.4}
      drag={[TEXT_DRAG, JSON.stringify({ shape: text.title, ...(text.blend ? { blend: text.blend } : {}) })]}
      onClick={() => dropText({ shape: text.title, ...(text.blend ? { blend: text.blend } : {}) }, player.time, 0)}
      paint={(g, time) => {
        const still = drawTitle(shown, { width: SIDE, height: SIDE }, { time: 1.4, length: 3 })
        g.fillStyle = behind(still) === LIGHT ? LIGHT : '#17171b'
        g.fillRect(0, 0, SIDE, SIDE)
        // Con fusión, se enseña sobre una foto: sobre un fondo liso no se vería lo que hace.
        if (text.blend) g.drawImage(sample(0), 0, 0)
        g.save()
        if (text.blend) g.globalCompositeOperation = CANVAS_BLEND[text.blend] ?? 'source-over'
        g.drawImage(drawTitle(shown, { width: SIDE, height: SIDE }, { time: time % 2.5, length: 3 }), 0, 0)
        g.restore()
      }}
    />
  )
}

type Entry = { id: string; group: string } & ({ element: ProjectElement } | { text: ProjectText })

export function ProjectLibraryPanel({ search = '' }: { search?: string }) {
  // Calcularlo recorre todos los proyectos: se hace una vez al abrir y otra si cambia lo propio.
  const mineElements = useMyLibrary((s) => s.elementos)
  const ready = useReady()
  const all = useMemo<Entry[]>(() => {
    const { elements, texts } = projectLibrary()
    const order = ['Transiciones', 'Fondos', 'Interfaz', 'Textos']
    return [
      ...[...elements].sort((a, b) => order.indexOf(a.group) - order.indexOf(b.group)).map((element) => ({ id: element.id, group: element.group, element })),
      ...texts.map((text) => ({ id: text.id, group: 'Estilos de texto', text })),
    ]
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mineElements, ready])
  const wanted = search.trim().toLowerCase()
  const entries = wanted
    ? all.filter((entry) => ('element' in entry ? entry.element.name : entry.text.name).toLowerCase().includes(wanted) || entry.group.toLowerCase().includes(wanted))
    : all
  return (
    <>
      <p className="note">Las partes de cada plantilla, sueltas. Un clic las pone en el cursor con sus capas, para cambiar textos y colores.</p>
      <Catalog
        kind="project-element"
        entries={entries}
        resetKey={search}
        render={(entry) => ('element' in entry ? <ElementTile key={entry.id} element={entry.element} /> : <TextTile key={entry.id} text={entry.text} />)}
      />
    </>
  )
}
