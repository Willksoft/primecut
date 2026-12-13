import { Brackets, Plus, Replace, X } from '../icons'
import { lazy, Suspense, useEffect, useState } from 'react'
import { commands } from '../commands'
import { player, relocate, useStore } from '../store'
import { clock } from './format'
import { previewAsset } from '../media/preview'
import { ListenButton } from './ListenButton'
import { MEDIA_DRAG } from './Timeline'
import { codecName, isMatte, MediaPanel, Poster } from './MediaPanel'
import { LoadGuard } from './LoadGuard'
import { DockPlace } from './Dock'

// Cada módulo se trae la primera vez que se abre: el arranque solo necesita «Medios».
const EffectsPanel = lazy(() => import('./Panels').then((m) => ({ default: m.EffectsPanel })))
const LutsPanel = lazy(() => import('./Panels').then((m) => ({ default: m.LutsPanel })))
const TextPanel = lazy(() => import('./TextPanel').then((m) => ({ default: m.TextPanel })))
const TransitionsPanel = lazy(() => import('./Panels').then((m) => ({ default: m.TransitionsPanel })))
const GraphicsPanel = lazy(() => import('./GraphicsPanel').then((m) => ({ default: m.GraphicsPanel })))
const ShapesPanel = lazy(() => import('./ShapesPanel').then((m) => ({ default: m.ShapesPanel })))
const MaterialsPanel = lazy(() => import('./MaterialsPanel').then((m) => ({ default: m.MaterialsPanel })))
const AnimationsPanel = lazy(() => import('./AnimationsPanel').then((m) => ({ default: m.AnimationsPanel })))
const PluginsPanel = lazy(() => import('./PluginsPanel').then((m) => ({ default: m.PluginsPanel })))
const CamerasPanel = lazy(() => import('./CamerasPanel').then((m) => ({ default: m.CamerasPanel })))
const SoundGrid = lazy(() => import('./SoundGrid').then((m) => ({ default: m.SoundGrid })))
const ProjectsPanel = lazy(() => import('./ProjectsPanel').then((m) => ({ default: m.ProjectsPanel })))
const CaptionsPanel = lazy(() => import('./CaptionsPanel').then((m) => ({ default: m.CaptionsPanel })))
const CodePanel = lazy(() => import('./CodePanel').then((m) => ({ default: m.CodePanel })))

const SECTION_LOADS: Record<string, () => Promise<unknown>> = {
    text: () => import('./TextPanel'),
    transitions: () => import('./Panels'),
    effects: () => import('./Panels'),
    filters: () => import('./Panels'),
    captions: () => import('./CaptionsPanel'),
    shapes: () => import('./ShapesPanel'),
    materials: () => import('./MaterialsPanel'),
    animations: () => import('./AnimationsPanel'),
    plugins: () => import('./PluginsPanel'),
    cameras: () => import('./CamerasPanel'),
    graphics: () => import('./GraphicsPanel'),
    templates: () => import('./ProjectsPanel'),
    audio: () => import('./SoundGrid'),
    code: () => import('./CodePanel'),
}

/** Trae el módulo de una sección (lo usan la interfaz y las pruebas). */
export const loadSection = (section: string): Promise<unknown> | undefined => SECTION_LOADS[section]?.()

/** Adelanta el módulo al pasar por encima: al pulsarlo ya está, sin espera. */
export function prefetchSection(section: string): void {
  void loadSection(section)?.catch(() => undefined)
}

const TITLES = { media: 'Medios', audio: 'Audio', text: 'Texto', captions: 'Subtítulos', transitions: 'Transiciones', effects: 'Efectos', shapes: 'Formas', materials: 'Materiales', animations: 'Animaciones', plugins: 'Plugins', cameras: 'Cámaras', graphics: 'Gráficos', filters: 'LUTs', templates: 'Plantillas', code: 'Código' }

/** El panel de la izquierda: los archivos o lo que se pueda añadir. */
export function Library() {
  const section = useStore((s) => s.section)
  const order = useStore((s) => s.order)
  const media = useStore((s) => s.media)
  const active = useStore((s) => s.activeMedia)
  const selected = useStore((s) => s.selection.length === 1)
  const [filter, setFilter] = useState('')
  const [dock, setDock] = useState<HTMLElement | null>(null)

  // Lo escrito para un panel no sirve en otro.
  useEffect(() => setFilter(''), [section])

  const audio = section === 'audio'
  const wanted = filter.trim().toLowerCase()
  const visible = order.filter(
    // Los recortes de «Quitar fondo» son del clip que los usa: no salen en la biblioteca.
    (id) => audio && !isMatte(media[id].info.name) && media[id].info.name.toLowerCase().includes(wanted) && media[id].info.audioOnly,
  )

  const list = (
    <ul className="sound-list" hidden={!audio}>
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
      <DockPlace.Provider value={dock}>
      {section === 'media' ? (
        <MediaPanel />
      ) : (
        <LoadGuard resetKey={section}>
        <Suspense fallback={null}>
          {section === 'text' && <TextPanel filter={filter} onFilter={setFilter} />}
          {section === 'captions' && <CaptionsPanel filter={filter} onFilter={setFilter} />}
          {section === 'transitions' && <TransitionsPanel filter={filter} onFilter={setFilter} />}
          {section === 'effects' && <EffectsPanel filter={filter} onFilter={setFilter} />}
          {section === 'shapes' && <ShapesPanel filter={filter} onFilter={setFilter} />}
          {section === 'materials' && <MaterialsPanel filter={filter} onFilter={setFilter} />}
          {section === 'animations' && <AnimationsPanel filter={filter} onFilter={setFilter} />}
          {section === 'plugins' && <PluginsPanel filter={filter} onFilter={setFilter} />}
          {section === 'cameras' && <CamerasPanel filter={filter} onFilter={setFilter} />}
          {section === 'graphics' && <GraphicsPanel filter={filter} onFilter={setFilter} />}
          {section === 'filters' && <LutsPanel filter={filter} onFilter={setFilter} />}
          {section === 'templates' && <ProjectsPanel filter={filter} onFilter={setFilter} />}
          {section === 'code' && <CodePanel />}
          {audio && <SoundGrid filter={filter} onFilter={setFilter} project={list} projectCount={visible.length} />}
        </Suspense>
        </LoadGuard>
      )}
      </DockPlace.Provider>
      <div className="library-dock" ref={setDock} />
    </aside>
  )
}
