import { ArrowLeftRight, Blend, LayoutTemplate, Shapes, Blocks, Film, FilePlus2, House, Music, Pencil, Save, Settings, Share, Type } from 'lucide-react'
import { useEffect, useRef, type CSSProperties } from 'react'
import { commands } from './commands'
import { ConfirmDialog } from './components/ConfirmDialog'
import { ExportDialog } from './components/ExportDialog'
import { MotionBuilder } from './components/MotionBuilder'
import { WordCutDialog } from './components/WordCutDialog'
import { SpeakDialog } from './components/SpeakDialog'
import { PhotoEditor } from './components/Photos'
import { Home } from './components/Home'
import { Splitter } from './components/Splitter'
import { NameDialog } from './components/NameDialog'
import { Inspector } from './components/Inspector'
import { Library } from './components/Library'
import { SettingsDialog } from './components/SettingsDialog'
import { SilenceDialog } from './components/SilenceDialog'
import { MarkerDialog } from './components/MarkerDialog'
import { SourceViewer } from './components/SourceViewer'
import { SubtitlesDialog } from './components/SubtitlesDialog'
import { Timeline } from './components/Timeline'
import { Toaster } from './components/Toaster'
import { Toolbar } from './components/Toolbar'
import { Viewer } from './components/Viewer'
import { platform } from './platform'
import { useLayout } from './layout'
import { handleKey, useHint } from './shortcuts'
import { useStore } from './store'

/** El icono de efectos: las dos letras de siempre. */
const Fx = () => (
  <span className="fx-icon" aria-hidden>
    FX
  </span>
)

/** Lo que se puede añadir, junto a los botones de archivo. */
const SECTIONS = [
  ['media', 'Medios', Film],
  ['audio', 'Audio', Music],
  ['text', 'Texto', Type],
  ['transitions', 'Transiciones', ArrowLeftRight],
  ['effects', 'Efectos', Fx],
  ['shapes', 'Formas', Shapes],
  ['graphics', 'Gráficos', Blocks],
  ['filters', 'LUTs', Blend],
  ['templates', 'Proyectos', LayoutTemplate],
] as const

export function App() {
  const help = useRef<HTMLDialogElement>(null)
  const dialog = useStore((s) => s.dialog)
  const source = useStore((s) => s.source)
  const home = useStore((s) => s.screen === 'home')
  const library = useLayout((s) => s.library)
  const inspector = useLayout((s) => s.inspector)
  const hasLibrary = useStore((s) => s.order.length > 0 || s.section !== 'media')
  const hasInspector = useStore((s) => s.selection.length > 0)
  // Solo los tamaños elegidos; los demás los decide la hoja de estilos.
  const sizes = {
    ...(library ? { '--library': `${library}px` } : {}),
    ...(inspector ? { '--inspector': `${inspector}px` } : {}),
  } as CSSProperties

  useEffect(() => {
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [])

  return (
    <div
      className="app"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault()
        if (!home && e.dataTransfer.files.length) platform.drop(e.dataTransfer.files)
      }}
    >
      {home && <Home />}
      {/* El editor sigue montado (oculto): el visor y el timeline conservan su estado. */}
      <div className="editor" hidden={home}>
      <Header onHelp={() => help.current?.showModal()} />
      <main style={sizes}>
        <Library />
        {hasLibrary && <Splitter panel="library" label="Ancho de la biblioteca" />}
        <Viewer />
        {hasInspector && <Splitter panel="inspector" label="Ancho del inspector" />}
        <Inspector />
      </main>
      <Splitter panel="timeline" label="Alto del timeline" />
      <footer>
        <Toolbar />
        <Timeline />
      </footer>
      </div>

      <Toaster />
      <ConfirmDialog />
      {dialog === 'export' && <ExportDialog />}
      {dialog === 'motion' && <MotionBuilder />}
      {dialog === 'wordcut' && <WordCutDialog />}
      {dialog === 'speak' && <SpeakDialog />}
      {dialog === 'photos' && <PhotoEditor />}
      {dialog === 'silence' && <SilenceDialog />}
      {dialog === 'subtitles' && <SubtitlesDialog />}
      {dialog === 'marker' && <MarkerDialog />}
      {dialog === 'source' && source && <SourceViewer id={source} />}
      {(dialog === 'newProject' || dialog === 'renameProject') && <NameDialog mode={dialog} />}

      <SettingsDialog dialog={help} />
    </div>
  )
}

function Header({ onHelp }: { onHelp: () => void }) {
  const empty = useStore((s) => s.clips.length === 0)
  const exporting = useStore((s) => s.progress !== null)
  const project = useStore((s) => s.project)
  const projectId = useStore((s) => s.projectId)
  const hint = useHint()
  const section = useStore((s) => s.section)

  return (
    <header className="bar">
      <div className="actions start">
        <button className="icon" onClick={commands.goHome} title={`Mis proyectos${hint('Pantalla de inicio')}`} aria-label="Mis proyectos">
          <House size={17} />
        </button>
        <button className="icon" onClick={commands.importVideos} title={`Importar${hint('Importar videos')}`} aria-label="Importar">
          <FilePlus2 size={17} />
        </button>
        <button className="icon" onClick={commands.saveProject} disabled={empty} title={`Guardar una copia${hint('Guardar una copia…')}`} aria-label="Guardar una copia">
          <Save size={17} />
        </button>
        <nav className="sections" aria-label="Añadir">
          {SECTIONS.map(([id, name, Icon]) => (
            <button key={id} aria-pressed={section === id} onClick={() => useStore.setState({ section: id })} title={name}>
              <Icon size={17} aria-hidden />
              <span>{name}</span>
            </button>
          ))}
        </nav>
      </div>
      <h1>
        {project}
        {projectId && (
          <button className="icon rename" onClick={() => commands.renameProject(projectId)} title="Cambiar nombre" aria-label="Cambiar el nombre del proyecto">
            <Pencil size={13} />
          </button>
        )}
      </h1>
      <div className="actions">
        <button className="icon" onClick={onHelp} title="Apariencia y atajos" aria-label="Apariencia y atajos">
          <Settings size={17} />
        </button>
        <button className="primary" onClick={commands.showExport} disabled={empty || exporting} title={`Exportar${hint('Exportar…')}`}>
          <Share size={15} /> Exportar
        </button>
      </div>
    </header>
  )
}
