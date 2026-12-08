import { AudioLines, Blend, Blocks, Captions, Download, FilePlus2, House, MediaStack, Motion, Plug, Save, Shapes, SlidersHorizontal, Sparkles, Sphere, Templates, Transition, Type, Upload, Video } from './icons'
import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { commands } from './commands'
import { AgentsDialog } from './components/AgentsDialog'
import { AgentButton, AgentScreen } from './components/AgentScreen'
import { abrirAgente } from './agente'
import { CompoundBar } from './components/CompoundBar'
import { ConfirmDialog } from './components/ConfirmDialog'
import { PluginOpened } from './components/PluginOpened'
import { Splitter } from './components/Splitter'
import { IconRail } from './components/IconRail'
import { Inspector } from './components/Inspector'
import { Library, prefetchSection } from './components/Library'
import { LoadGuard } from './components/LoadGuard'
import { DegradadoHolo } from './components/Logo'
import { Intro } from './components/Intro'
import { LayoutMenu } from './components/LayoutMenu'
import { SettingsDialog, type SectionId } from './components/SettingsDialog'
import { Timeline } from './components/Timeline'
import { Toaster } from './components/Toaster'
import { Toolbar } from './components/Toolbar'
import { Viewer } from './components/Viewer'
import { platform } from './platform'
import { insertLottieFile, isLottieFile } from './lottieLazy'
import { showLibrary, useLayout, useLibraryPanel } from './layout'
import { arrange, railOf, type PanelKey } from './model/layouts'
import { handleKey, useHint } from './shortcuts'
import { usePrefs } from './preferences'
import { notify, player, useStore } from './store'
import { insertSvg, insertSvgFile, isSvgFile, svgFromClipboard } from './svgImport'
import { isBlank } from './model/background'
import { useAnimationDialog } from './animationTools'
import { checkForUpdatesLater } from './updates'
import { demo, DESCARGAR, phone } from './demo'

// Lo que no se ve al abrir viaja en su propio archivo y se carga la primera vez que se usa. La
// portada trae los catálogos de plantillas; los diálogos, lo suyo (exportar, fotos, voz…).
const Home = lazy(() => import('./components/Home').then((m) => ({ default: m.Home })))
const AnimationDialog = lazy(() => import('./components/AnimationDialog').then((m) => ({ default: m.AnimationDialog })))
const ExportDialog = lazy(() => import('./components/ExportDialog').then((m) => ({ default: m.ExportDialog })))
const DemoExport = lazy(() => import('./components/DemoExport').then((m) => ({ default: m.DemoExport })))
const MotionBuilder = lazy(() => import('./components/MotionBuilder').then((m) => ({ default: m.MotionBuilder })))
const WordCutDialog = lazy(() => import('./components/WordCutDialog').then((m) => ({ default: m.WordCutDialog })))
const SpeakDialog = lazy(() => import('./components/SpeakDialog').then((m) => ({ default: m.SpeakDialog })))
const PhotoEditor = lazy(() => import('./components/Photos').then((m) => ({ default: m.PhotoEditor })))
const SilenceDialog = lazy(() => import('./components/SilenceDialog').then((m) => ({ default: m.SilenceDialog })))
const SubtitlesDialog = lazy(() => import('./components/SubtitlesDialog').then((m) => ({ default: m.SubtitlesDialog })))
const MarkerDialog = lazy(() => import('./components/MarkerDialog').then((m) => ({ default: m.MarkerDialog })))
const SourceViewer = lazy(() => import('./components/SourceViewer').then((m) => ({ default: m.SourceViewer })))
const NameDialog = lazy(() => import('./components/NameDialog').then((m) => ({ default: m.NameDialog })))
const RenameDialog = lazy(() => import('./components/RenameDialog').then((m) => ({ default: m.RenameDialog })))
const MissingFontsDialog = lazy(() => import('./components/MissingFontsDialog').then((m) => ({ default: m.MissingFontsDialog })))

