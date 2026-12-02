import { Brackets, Music, Plus, Replace, Search, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { commands } from '../commands'
import { onThumbnail, thumbnails } from '../media/shared'
import { collectProject, connectMedia, player, relocate, useStore, type Media } from '../store'
import { clock } from './format'
import { AudioActions, EffectsPanel, LutsPanel, TextPanel, TransitionsPanel } from './Panels'
import { previewAsset } from '../media/preview'
import { ListenButton } from './ListenButton'
import { GraphicsPanel } from './GraphicsPanel'
import { ShapesPanel } from './ShapesPanel'
import { MaterialsPanel } from './MaterialsPanel'
import { AnimationsPanel } from './AnimationsPanel'
import { CamerasPanel } from './CamerasPanel'
import { SoundGrid } from './SoundGrid'
import { ProjectsPanel } from './ProjectsPanel'
import { CaptionsPanel } from './CaptionsPanel'
import { MEDIA_DRAG } from './Timeline'

const codecName = (codec: string) =>
  ({ h264: 'H.264', avc1: 'H.264', hevc: 'HEVC', hvc1: 'HEVC', vp9: 'VP9', av1: 'AV1', mp4a: 'AAC' })[codec] ??
  codec.toUpperCase()

/**
 * Miniatura que se puede "ojear": al pasar el ratón por encima recorre el video
 * sin abrirlo, como el navegador de Final Cut.
 */
function Poster({ media }: { media: Media }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [hover, setHover] = useState<number | null>(null)
  const { asset, peaks, info } = media

  useEffect(() => {
    const canvas = ref.current!
    const g = canvas.getContext('2d')!
    const draw = () => {
      if (asset && (asset.media.videoConfig || asset.image)) {
        const bitmap = thumbnails.get(asset, (hover ?? 0) * asset.media.duration)
        if (!bitmap) return
        const scale = Math.max(canvas.width / bitmap.width, canvas.height / bitmap.height)
        const w = bitmap.width * scale
        const h = bitmap.height * scale
        g.drawImage(bitmap, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h)
      } else if (info.audioOnly && peaks) {
        g.fillStyle = '#14301f'
        g.fillRect(0, 0, canvas.width, canvas.height)
        g.fillStyle = '#6fdc9a'
        for (let x = 0; x < canvas.width; x += 3) {
          const from = Math.floor((x / canvas.width) * peaks.length)
          const to = Math.floor(((x + 3) / canvas.width) * peaks.length)
          let peak = 0
          for (let i = from; i < to; i++) if (peaks[i] > peak) peak = peaks[i]
          const bar = Math.max(1, (peak / 255) * canvas.height * 0.8)
          g.fillRect(x, (canvas.height - bar) / 2, 2, bar)
        }
      }
    }
    draw()
    return onThumbnail(draw)
  }, [asset, peaks, hover, info.audioOnly])

  return (
    <div
      className="poster"
      onPointerMove={(e) => {
        const box = e.currentTarget.getBoundingClientRect()
        // En 24 pasos: suficiente para ojear sin decodificar de más.
        setHover(Math.round(((e.clientX - box.left) / box.width) * 24) / 24)
      }}
      onPointerLeave={() => setHover(null)}
    >
      <canvas ref={ref} width={256} height={144} aria-hidden />
      {info.audioOnly && <Music size={14} className="kind" />}
      {hover !== null && !info.audioOnly && !info.image && <i style={{ left: `${hover * 100}%` }} />}
      <b>{info.missing ? '?' : info.image ? 'Foto' : clock(info.duration)}</b>
    </div>
  )
}

const TITLES = { media: 'Medios', audio: 'Audio', text: 'Texto', captions: 'Subtítulos', transitions: 'Transiciones', effects: 'Efectos', shapes: 'Formas', materials: 'Materiales', animations: 'Animaciones', cameras: 'Cámaras', graphics: 'Gráficos', filters: 'LUTs', templates: 'Proyectos' }

/** El video en gris que deja «Quitar fondo»: «nombre - fondo 0123456789.mp4». */
const isMatte = (name: string) => / - fondo [0-9a-f]{10}\.(mp4|png)$/i.test(name)

/** El panel de la izquierda: los archivos o lo que se pueda añadir. */
export function Library() {
  const section = useStore((s) => s.section)
  const order = useStore((s) => s.order)
  const media = useStore((s) => s.media)
  const active = useStore((s) => s.activeMedia)
  const selected = useStore((s) => s.selection.length === 1)
  const [filter, setFilter] = useState('')

  // Lo escrito para un panel no sirve en otro.
  useEffect(() => setFilter(''), [section])

  if (!order.length && section === 'media') return null
  const files = section === 'media' || section === 'audio'
  const searchable = files || section === 'transitions' || section === 'effects' || section === 'cameras' || section === 'filters'
  const wanted = filter.trim().toLowerCase()
  const visible = order.filter(
    // Los recortes de «Quitar fondo» son del clip que los usa: no salen en la biblioteca.
    (id) => !isMatte(media[id].info.name) && media[id].info.name.toLowerCase().includes(wanted) && (section === 'media' || media[id].info.audioOnly),
  )

  const list = (
    <ul hidden={!files}>
      {visible.map((id) => {
        const item = media[id]
        const { info, asset, error } = item
        return (
          <li
            key={id}
            className={active === id ? 'active' : undefined}
            draggable={Boolean(asset)}
            tabIndex={0}
            title={
              info.missing
                ? `No se encuentra ${info.path}`
                : `${info.name}\n${info.audioOnly ? 'Audio' : `${info.width}×${info.height}`} · ${info.image ? 'Foto' : codecName(info.codec)}`
            }
            onDragStart={(e) => {
              e.dataTransfer.setData(MEDIA_DRAG, id)
              e.dataTransfer.effectAllowed = 'copy'
              player.pause()
            }}
            onPointerDown={() => useStore.setState({ activeMedia: id })}
            onFocus={() => useStore.setState({ activeMedia: id })}
            onDoubleClick={() => commands.append(id)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commands.append(id)
              else if (e.key === 'Delete') commands.removeMedia(id)
              else return
              // Que Supr no borre además clips del timeline.
              e.preventDefault()
              e.stopPropagation()
            }}
          >
            <Poster media={item} />
            {info.audioOnly && asset && <ListenButton id={id} name={info.name} className="listen" listen={() => previewAsset(id, asset)} />}
            <span className="name">{info.name}</span>
            {info.missing ? (
              <>
                <span className="error">No se encuentra</span>
                <button className="locate" onClick={() => void relocate(id)}>
                  Localizar…
                </button>
              </>
            ) : error ? (
              <span className="error">{error}</span>
            ) : info.preparing !== null ? (
              <>
                <span className="detail">
                  {asset ? 'Optimizando' : 'Preparando'} {Math.round(info.preparing * 100)} %
                </span>
                <progress value={info.preparing} max={1} />
              </>
            ) : item.marks ? (
              <span className="detail">
                Marcado {clock(item.marks[0])}–{clock(item.marks[1])}
              </span>
            ) : null}
            <div className="tile-actions">
              {!info.image && (
                <button disabled={!asset} onClick={() => commands.review(id)} title="Revisar y marcar entrada y salida" aria-label={`Revisar ${info.name}`}>
                  <Brackets size={13} />
                </button>
              )}
              {selected && (
                <button
                  disabled={!asset}
                  onClick={() => {
                    useStore.setState({ activeMedia: id })
                    commands.replace()
                  }}
                  title="Poner en el sitio del clip elegido (R)"
                  aria-label={`Reemplazar por ${info.name}`}
                >
                  <Replace size={13} />
                </button>
              )}
              <button
                disabled={!asset}
                onClick={() => commands.append(id)}
                title={info.audioOnly ? 'Conectar como música en el cursor' : 'Añadir al final (doble clic)'}
                aria-label={`Añadir ${info.name}`}
              >
                <Plus size={13} />
              </button>
              {!info.audioOnly && (
                <button disabled={!asset} onClick={() => connectMedia(id)} title="Conectar como B-roll en el cursor (C)">
                  B
                </button>
              )}
              <button onClick={() => commands.removeMedia(id)} title="Quitar de la biblioteca" aria-label={`Quitar ${info.name}`}>
                <X size={13} />
              </button>
            </div>
          </li>
        )
      })}
    </ul>
  )

  return (
    <aside className="library" aria-label={TITLES[section]}>
      <div className="library-head">
        <h2>{TITLES[section]}</h2>
        {searchable && (
          <label className="search">
            <Search size={13} />
            <input type="search" value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Buscar" aria-label={section === 'audio' ? 'Buscar sonidos' : files ? 'Buscar medios' : `Buscar en ${TITLES[section]}`} />
          </label>
        )}
      </div>
      {section === 'audio' && <AudioActions />}
      {section === 'text' && <TextPanel />}
      {section === 'captions' && <CaptionsPanel />}
      {section === 'transitions' && <TransitionsPanel filter={filter} />}
      {section === 'effects' && <EffectsPanel filter={filter} />}
      {section === 'shapes' && <ShapesPanel />}
      {section === 'materials' && <MaterialsPanel />}
      {section === 'animations' && <AnimationsPanel />}
      {section === 'cameras' && <CamerasPanel filter={filter} />}
      {section === 'graphics' && <GraphicsPanel />}
      {section === 'filters' && <LutsPanel filter={filter} />}
      {section === 'templates' && <ProjectsPanel />}
      {section === 'media' && visible.length > 0 && (
        <button className="secondary" onClick={() => void collectProject()} title="Copia el proyecto y todos sus archivos a una carpeta">
          Reunir proyecto en una carpeta…
        </button>
      )}
      {section === 'audio' ? <SoundGrid filter={filter} project={list} projectCount={visible.length} /> : list}
    </aside>
  )
}
