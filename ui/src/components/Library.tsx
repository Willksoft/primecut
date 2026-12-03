import { Brackets, Plus, Replace, Search, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { commands } from '../commands'
import { player, relocate, useStore } from '../store'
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
import { codecName, isMatte, MediaPanel, Poster } from './MediaPanel'

const TITLES = { media: 'Medios', audio: 'Audio', text: 'Texto', captions: 'Subtítulos', transitions: 'Transiciones', effects: 'Efectos', shapes: 'Formas', materials: 'Materiales', animations: 'Animaciones', cameras: 'Cámaras', graphics: 'Gráficos', filters: 'LUTs', templates: 'Proyectos' }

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
  const audio = section === 'audio'
  const searchable = audio || section === 'transitions' || section === 'effects' || section === 'cameras' || section === 'filters'
  const wanted = filter.trim().toLowerCase()
  const visible = order.filter(
    // Los recortes de «Quitar fondo» son del clip que los usa: no salen en la biblioteca.
    (id) => audio && !isMatte(media[id].info.name) && media[id].info.name.toLowerCase().includes(wanted) && media[id].info.audioOnly,
  )

  const list = (
    <ul hidden={!audio}>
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
      {section === 'media' ? (
        <MediaPanel />
      ) : (
        <>
          <div className="library-head">
            <h2>{TITLES[section]}</h2>
            {searchable && (
              <label className="search">
                <Search size={13} />
                <input type="search" value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Buscar" aria-label={audio ? 'Buscar sonidos' : `Buscar en ${TITLES[section]}`} />
              </label>
            )}
          </div>
          {audio && <AudioActions />}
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
          {audio ? <SoundGrid filter={filter} project={list} projectCount={visible.length} /> : list}
        </>
      )}
    </aside>
  )
}
