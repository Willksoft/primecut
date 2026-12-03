/** Lo que has armado tú: ponerlo, borrarlo y pasarlo a otro equipo. */
import { Download, Trash2, Upload } from 'lucide-react'
import { useRef } from 'react'
import { Pager, TILE_PAGE, usePager } from './Pager'
import { drawTitle } from '../media/titles'
import { SIDE } from '../media/sample'
import { importElements, removeElement, useMyElements, type MyElement } from '../myElements'
import { platform, hosted } from '../platform'
import { insertElement, notify } from '../store'
import { Tile } from './Tile'

function paint(element: MyElement) {
  const span = Math.max(...element.items.map((i) => i.at + i.to - i.from))
  return (g: CanvasRenderingContext2D, time: number) => {
    g.fillStyle = '#16161a'
    g.fillRect(0, 0, SIDE, SIDE)
    const now = time % (span + 0.5)
    for (const item of [...element.items].sort((a, b) => a.lane - b.lane)) {
      const long = item.to - item.from
      if (!item.title || now < item.at || now >= item.at + long) continue
      g.drawImage(drawTitle(item.title, { width: SIDE, height: SIDE }, { time: now - item.at, length: long }), 0, 0, SIDE, SIDE)
    }
  }
}

async function exportAll(list: MyElement[]): Promise<void> {
  const text = JSON.stringify(list)
  try {
    if (hosted) {
      const name = await platform.saveText('Mis elementos.json', text)
      if (name) notify(`Guardado: ${name}`, { kind: 'success' })
      return
    }
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
    link.download = 'Mis elementos.json'
    link.click()
  } catch (e) {
    notify((e as Error).message, { kind: 'error' })
  }
}

function pickFile(): void {
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = '.json,application/json'
  input.onchange = async () => {
    try {
      const count = importElements(await input.files![0].text())
      notify(count ? `${count} elementos añadidos.` : 'Ese archivo no trae elementos.', { kind: count ? 'success' : 'error' })
    } catch {
      notify('No se pudo leer ese archivo.', { kind: 'error' })
    }
  }
  input.click()
}

export function MyElementsPanel({ search = '' }: { search?: string }) {
  const mine = useMyElements((s) => s.list)
  const wanted = search.trim().toLowerCase()
  const list = mine.filter((element) => !wanted || element.name.toLowerCase().includes(wanted))
  const top = useRef<HTMLDivElement>(null)
  const pager = usePager(list.length, TILE_PAGE, `${mine.length}|${search}`, top)
  return (
    <>
      <p className="note">
        Arma algo desde cero con formas (relleno de esfera, mármol, cristal o líneas libres), textos, iconos y fotogramas clave; elige esas capas en las
        pistas y pulsa «Guardar como elemento».
      </p>
      <div className="ready-actions">
        <button className="secondary" onClick={pickFile}>
          <Upload size={14} /> Traer de un archivo
        </button>
        <button className="secondary" disabled={!mine.length} onClick={() => void exportAll(mine)}>
          <Download size={14} /> Guardar en un archivo
        </button>
      </div>
      <div ref={top}>
        <div className="fx-grid">
          {list.slice(pager.from, pager.to).map((element) => (
            <div key={element.name} className="my-element">
              <Tile name={element.name} loop rest={1.5} onClick={() => void insertElement(element)} paint={paint(element)} />
              <button className="icon" aria-label={`Borrar ${element.name}`} title="Borrar" onClick={() => removeElement(element.name)}>
                <Trash2 size={13} />
              </button>
            </div>
          ))}
        </div>
        <Pager page={pager.page} pages={pager.pages} onPage={pager.go} />
      </div>
    </>
  )
}
