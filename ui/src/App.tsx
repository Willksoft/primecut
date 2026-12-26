import { AudioLines, Blend, Blocks, Captions, Code, Download, FilePlus2, House, MediaStack, Motion, Plug, Save, Settings, Shapes, Sparkles, Sphere, Templates, Transition, Type, Upload, Video } from './icons'
import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react'
import { flushSync } from 'react-dom'
import { commands } from './commands'
import { AgentsDialog } from './components/AgentsDialog'
import { AgentButton } from './components/AgentButton'
import { abrirAgente, cerrarAgente, useAgente } from './agente'
import { useNube } from './nube'
import { CompoundBar } from './components/CompoundBar'
import { SequenceBar } from './components/SequenceBar'
import { ConfirmDialog } from './components/ConfirmDialog'
import { PluginOpened } from './components/PluginOpened'
import { Splitter } from './components/Splitter'
import { IconRail } from './components/IconRail'
import { Inspector } from './components/Inspector'
import { Library, prefetchSection } from './components/Library'
import { Macros } from './components/Macros'
import { LoadGuard } from './components/LoadGuard'
import { DegradadoHolo } from './components/Logo'
import { LayoutMenu } from './components/LayoutMenu'
import { SettingsDialog, type SectionId } from './components/SettingsDialog'
import { Timeline } from './components/Timeline'
import { FloatingIsland, Island } from './components/Island'
import { Paseo } from './components/Paseo'
import { Saludo } from './components/Saludo'
import { SaltoALaIsla } from './components/SaltoALaIsla'
import { useIslandShown } from './islandSpace'
import { Toolbar } from './components/Toolbar'
import { Viewer } from './components/Viewer'
import { hosted, platform, served } from './platform'
import { insertLottieFile, isLottieFile } from './lottieLazy'
import { showLibrary, useLayout, useLibraryPanel } from './layout'
import { arrange, railOf, type PanelKey } from './model/layouts'
import { handleKey, useHint } from './shortcuts'
import { usePrefs } from './preferences'
import { notify, player, useStore } from './store'
import { insertModelFile, isModelFile } from './modelLazy'
import { insertSvg, insertSvgFile, isSvgFile, svgFromClipboard } from './svgImport'
import { isBlank } from './model/background'
import { useAnimationDialog } from './animationTools'
import { checkForUpdatesLater } from './updates'
import { demo, DESCARGAR, phone } from './demo'

// Lo que no se ve al abrir viaja en su propio archivo y se carga la primera vez que se usa. La
// portada trae los catálogos de plantillas; los diálogos, lo suyo (exportar, fotos, voz…).
const Home = lazy(() => import('./components/Home').then((m) => ({ default: m.Home })))
const AgentScreen = lazy(() => import('./components/AgentScreen').then((m) => ({ default: m.AgentScreen })))
const Tableros = lazy(() => import('./components/Tableros').then((m) => ({ default: m.Tableros })))
const DialogosNube = lazy(() => import('./components/Compartir').then((m) => ({ default: m.DialogosNube })))
const BotonesEquipo = lazy(() => import('./components/Compartir').then((m) => ({ default: m.BotonesEquipo })))
const FranjaCompartido = lazy(() => import('./components/Compartir').then((m) => ({ default: m.FranjaCompartido })))
const AnimationDialog = lazy(() => import('./components/AnimationDialog').then((m) => ({ default: m.AnimationDialog })))
const ExportDialog = lazy(() => import('./components/ExportDialog').then((m) => ({ default: m.ExportDialog })))
const DemoExport = lazy(() => import('./components/DemoExport').then((m) => ({ default: m.DemoExport })))
const MotionBuilder = lazy(() => import('./components/MotionBuilder').then((m) => ({ default: m.MotionBuilder })))
const WordCutDialog = lazy(() => import('./components/WordCutDialog').then((m) => ({ default: m.WordCutDialog })))
const TakesDialog = lazy(() => import('./components/TakesDialog').then((m) => ({ default: m.TakesDialog })))
const SpeakDialog = lazy(() => import('./components/SpeakDialog').then((m) => ({ default: m.SpeakDialog })))
const ClipsDialog = lazy(() => import('./components/ClipsDialog').then((m) => ({ default: m.ClipsDialog })))
const RitmoDialog = lazy(() => import('./components/RitmoDialog').then((m) => ({ default: m.RitmoDialog })))
const MascotaDialog = lazy(() => import('./components/MascotaDialog').then((m) => ({ default: m.MascotaDialog })))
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
  // Monta el .mjs con la consola de la aplicación: solo en su ventana (ni en la demo web ni servida al navegador).
  ...(hosted && !served ? ([['code', 'Código', Code]] as const) : []),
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
  const tableros = useNube((s) => s.abierta)
  const nube = useNube((s) => s.dialogo !== null)
  const agente = useAgente((s) => s.abierta)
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
        const models = files.filter(isModelFile)
        const rest = files.filter((file) => !isSvgFile(file) && !isLottieFile(file) && !isModelFile(file))
        for (const file of svgs) void insertSvgFile(file, { at: player.time, ask: true })
        void (async () => {
          for (const file of lotties) await insertLottieFile(file, player.time)
          for (const file of models) await insertModelFile(file, player.time)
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
            <Home onSettings={() => openSettings('general')} onHelp={() => openSettings('help')} />
          </Suspense>
        </LoadGuard>
      )}
      {/* El editor sigue montado (oculto): el visor y el timeline conservan su estado. */}
      <div className="editor" hidden={home} data-layout={layout}>
        {rail === 'left' && <Rail onSettings={() => openSettings('project')} />}
        <div className="shell">
        <Header onSettings={() => openSettings('project')} rail={rail !== null} />
        {hosted && !served && (
          <Suspense fallback={null}>
            <FranjaCompartido />
          </Suspense>
        )}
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
              <SequenceBar />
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

      {(tableros || nube) && (
        <LoadGuard resetKey="tableros" onClose={() => useNube.setState({ abierta: false, dialogo: null })}>
          <Suspense fallback={null}>
            {tableros && <Tableros />}
            {nube && <DialogosNube />}
          </Suspense>
        </LoadGuard>
      )}
      <FloatingIsland />
      <SaltoALaIsla />
      <Paseo />
      <Saludo />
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
        {dialog === 'takes' && <TakesDialog />}
        {dialog === 'speak' && <SpeakDialog />}
        {dialog === 'mascota' && <MascotaDialog />}
            {dialog === 'clips' && <ClipsDialog />}
            {dialog === 'ritmo' && <RitmoDialog />}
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
      {agente && (
        <LoadGuard resetKey="agente" onClose={cerrarAgente}>
          <Suspense fallback={null}>
            <AgentScreen onOtros={openAgents} />
          </Suspense>
        </LoadGuard>
      )}
      <AgentsDialog dialog={agents} />
    </div>
  )
}

