import { startAgente } from './agente'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { LoadGuard } from './components/LoadGuard'
import { hosted, inTab, platform, served } from './platform'
import { usePrefs } from './preferences'
import { stills } from './stills'
import { openStartup, refreshProjects } from './store'
import { startScale, startTheme } from './theme'
// Google Sans Flex es la letra de la interfaz (--letra-interfaz, 00-base.css), con el eje de tamaño óptico para la letra
// pequeña. Inter es la del logo y la de los textos y las piezas de los videos; DM Sans solo es una letra más de la lista.
import '@fontsource-variable/google-sans-flex/opsz.css'
import '@fontsource-variable/inter'
import '@fontsource-variable/dm-sans'
import './styles.css'
import { loadSamples } from './media/samples'
import { fitSmallScreen } from './demo'
import './media/svg'
import { language, loadLanguage } from './i18n/lang'

// Las fotos de ejemplo, listas antes de que haga falta enseñar una ficha. Sacar cuadros ya las
// carga a su ritmo (stills.ts), así que ahí no se adelanta trabajo.
if (!/[?&](cuadros|tarea)/.test(location.search)) void loadSamples()

fitSmallScreen()
platform.language(language)
void loadLanguage().then(() => 
  createRoot(document.getElementById('root')!).render(
    // Un fallo al dibujar que nadie recogió dejaría la ventana vacía: se dice y se puede volver al proyecto.
    <LoadGuard whole resetKey="ventana" onError={(error) => platform.uiError(error.stack ?? error.message)}>
      <App />
    </LoadGuard>,
  ),
)
startTheme(platform.theme)
startScale(platform.zoom)

// Las pruebas y las tareas de un agente no viajan en el arranque normal: se cargan si se piden.
if (location.search.includes('selftest')) void import('./selftest').then((m) => m.selftest())
else if (location.search.includes('cuadros')) void stills()
else if (location.search.includes('tarea')) void import('./task').then((m) => m.task())
else {
  // El canal de la IA solo en la ventana normal: las que trabajan solas no atienden a nadie.
  // En el navegador las IA usan window.primecut (ver ia.ts y public/agentes.md): en la demo web, lo que se puede sin
  // la aplicación; servida por ella («--servidor»), todas las órdenes.
  void import('./ia').then((m) => {
    if (hosted) m.startAi()
    if (served) m.startServedAi()
    else if (!hosted) m.startBrowserAi()
  })
  startAgente()
  if (hosted && !inTab) void import('./compartido').then((m) => m.empezarNube())
  // Antes de abrir nada: las ventanas que trabajan solas no lo piden y ven los videos a su tamaño.
  platform.proxyMode(usePrefs.getState().proxies)
  void refreshProjects().then(() => (hosted ? openStartup() : undefined))
}