/** Lo que se puede añadir, junto a los botones de archivo. */
const SECTIONS = [
  ['media', 'Medios', MediaStack],
  ['audio', 'Audio', AudioLines],
  ['text', 'Texto', Type],
  ['captions', 'Subtítulos', Captions],
  ['transitions', 'Transiciones', Transition],
  ['effects', 'Efectos', Sparkles],
  ['shapes', 'Formas', Shapes],
  ['materials', 'Materiales', Sphere],
  ['animations', 'Animaciones', Motion],
  ['plugins', 'Plugins', Plug],
  ['cameras', 'Cámaras', Video],
  ['graphics', 'Gráficos', Blocks],
  ['filters', 'LUTs', Blend],
  ['templates', 'Plantillas', Templates],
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
  const animationMode = useAnimationDialog((s) => s.mode)
  const source = useStore((s) => s.source)
  const home = useStore((s) => s.screen === 'home')
  const library = useLayout((s) => s.library)
  const closed = useLibraryPanel((s) => s.closed)
  const inspector = useLayout((s) => s.inspector)
  const viewer = useLayout((s) => s.viewer)
  const selected = useStore((s) => s.selection.length > 0)
  // En un teléfono los ajustes taparían el timeline: se abren con su botón, no solo por elegir algo.
  const [ajustes, setAjustes] = useState(false)
  if (ajustes && !selected) setAjustes(false)
  const hasInspector = selected && (!phone || ajustes)
  const chosenLayout = usePrefs((s) => s.layout)
  const layout = phone ? 'classic' : chosenLayout
  const rail = railOf(layout)
  // La biblioteca está siempre, salvo cerrada a mano: un proyecto sin archivos también necesita «Medios» para importar.
  const { flex, aside, asideAfter, items } = arrange(layout, { library: !closed, viewer: true, inspector: hasInspector })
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

  // Una vez al día, al abrir, mira si hay una versión nueva (sin estorbar el arranque).
  useEffect(() => checkForUpdatesLater(), [])

  // Demo web: decir qué es y no perder el trabajo al cerrar la pestaña (aquí no se guarda nada).
  useEffect(() => {
    if (!demo) return
    // Sin botón, para que se vaya solo: la descarga ya está arriba, en «Demo · Descargar la app».
    notify(`Demo web de Prime Cut Pro: ${phone ? 'añade' : 'arrastra'} tus videos o abre una plantilla. Nada sale de tu equipo y no se guarda al cerrar.`, { kind: 'info', key: 'demo' })
    // En una tableta se ve el editor de escritorio entero y en pequeño.
    if (!phone && Math.min(screen.width, screen.height) < 900) notify('La demo es el editor de escritorio: aquí se ve entero y en pequeño. Gírala en horizontal o pellizca para acercar.', { kind: 'info', key: 'demo-pequena' })
    const leaving = (e: BeforeUnloadEvent) => {
      const { clips, items } = useStore.getState()
      if (!isBlank(clips, items)) e.preventDefault()
    }
    window.addEventListener('beforeunload', leaving)
    return () => window.removeEventListener('beforeunload', leaving)
  }, [])

  // Pedir otro módulo desde cualquier sitio abre el panel si estaba cerrado.
  useEffect(
    () =>
      useStore.subscribe((now, before) => {
        if (now.section !== before.section) showLibrary(true)
      }),
    [],
  )

  // En un teléfono, al añadir algo desde la biblioteca se cierra su hoja para verlo en el video y en el timeline.
  useEffect(() => {
    if (!phone) return
    return useStore.subscribe((now, before) => {
      if (now.clips.length > before.clips.length || now.items.length > before.items.length) showLibrary(false)
    })
  }, [])

  // Pegar un SVG copiado de Figma (Ctrl+V) lo convierte en capas; lo demás sigue yendo por el atajo.
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null
      if (useStore.getState().screen === 'home' || target?.closest?.('input, select, textarea, [contenteditable="true"], dialog')) return
      const data = e.clipboardData
      if (!data) return
      const svg = svgFromClipboard(data.getData('text/plain'), data.getData('text/html'))
      e.preventDefault()
      if (svg) void insertSvg(svg, { at: player.time, ask: true })
      else commands.paste()
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [])

  return (
    <div
      className="app"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault()
        if (home || !e.dataTransfer.files.length) return
        const files = Array.from(e.dataTransfer.files)
        const svgs = files.filter(isSvgFile)
        const lotties = files.filter(isLottieFile)
        const rest = files.filter((file) => !isSvgFile(file) && !isLottieFile(file))
        for (const file of svgs) void insertSvgFile(file, { at: player.time, ask: true })
        void (async () => {
          for (const file of lotties) await insertLottieFile(file, player.time)
        })()
        // Lo demás (videos, fotos, sonidos) sigue el camino de siempre.
        if (rest.length === files.length) platform.drop(e.dataTransfer.files)
        else if (rest.length) {
          const moved = new DataTransfer()
          for (const file of rest) moved.items.add(file)
          platform.drop(moved.files)
        }
      }}
    >
      <DegradadoHolo />
      {home && (
        <LoadGuard resetKey="home">
          <Suspense fallback={<div className="home" aria-busy />}>
            <Home onSettings={() => openSettings('general')} />
          </Suspense>
        </LoadGuard>
      )}
      {/* El editor sigue montado (oculto): el visor y el timeline conservan su estado. */}
      <div className="editor" hidden={home} data-layout={layout}>
        {rail === 'left' && <Rail onSettings={() => openSettings('project')} />}
        <div className="shell">
        <Header onSettings={() => openSettings('project')} rail={rail !== null} />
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

      {phone && !home && selected && (closed || ajustes) && (
        <button
          className="phone-ajustes"
          aria-pressed={ajustes}
          onClick={() => {
            showLibrary(false)
            setAjustes(!ajustes)
          }}
        >
          {ajustes ? 'Listo' : 'Ajustes'}
        </button>
      )}

      <Toaster />
      <ConfirmDialog />
      <PluginOpened />
      {/* Los diálogos grandes llegan al abrirse, no al arrancar. */}
      <LoadGuard
        resetKey={`${dialog ?? ''}|${animationMode ? 'animar' : ''}`}
        onClose={() => {
          useStore.setState({ dialog: null })
          useAnimationDialog.setState({ mode: null })
        }}
      >
      <Suspense fallback={null}>
        {animationMode && <AnimationDialog />}
        {dialog === 'export' && (demo ? <DemoExport /> : <ExportDialog />)}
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
        {dialog === 'fonts' && <MissingFontsDialog />}
      </Suspense>
      </LoadGuard>

      <SettingsDialog dialog={help} section={settingsPage} onSection={setSettingsPage} />
      <AgentScreen onOtros={openAgents} />
      <AgentsDialog dialog={agents} />
      {/* La intro de la web al abrir, encima de todo; luego se quita sola. */}
      <Intro />
    </div>
  )
}

