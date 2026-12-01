/** Todo lo que traen los proyectos, para ponerlo suelto: fondos, partes de interfaz y textos. */
import { useState } from 'react'
import { SIDE } from '../media/sample'
import { drawTitle } from '../media/titles'
import { fullPose } from '../model/channels'
import { titleAt } from '../model/fxanim'
import { projectLibrary, type ProjectElement, type ProjectText } from '../model/library'
import { dropText, insertElement, player } from '../store'
import { TEXT_DRAG } from './Timeline'
import { Catalog } from './Catalog'
import { Tile } from './Tile'

const FRAMES = { '16:9': [384, 216], '9:16': [216, 384], '4:5': [256, 320] } as const

/** El cuadro entero en ese instante, transparente donde no hay nada. */
function frame(element: ProjectElement, time: number): OffscreenCanvas {
  const [width, height] = FRAMES[element.ratio]
  const canvas = new OffscreenCanvas(width, height)
  const g = canvas.getContext('2d')!
  for (const item of [...element.items].sort((a, b) => a.lane - b.lane)) {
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
      drag={[TEXT_DRAG, JSON.stringify({ shape: text.title })]}
      onClick={() => dropText({ shape: text.title }, player.time, 0)}
      paint={(g, time) => {
        const still = drawTitle(shown, { width: SIDE, height: SIDE }, { time: 1.4, length: 3 })
        g.fillStyle = behind(still) === LIGHT ? LIGHT : '#17171b'
        g.fillRect(0, 0, SIDE, SIDE)
        g.drawImage(drawTitle(shown, { width: SIDE, height: SIDE }, { time: time % 2.5, length: 3 }), 0, 0)
      }}
    />
  )
}

type Entry = { id: string; group: string } & ({ element: ProjectElement } | { text: ProjectText })

export function ProjectLibraryPanel() {
  // Calcularlo recorre todos los proyectos: se hace una vez, al abrir.
  const [entries] = useState<Entry[]>(() => {
    const { elements, texts } = projectLibrary()
    const order = ['Fondos', 'Interfaz', 'Textos']
    return [
      ...[...elements].sort((a, b) => order.indexOf(a.group) - order.indexOf(b.group)).map((element) => ({ id: element.id, group: element.group, element })),
      ...texts.map((text) => ({ id: text.id, group: 'Estilos de texto', text })),
    ]
  })
  return (
    <>
      <p className="note">Las partes de cada proyecto listo, sueltas. Un clic las pone en el cursor con sus capas, para cambiar textos y colores.</p>
      <Catalog
        kind="project-element"
        entries={entries}
        render={(entry) => ('element' in entry ? <ElementTile key={entry.id} element={entry.element} /> : <TextTile key={entry.id} text={entry.text} />)}
      />
    </>
  )
}
