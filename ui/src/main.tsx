import { createRoot } from 'react-dom/client'
import { App } from './App'
import { hosted, platform } from './platform'
import { selftest } from './selftest'
import { stills } from './stills'
import { task } from './task'
import { openStartup, refreshProjects } from './store'
import { startScale, startTheme } from './theme'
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
else void refreshProjects().then(() => (hosted ? openStartup() : undefined))
