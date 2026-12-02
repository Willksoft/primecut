import { createRoot } from 'react-dom/client'
import { App } from './App'
import { hosted, platform } from './platform'
import { selftest } from './selftest'
import { stills } from './stills'
import { task } from './task'
import { startAi } from './ia'
import { openStartup, refreshProjects } from './store'
import { startScale, startTheme } from './theme'
// Inter es la letra de la interfaz, de los textos y de las piezas; DM Sans solo se carga como una letra más de la lista.
import '@fontsource-variable/inter'
import '@fontsource-variable/dm-sans'
import './styles.css'
import { loadSamples } from './media/samples'
import './media/svg'

// Las fotos de ejemplo, listas antes de que haga falta enseñar una ficha.
void loadSamples()

createRoot(document.getElementById('root')!).render(<App />)
startTheme(platform.theme)
startScale(platform.zoom)

if (location.search.includes('selftest')) void selftest()
else if (location.search.includes('cuadros')) void stills()
else if (location.search.includes('tarea')) void task()
else {
  // El canal de la IA solo en la ventana normal: las que trabajan solas no atienden a nadie.
  startAi()
  void refreshProjects().then(() => (hosted ? openStartup() : undefined))
}
