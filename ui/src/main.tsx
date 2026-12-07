import { startAgente } from './agente'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { hosted, platform } from './platform'
import { stills } from './stills'
import { openStartup, refreshProjects } from './store'
import { startScale, startTheme } from './theme'
// Inter es la letra del logo, la de los textos y las piezas, y la de la interfaz mientras no haya Haffer (--letra-interfaz,
// 00-base.css); DM Sans solo se carga como una letra más de la lista.
import '@fontsource-variable/inter'
import '@fontsource-variable/dm-sans'
import './styles.css'
import { loadSamples } from './media/samples'
import './media/svg'

// Las fotos de ejemplo, listas antes de que haga falta enseñar una ficha. Sacar cuadros ya las
// carga a su ritmo (stills.ts), así que ahí no se adelanta trabajo.
if (!/[?&](cuadros|tarea)/.test(location.search)) void loadSamples()

createRoot(document.getElementById('root')!).render(<App />)
startTheme(platform.theme)
startScale(platform.zoom)

// Las pruebas y las tareas de un agente no viajan en el arranque normal: se cargan si se piden.
if (location.search.includes('selftest')) void import('./selftest').then((m) => m.selftest())
else if (location.search.includes('cuadros')) void stills()
else if (location.search.includes('tarea')) void import('./task').then((m) => m.task())
else {
  // El canal de la IA solo en la ventana normal: las que trabajan solas no atienden a nadie.
  void import('./ia').then((m) => m.startAi())
  startAgente()
  void refreshProjects().then(() => (hosted ? openStartup() : undefined))
}
