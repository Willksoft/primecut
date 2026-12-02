import { ArrowLeftRight, Blend, LayoutTemplate, Shapes, Blocks, Film, FilePlus2, House, Music, Save, Settings, Share, SlidersHorizontal, Type, Gem, Bot, Video } from 'lucide-react'
import { useEffect, useRef, type CSSProperties } from 'react'
import { commands } from './commands'
import { CompoundBar } from './components/CompoundBar'
import { ConfirmDialog } from './components/ConfirmDialog'
import { ExportDialog } from './components/ExportDialog'
import { MotionBuilder } from './components/MotionBuilder'
import { WordCutDialog } from './components/WordCutDialog'
import { SpeakDialog } from './components/SpeakDialog'
import { PhotoEditor } from './components/Photos'
import { Home } from './components/Home'
import { Splitter } from './components/Splitter'
import { NameDialog } from './components/NameDialog'
import { ProjectDialog } from './components/ProjectDialog'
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
import { setPref, usePrefs } from './preferences'
import { useStore } from './store'
import { isBlank } from './model/background'

/** El icono de efectos: las dos letras de siempre. */
const Fx = () => (
  <span className="fx-icon" aria-hidden>
    FX
  </span>
)

/** El icono de animaciones: un círculo que avanza dejando su rastro; se mueve al señalarlo. */
const Motion = () => (
  <svg className="motion-icon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
    <g className="trail">
      <path d="M6.2 7.2a6 6 0 0 0 0 9.6" opacity="0.7" />
      <path d="M2.4 8.4a4.5 4.5 0 0 0 0 7.2" opacity="0.35" />
    </g>
    <circle className="ball" cx="15.5" cy="12" r="6" />
  </svg>
)

/** Lo que se puede añadir, junto a los botones de archivo. */
const SECTIONS = [
  ['media', 'Medios', Film],
  ['audio', 'Audio', Music],
  ['text', 'Texto', Type],
  ['transitions', 'Transiciones', ArrowLeftRight],
  ['effects', 'Efectos', Fx],
  ['shapes', 'Formas', Shapes],
  ['materials', 'Materiales', Gem],
  ['animations', 'Animaciones', Motion],
  ['cameras', 'Cámaras', Video],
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
      {home && <Home onSettings={() => help.current?.showModal()} />}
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
        <CompoundBar />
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
      {dialog === 'project' && <ProjectDialog />}

      <SettingsDialog dialog={help} />
    </div>
  )
}

function Header({ onHelp }: { onHelp: () => void }) {
  const empty = useStore((s) => isBlank(s.clips, s.items))
  const exporting = useStore((s) => s.progress !== null)
  const hint = useHint()
  const section = useStore((s) => s.section)
  const asking = usePrefs((s) => s.saveMode === 'ask')
  const ai = usePrefs((s) => s.aiControl)
  const unsaved = useStore((s) => s.unsaved) && asking
  const saveName = asking ? 'Guardar' : 'Guardar una copia'

  return (
    <header className="bar">
      <div className="actions start">
        <button className="icon" onClick={commands.goHome} title={`Mis proyectos${hint('Pantalla de inicio')}`} aria-label="Mis proyectos">
          <House size={17} />
        </button>
        <button className="icon" onClick={() => useStore.setState({ dialog: 'project' })} title="Configuración del proyecto" aria-label="Configuración del proyecto">
          <SlidersHorizontal size={17} />
        </button>
        <button className="icon" onClick={commands.importVideos} title={`Importar${hint('Importar videos')}`} aria-label="Importar">
          <FilePlus2 size={17} />
        </button>
        <button className="icon" onClick={commands.saveProject} disabled={asking ? !unsaved : empty} title={`${saveName}${hint('Guardar una copia…')}`} aria-label={saveName}>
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
      <div className="actions">
        {ai && (
          <button className="ai-badge" data-sin-ia onClick={() => setPref('aiControl', false)} title="Una IA puede usar la aplicación. Pulsa para apagarlo." aria-label="Apagar el control por IA">
            <Bot size={14} aria-hidden /> Agentes
          </button>
        )}
        <button className="icon" onClick={onHelp} title="Ajustes y ayuda" aria-label="Ajustes">
          <Settings size={17} />
        </button>
        <button className="primary" onClick={commands.showExport} disabled={empty || exporting} title={`Exportar${hint('Exportar…')}`}>
          <Share size={15} /> Exportar
        </button>
      </div>
    </header>
  )
}