/** Los módulos: en fila arriba o, en las distribuciones con barra, en columna al lado. */
function Sections({ rail = false, part }: { rail?: boolean; part?: 0 | 1 }) {
  const section = useStore((s) => s.section)
  const closed = useLibraryPanel((s) => s.closed)
  return (
    <nav className={rail ? 'sections rail' : part === undefined ? 'sections' : `sections parte-${part}`} aria-label={part === 1 ? 'Añadir (más)' : 'Añadir'}>
      {(part === undefined ? SECTIONS : part === 0 ? SECTIONS.slice(0, Math.ceil(SECTIONS.length / 2)) : SECTIONS.slice(Math.ceil(SECTIONS.length / 2))).map(([id, name, Icon]) => (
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
      <button className="icon" onClick={commands.goHome} {...tip(`Mis videos${hint('Pantalla de inicio')}`)} aria-label="Mis videos">
        <House size={17} />
      </button>
      <button className="icon" onClick={commands.newProject} {...tip(`Video nuevo${hint('Video nuevo')}`)} aria-label="Video nuevo">
        <FilePlus2 size={17} />
      </button>
      <button className="icon" onClick={onSettings} {...tip(rail ? 'Configuración' : 'Configuración: video, mi biblioteca, ajustes y ayuda')} aria-label="Configuración">
        <Settings size={17} />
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
      {!phone && <span className="separator" />}
      {(hosted || import.meta.env.DEV) && !served && !phone && (
        <Suspense fallback={null}>
          <BotonesEquipo tip={tip} />
        </Suspense>
      )}
      {!phone && <Macros className="icon" size={17} tip={tip} />}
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
  const barra = useRef<HTMLElement>(null)
  // Cómo va la barra, medido: si caben los nombres, si cabe la isla (que se traga los iconos, así que solo necesita sitio
  // entre los botones de los lados) y si va tan justa que los módulos vuelven a una sola fila junto a los botones de
  // archivo, como antes de la isla.
  const [cabe, setCabe] = useState({ nombres: true, isla: false, apretada: false })
  const cabeRef = useRef(cabe)
  // Si van solo con iconos y cuánto ocupaba cada mitad de los módulos, con nombres y solo con iconos, la última vez.
  const medida = useRef({ soloIconos: false, nombres: 0, iconos: 0 })
  useLayoutEffect(() => {
    const caja = barra.current
    if (!caja || phone || typeof ResizeObserver === 'undefined') return
    const m = medida.current
    // Lo que ocupan los botones de un lado, de su primer botón al último.
    const ancho = (grupo: Element | null) => {
      const hijos = grupo ? [...grupo.children] : []
      return hijos.length === 0 ? 0 : hijos[hijos.length - 1]!.getBoundingClientRect().right - hijos[0]!.getBoundingClientRect().left
    }
    const medir = () => {
      // Con la pantalla de inicio la barra no se ve: no hay nada que medir.
      const total = caja.clientWidth
      if (total === 0) return
      const mitades = [...caja.querySelectorAll<HTMLElement>('.centro .sections')]
      const mayor = Math.max(0, ...mitades.map((mitad) => mitad.scrollWidth))
      if (mitades.length > 0) {
        if (m.soloIconos) m.iconos = mayor
        else m.nombres = mayor
      }
      const izquierda = rail ? 0 : ancho(caja.querySelector('.actions.start'))
      const derecha = rail ? 0 : ancho(caja.querySelector('.actions:not(.start)'))
      // Simétrico: dos mitades iguales y, a cada lado, el sitio del lado más ancho (más huecos y relleno).
      const simetrico = (mitad: number, medio: number) => 2 * mitad + medio + 2 * Math.max(izquierda, derecha) + 48
      // Apretado: todo en una fila, de izquierda a derecha.
      const enFila = (mitad: number) => izquierda + 2 * mitad + derecha + 48
      const hayMitades = mitades.length > 0
      let nombres = !hayMitades || simetrico(m.nombres, 0) <= total
      const apretada = hayMitades && !nombres && simetrico(m.iconos, 0) > total
      if (apretada) nombres = enFila(m.nombres) <= total
      // Con un espacio fijo para la isla: lo que ocupa cambia con las tareas, y no debe ir y venir por eso.
      const cabeLaIsla = rail ? total >= 780 : !apretada && simetrico(0, ISLA_ESPACIO) <= total
      const was = cabeRef.current
      if (nombres === was.nombres && cabeLaIsla === was.isla && apretada === was.apretada) return
      m.soloIconos = !nombres
      cabeRef.current = { nombres, isla: cabeLaIsla, apretada }
      // Antes de pintar: así no llega a verse un cuadro con los nombres montados sobre los botones de los lados.
      flushSync(() => setCabe({ nombres, isla: cabeLaIsla, apretada }))
    }
    const observador = new ResizeObserver(medir)
    observador.observe(caja)
    // Los módulos y los lados cambian de ancho sin que cambie la barra: al cargar la letra o al quitar y poner los nombres.
    for (const el of caja.querySelectorAll('.centro, .centro .sections, .actions')) observador.observe(el)
    return () => observador.disconnect()
  }, [rail])
  return { barra, caben: cabe.nombres, cabeIsla: cabe.isla, apretada: cabe.apretada }
}

/** Lo que se le reserva a la isla para decidir si cabe: su ancho de cerrada con una tarea más un poco de aire. */
const ISLA_ESPACIO = 200

/**
 * Los iconos de la barra (los de archivo y los módulos) que se traga la isla: a cada uno se le apunta cuánto le falta
 * para llegar al centro de la cabecera (--dx) y el orden en que le toca, del más cercano al más lejano (--orden). El CSS
 * hace el resto: al verse la isla se mueven hacia el centro y desaparecen uno tras otro, y al retirarse salen de nuevo
 * con un rebote. Mientras están dentro no se pueden pulsar ni tabular (inert).
 */
function useIconosTragados(barra: RefObject<HTMLElement | null>, tragada: boolean) {
  useLayoutEffect(() => {
    const caja = barra.current
    if (!caja || phone) return
    const iconos = [...caja.querySelectorAll<HTMLElement>('.actions.start > button, .centro .sections button')]
    const centro = caja.getBoundingClientRect().left + caja.clientWidth / 2
    const medidos = iconos.map((el) => {
      // Su sitio sin el movimiento que lleve puesto en este momento: así vale igual al entrar que al salir.
      const caja = el.getBoundingClientRect()
      const puesto = Number.parseFloat(getComputedStyle(el).translate) || 0
      return { el, dx: centro - (caja.left + caja.width / 2 - puesto) }
    })
    medidos.sort((a, b) => Math.abs(a.dx) - Math.abs(b.dx))
    medidos.forEach(({ el, dx }, orden) => {
      el.style.setProperty('--dx', `${Math.round(dx)}px`)
      el.style.setProperty('--orden', String(orden))
      el.dataset.tragado = tragada ? 'si' : 'no'
      el.inert = tragada
    })
  }, [barra, tragada])
}

function Header({ onSettings, rail }: { onSettings: () => void; rail: boolean }) {
  const empty = useStore((s) => isBlank(s.clips, s.items))
  const exporting = useStore((s) => s.progress !== null)
  // En la pantalla de inicio y en la del agente la barra no se ve: sale la isla que flota.
  const tapada = useStore((s) => s.screen === 'home')
  const conAgente = useAgente((s) => s.abierta)
  const hint = useHint()
  const { barra, caben, cabeIsla, apretada } = useNombresQueCaben(rail)
  const tragada = useIslandShown()
  useIconosTragados(barra, tragada)

  return (
    <header ref={barra} data-tragada={tragada ? 'si' : 'no'} className={`bar${caben ? '' : ' solo-iconos'}${apretada ? ' apretada' : ''}`}>
      <div className="actions start">
        {!rail && <FileButtons onSettings={onSettings} />}
        {/* En el teléfono los módulos van abajo, en una sola fila. */}
        {!rail && phone && <Sections />}
      </div>
      {/* Los módulos, en dos mitades iguales a cada lado del centro, donde sale la isla cuando hay algo en marcha. */}
      {!phone && (
        <div className="centro">
          {!rail && <Sections part={0} />}
          <Island room={cabeIsla && !tapada && !conAgente} />
          {!rail && <Sections part={1} />}
        </div>
      )}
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
