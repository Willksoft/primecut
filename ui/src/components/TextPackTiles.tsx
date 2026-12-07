/**
 * Las fichas de los estilos de varios textos y de los textos sacados de los proyectos: se ven con su letra, quietas o
 * en marcha, y un clic las pone en el cursor (los de dos textos, como dos capas).
 */
import { useEffect, useMemo, useState } from 'react'
import { sample, SIDE } from '../media/sample'
import { drawTitle, fontsReady } from '../media/titles'
import { loadFontsIn } from '../media/webfonts'
import type { ProjectText } from '../model/library'
import { CANVAS_BLEND } from '../model/blend'
import { myPackItems, type MyPack } from '../model/mylibrary'
import { packItems, type TextPack } from '../model/textpacks'
import type { Title } from '../model/title'
import { dropText, insertElement, player, projectCanvas } from '../store'
import { TEXT_DRAG } from './Timeline'
import { Tile } from './Tile'

const LENGTH = 3.2
const BACK = '#17171b'

/** Las letras de internet tienen que estar antes de dibujar: al llegar, la ficha se repinta. */
function useFonts(titles: Title[]): number {
  const [ready, setReady] = useState(0)
  const key = JSON.stringify(titles.map((t) => t.font))
  useEffect(() => {
    let alive = true
    void Promise.all([fontsReady, loadFontsIn(titles.map((t) => t.font))]).then(() => alive && setReady((n) => n + 1)).catch(() => {})
    return () => {
      alive = false
    }
  }, [key])
  return ready
}

/** Lo que se ve de varios textos puestos uno sobre otro, en un momento de su entrada. */
function paintAll(g: CanvasRenderingContext2D, titles: Title[], time: number, blend?: string): void {
  g.fillStyle = BACK
  g.fillRect(0, 0, SIDE, SIDE)
  // Con fusión, el texto se enseña sobre una foto para que se vea lo que hace.
  if (blend) g.drawImage(sample(0), 0, 0)
  g.save()
  if (blend) g.globalCompositeOperation = CANVAS_BLEND[blend] ?? 'source-over'
  for (const title of titles) g.drawImage(drawTitle(title, { width: SIDE, height: SIDE }, { time, length: LENGTH }), 0, 0)
  g.restore()
}

/** En una ficha cuadrada la letra se agranda un poco para que se lea. */
const bigger = (title: Title): Title => ({ ...title, size: Math.min(0.3, title.size * 1.25) })

export function PackTile({ pack, animated }: { pack: TextPack; animated: boolean }) {
  // La ficha es cuadrada; los medidos en 16:9 ya llenan su ancho y no se agrandan.
  const titles = useMemo(() => packItems(pack, animated, 1).items.map((i) => (pack.fit ? i.title! : bigger(i.title!))), [pack, animated])
  useFonts(titles)
  const layers = pack.parts.length === 1 ? 'Un texto con su acabado' : `${pack.parts.length} textos: salen como ${pack.parts.length} capas`
  return (
    <Tile
      name={pack.name}
      loop={animated}
      rest={LENGTH / 2}
      hint={animated ? `${layers}, y entran animados` : layers}
      onClick={() => {
        const size = projectCanvas()
        void insertElement(packItems(pack, animated, size.width / size.height))
      }}
      paint={(g, seconds) => paintAll(g, titles, animated ? seconds % (LENGTH + 0.4) : LENGTH / 2)}
    />
  )
}

/** Un estilo de varios textos guardado por la persona o por su IA. */
export function MyPackTile({ pack }: { pack: MyPack }) {
  const made = useMemo(() => myPackItems(pack), [pack])
  const titles = useMemo(() => made.items.map((i) => bigger(i.title!)), [made])
  const span = Math.max(...pack.parts.map((p) => p.at + p.length))
  useFonts(titles)
  return (
    <Tile
      name={pack.name}
      loop={pack.animated}
      rest={Math.min(span, LENGTH) / 2}
      hint="Estilo propio: cada texto sale en su capa"
      onClick={() => void insertElement(made)}
      paint={(g, seconds) => paintAll(g, titles, pack.animated ? seconds % (span + 0.4) : Math.min(span, LENGTH) / 2)}
    />
  )
}

/** Un texto de un proyecto: con su movimiento o, si no, quieto. */
export function ProjectTextTile({ text, animated }: { text: ProjectText; animated: boolean }) {
  const title = useMemo<Title>(() => ({ ...text.title, size: Math.min(0.2, 1.5 / Math.max(6, text.title.text.length)) }), [text])
  useFonts([title])
  return (
    <Tile
      name={text.name}
      loop={animated}
      rest={1.4}
      drag={[TEXT_DRAG, JSON.stringify({ shape: text.title, ...(text.blend ? { blend: text.blend } : {}) })]}
      onClick={() => dropText({ shape: text.title, ...(text.blend ? { blend: text.blend } : {}) }, player.time, 0)}
      paint={(g, seconds) => paintAll(g, [title], animated ? seconds % 2.5 : 1.4, text.blend)}
    />
  )
}