/** Los módulos: en fila arriba o, en las distribuciones con barra, en columna al lado. */
function Sections({ rail = false }: { rail?: boolean }) {
  const section = useStore((s) => s.section)
  const closed = useLibraryPanel((s) => s.closed)
  return (
    <nav className={rail ? 'sections rail' : 'sections'} aria-label="Añadir">
      {SECTIONS.map(([id, name, Icon]) => (
        <button
          key={id}
          aria-pressed={!closed && section === id}
          onClick={() => {
            // En un teléfono, tocar el módulo abierto cierra su hoja.
            if (phone && !closed && section === id) return showLibrary(false)
            showLibrary(true)
            useStore.setState({ section: id })
          }}
          onPointerEnter={() => prefetchSection(id)}
          onFocus={() => prefetchSection(id)}
          {...(rail ? { 'aria-label': name, 'data-tip': name } : { title: name })}
        >
          <Icon size={rail ? 18 : 17} aria-hidden />
          <span>{name}</span>
        </button>
      ))}
    </nav>
  )
}

/** Inicio, proyecto nuevo, configuración, importar y guardar: juntos, arriba del todo. */
function FileButtons({ onSettings, rail = false }: { onSettings: () => void; rail?: boolean }) {
  // En la barra vertical el nombre lo enseña ella, al lado y al momento.
  const tip = (text: string) => (rail ? { 'data-tip': text } : { title: text })
  const empty = useStore((s) => isBlank(s.clips, s.items))
  const hint = useHint()
  const asking = usePrefs((s) => s.saveMode === 'ask')
  const unsaved = useStore((s) => s.unsaved) && asking
  const saveName = asking ? 'Guardar' : 'Guardar una copia'
  return (
    <>
      <button className="icon" onClick={commands.goHome} {...tip(`Mis proyectos${hint('Pantalla de inicio')}`)} aria-label="Mis proyectos">
        <House size={17} />
      </button>
      <button className="icon" onClick={commands.newProject} {...tip(`Proyecto nuevo${hint('Proyecto nuevo')}`)} aria-label="Proyecto nuevo">
        <FilePlus2 size={17} />
      </button>
      <button className="icon" onClick={onSettings} {...tip(rail ? 'Configuración' : 'Configuración: proyecto, mi biblioteca, ajustes y ayuda')} aria-label="Configuración">
        <SlidersHorizontal size={17} />
      </button>
      <button
        className="icon"
        onClick={() => {
          showLibrary(true)
          commands.importVideos()
        }} {...tip(`Importar${hint('Importar videos')}`)} aria-label="Importar">
        <Upload size={17} />
      </button>
      <button className="icon" onClick={commands.saveProject} disabled={asking ? !unsaved : empty} {...tip(`${saveName}${hint('Guardar una copia…')}`)} aria-label={saveName}>
        <Save size={17} />
      </button>
    </>
  )
}

