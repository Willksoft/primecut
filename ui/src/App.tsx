import { ArrowLeftRight, Blend, Captions, Download, LayoutTemplate, Shapes, Blocks, Film, FilePlus2, House, Music, Save, SlidersHorizontal, Type, Gem, Upload, Video } from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { commands } from './commands'
import { AgentsBadge, AgentsDialog } from './components/AgentsDialog'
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
import { RenameDialog } from './components/RenameDialog'
import { Inspector } from './components/Inspector'
import { Library } from './components/Library'
import { LayoutMenu } from './components/LayoutMenu'
import { SettingsDialog, type SectionId } from './components/SettingsDialog'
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
import { arrange, railOf, type PanelKey } from './model/layouts'
import { handleKey, useHint } from './shortcuts'
import { usePrefs } from './preferences'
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
  ['captions', 'Subtítulos', Captions],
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
  const agents = useRef<HTMLDialogElement>(null)
  const [settingsPage, setSettingsPage] = useState<SectionId>('project')
  const openSettings = (page: SectionId) => {
    setSettingsPage(page)
    help.current?.showModal()
  }
  const openAgents = () => agents.current?.showModal()
  const dialog = useStore((s) => s.dialog)
  const source = useStore((s) => s.source)
  const home = useStore((s) => s.screen === 'home')
  const library = useLayout((s) => s.library)
  const inspector = useLayout((s) => s.inspector)
  const viewer = useLayout((s) => s.viewer)
  const hasInspector = useStore((s) => s.selection.length > 0)
  const layout = usePrefs((s) => s.layout)
  const rail = railOf(layout)
  // La biblioteca está siempre: un proyecto sin archivos (solo textos o piezas) también necesita «Medios» para importar.
  const { flex, aside, asideAfter, items } = arrange(layout, { library: true, viewer: true, inspector: hasInspector })
  // Solo los tamaños elegidos; los demás los decide la hoja de estilos.
  const sizes = {
    ...(library ? { '--library': `${library}px` } : {}),
    ...(inspector ? { '--inspector': `${inspector}px` } : {}),
    ...(viewer ? { '--viewer': `${viewer}px` } : {}),
  } as CSSProperties
  const panels: Record<PanelKey, ReactNode> = { library: <Library key="library" />, viewer: <Viewer key="viewer" />, inspector: <Inspector key="inspector" /> }
  const names: Record<PanelKey, string> = { library: 'Ancho de la biblioteca', viewer: 'Ancho del visor', inspector: 'Ancho del inspector' }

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
      {home && <Home onSettings={() => openSettings('general')} />}
      {/* El editor sigue montado (oculto): el visor y el timeline conservan su estado. */}
      <div className="editor" hidden={home} data-layout={layout}>
        {rail === 'left' && <Rail onSettings={() => openSettings('project')} />}
        <div className="shell">
        <Header onSettings={() => openSettings('project')} onAgents={openAgents} rail={rail !== null} />
        <div className="workspace" style={sizes} data-aside={aside ?? undefined}>
          {aside && !asideAfter && panels[aside]}
          {aside && !asideAfter && <Splitter panel={aside} after={false} label={names[aside]} />}
          <div className="work">
            <main data-flex={flex}>
              {items.map((it) => ('panel' in it ? panels[it.panel] : <Splitter key={`splitter-${it.splitter}`} panel={it.splitter} after={it.after} label={names[it.splitter]} />))}
            </main>
            <Splitter panel="timeline" label="Alto del timeline" />
            <footer>
              <CompoundBar />
              <Toolbar />
              <Timeline />
            </footer>
          </div>
          {aside && asideAfter && <Splitter panel={aside} after label={names[aside]} />}
          {aside && asideAfter && panels[aside]}
        </div>
        </div>
        {rail === 'right' && <Rail onSettings={() => openSettings('project')} />}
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
      {dialog === 'rename' && <RenameDialog />}

      <SettingsDialog dialog={help} section={settingsPage} onSection={setSettingsPage} />
      <AgentsDialog dialog={agents} />
    </div>
  )
}

/** Los módulos: en fila arriba o, en las distribuciones con barra, en columna al lado. */
function Sections({ rail = false }: { rail?: boolean }) {
  const section = useStore((s) => s.section)
  return (
    <nav className={rail ? 'sections rail' : 'sections'} aria-label="Añadir">
      {SECTIONS.map(([id, name, Icon]) => (
        <button key={id} aria-pressed={section === id} onClick={() => useStore.setState({ section: id })} title={name}>
          <Icon size={17} aria-hidden />
          <span>{name}</span>
        </button>
      ))}
    </nav>
  )
}

/** Inicio, proyecto nuevo, configuración, importar y guardar: juntos, arriba del todo. */
function FileButtons({ onSettings }: { onSettings: () => void }) {
  const empty = useStore((s) => isBlank(s.clips, s.items))
  const hint = useHint()
  const asking = usePrefs((s) => s.saveMode === 'ask')
  const unsaved = useStore((s) => s.unsaved) && asking
  const saveName = asking ? 'Guardar' : 'Guardar una copia'
  return (
    <>
      <button className="icon" onClick={commands.goHome} title={`Mis proyectos${hint('Pantalla de inicio')}`} aria-label="Mis proyectos">
        <House size={17} />
      </button>
      <button className="icon" onClick={commands.newProject} title={`Proyecto nuevo${hint('Proyecto nuevo')}`} aria-label="Proyecto nuevo">
        <FilePlus2 size={17} />
      </button>
      <button className="icon" onClick={onSettings} title="Configuración: proyecto, mi biblioteca, ajustes y ayuda" aria-label="Configuración">
        <SlidersHorizontal size={17} />
      </button>
      <button className="icon" onClick={commands.importVideos} title={`Importar${hint('Importar videos')}`} aria-label="Importar">
        <Upload size={17} />
      </button>
      <button className="icon" onClick={commands.saveProject} disabled={asking ? !unsaved : empty} title={`${saveName}${hint('Guardar una copia…')}`} aria-label={saveName}>
        <Save size={17} />
      </button>
    </>
  )
}

/** La barra vertical a un lado, a toda la altura: los botones de archivo y, debajo, los módulos. */
function Rail({ onSettings }: { onSettings: () => void }) {
  return (
    <aside className="rail-bar" aria-label="Módulos">
      <div className="rail-files">
        <FileButtons onSettings={onSettings} />
      </div>
      <Sections rail />
    </aside>
  )
}

function Header({ onSettings, onAgents, rail }: { onSettings: () => void; onAgents: () => void; rail: boolean }) {
  const empty = useStore((s) => isBlank(s.clips, s.items))
  const exporting = useStore((s) => s.progress !== null)
  const hint = useHint()

  return (
    <header className="bar">
      <div className="actions start">
        {!rail && <FileButtons onSettings={onSettings} />}
        {!rail && <Sections />}
      </div>
      <div className="actions">
        <LayoutMenu />
        <AgentsBadge onOpen={onAgents} />
        <button className="primary" onClick={commands.showExport} disabled={empty || exporting} title={`Exportar${hint('Exportar…')}`}>
          <Download size={15} /> Exportar
        </button>
      </div>
    </header>
  )
}