/** La barra vertical a un lado, a toda la altura: los botones de archivo y, debajo, los módulos. */
function Rail({ onSettings }: { onSettings: () => void }) {
  return (
    <IconRail label="Módulos">
      <div className="rail-files">
        <FileButtons onSettings={onSettings} rail />
      </div>
      <Sections rail />
    </IconRail>
  )
}

/**
 * Los nombres de los módulos de la barra solo salen si caben en su hueco; si no, quedan los iconos (con el nombre al
 * pasar por encima). Se mide en vez de cortar a un ancho de ventana fijo, porque el hueco cambia con los módulos que
 * haya, la letra y los botones de la derecha.
 */
function useNombresQueCaben(rail: boolean) {
  const zona = useRef<HTMLDivElement>(null)
  const [caben, setCaben] = useState(true)
  // Si van solo con iconos y cuánto ocupaban con nombres la última vez que no cupieron.
  const medida = useRef({ soloIconos: false, necesario: 0 })
  useLayoutEffect(() => {
    const caja = zona.current
    if (!caja || rail || typeof ResizeObserver === 'undefined') return
    const m = medida.current
    const medir = () => {
      if (!m.soloIconos && caja.scrollWidth > caja.clientWidth + 1) {
        m.soloIconos = true
        m.necesario = caja.scrollWidth
      } else if (m.soloIconos && caja.clientWidth >= m.necesario) {
        m.soloIconos = false
      } else return
      // Antes de pintar: así no llega a verse un cuadro con los nombres montados sobre los botones de la derecha.
      flushSync(() => setCaben(!m.soloIconos))
    }
    const observador = new ResizeObserver(medir)
    observador.observe(caja)
    // Los módulos cambian de ancho sin que cambie el hueco: al cargar la letra o al quitar y poner los nombres.
    const modulos = caja.querySelector('.sections')
    if (modulos) observador.observe(modulos)
    return () => observador.disconnect()
  }, [rail])
  return { zona, caben }
}

function Header({ onSettings, rail }: { onSettings: () => void; rail: boolean }) {
  const empty = useStore((s) => isBlank(s.clips, s.items))
  const exporting = useStore((s) => s.progress !== null)
  const hint = useHint()
  const { zona, caben } = useNombresQueCaben(rail)

  return (
    <header className="bar">
      <div ref={zona} className={caben ? 'actions start' : 'actions start solo-iconos'}>
        {!rail && <FileButtons onSettings={onSettings} />}
        {!rail && <Sections />}
      </div>
      <div className="actions">
        <LayoutMenu />
        {demo ? (
          <a className="secondary demo-download" href={DESCARGAR} target="_blank" rel="noreferrer" title="Demo web: no se guarda nada. La aplicación para Windows es gratis.">
            <span className="demo-tag">Demo</span> <span><span className="demo-largo">Descargar la </span>{phone ? 'App' : 'app'}</span>
          </a>
        ) : (
          <AgentButton onOpen={abrirAgente} />
        )}
        <button className="primary" onClick={commands.showExport} disabled={empty || exporting} title={`Exportar${hint('Exportar…')}`}>
          <Download size={15} /> Exportar
        </button>
      </div>
    </header>
  )
}
