/**
 * Autopruebas dentro de la aplicación con el material de tests/make-media.sh (30 fps).
 *   preview:0:1.5-4.2,1:3-5@0.5   reproduce esos cortes, lee el número de cada cuadro y escucha el audio
 *   edit                          edita dos videos solo con el teclado y exporta
 *   tracks                        pistas y música con el teclado: previsualiza y exporta
 *   tools                         imán apagado, huecos, separar audio y capturar fotograma
 *   home                          crear, guardar, renombrar, duplicar, abrir y borrar proyectos
 *   extras                        fundidos, música que baja con la voz, copiar/pegar y pistas (tests/extras.sh)
 *   text                          títulos y subtítulos: visor, exportación, SRT y proyecto (tests/text.sh)
 *   montage                       marcas, reemplazar, ajustar, marcadores, grupos y multicámara (tests/montage.sh)
 *   sound                         igualar volumen, puntos, medidor, voz en off y reducir ruido (tests/sound.sh)
 *   finish                        color, HDR, exportar un tramo y cola (tests/finish.sh)
 *   more, queue-save, queue-run   tema, atajos, letras, capítulos y cola guardada (tests/more.sh)
 *   speech                        subtítulos automáticos con el modelo de voz (tests/speech.sh)
 *   caida                         la ventana se cae a mitad de exportar y vuelve sola con el proyecto
 *   agente                        la pantalla «Agente» con el harness y el guion simulado
 *   codigo                        el módulo «Código»: montar un .mjs en un proyecto nuevo, rehacerlo y un error (con Node)
 *   htmlguion                     capa HTML con guion: reloj del video, transiciones, @keyframes, lienzo, atrás y aislamiento
 *   crear                         clips cortos en una copia y un montaje con los cambios en los golpes
 *   nube                          entrar con Google, proyecto por turnos y tableros, con tests/google-simulado.mjs
 *   frame                         formato, velocidad, encuadre, fotos, congelar, invertir y archivos movidos (tests/frame.sh)
 */
import { platform } from './platform'
import type {} from './model/connected'
import { resetKeys } from './shortcuts'
import { setScale, setTheme } from './theme'
import { useStore } from './store'

import { currentStep, sleep, state, until } from './selftest-shared'
import { aiChannel, aiIncluded, aiSettings } from './selftest-ai'
import { createInOneTouch } from './selftest-crear'
import { codeModule } from './selftest-codigo'
import { scriptedHtml } from './selftest-htmlguion'
import { agentScreen } from './selftest-agente'
import { editByKeyboard, extras, frame, montage, text, tools, tracks } from './selftest-editing'
import { crash, crashReturned } from './selftest-crash'
import { fx } from './selftest-fx'
import { fluidSlow } from './selftest-fluid'
import { hdrKeep } from './selftest-hdr'
import { cloudSharing } from './selftest-nube'
import { nativePieces } from './selftest-native'
import { puppetShow } from './selftest-puppet'
import { proxyEditing } from './selftest-proxy'
import { vstPlugins } from './selftest-vst'
import { interchange } from './selftest-interchange'
import { blankCanvas, mediaKinds, promoShots } from './selftest-media'
import { rightPanel } from './selftest-panel'
import { home, perf, preview, queueRun, queueSave, speech } from './selftest-rest'
import { settingsAndSaving } from './selftest-settings'
import { finish, more, sound } from './selftest-sound'

export async function selftest(): Promise<void> {
  // La prueba de la caída: la ventana acaba de volver a abrirse.
  if (location.search.includes('recuperado')) return crashReturned()
  try {
    const started = performance.now()
    // Desde que la ventana empieza a cargar la interfaz hasta que la interfaz responde.
    const loadMs = Math.round(started)
    const { script } = await platform.selftest()
    // Todos los videos listos y sin trabajo de fondo (análisis, proxy, forma de onda).
    const settled = (id: string) => {
      const { asset, info, peaks } = state().media[id]
      return Boolean(
        asset && info.preparing === null && (info.audioOnly || info.image || info.signature || info.exportProblem) && (!info.hasAudio || peaks),
      )
    }
    // Se puede cortar en cuanto el video está abierto, aunque siga analizando.
    await until(() => state().clips.length > 0 && Boolean(state().media[state().order[0]]?.asset), 'abrir el primer video', 240_000)
    const cuttableMs = Math.round(performance.now() - started)
    await until(() => state().order.length > 0 && state().order.every(settled), 'abrir los videos', 240_000)
    await sleep(1500) // un proxy por GOP largo puede empezar justo después del análisis
    await until(() => state().order.every(settled), 'preparar los videos', 240_000)
    const readyMs = Math.round(performance.now() - started)
    // Las preferencias guardadas del usuario no deben cambiar el resultado.
    useStore.setState({ magnet: true, snapping: true, tool: 'select' })
    // Con eventos inventados Chromium calcula mal las posiciones si la interfaz está reducida: las
    // pruebas van al 100 % y la reducida se comprueba aparte, con ratón de verdad (fx).
    setScale(1)
    resetKeys()
    setTheme('dark')
    // La segunda parte de la prueba de la cola necesita lo que dejó la primera.
    if (script !== 'queue-run') useStore.setState({ queue: [] })
    const scripts: Record<string, () => Promise<object>> = { caida: crash, vst: vstPlugins, proxy: proxyEditing, agente: agentScreen, ia: aiChannel, 'ia-ajustes': aiSettings, 'ia-incluido': aiIncluded, media: mediaKinds, panel: rightPanel, promo: promoShots, ajustes: settingsAndSaving, canvas: blankCanvas, edit: editByKeyboard, tracks, tools, home, extras, frame, text, montage, sound, finish, speech, fx, perf, more, 'queue-save': queueSave, 'queue-run': queueRun, intercambio: interchange, camaralenta: fluidSlow, hdr: hdrKeep, capas: nativePieces, marioneta: puppetShow, codigo: codeModule, htmlguion: scriptedHtml, nube: cloudSharing, crear: createInOneTouch }
    const stuck = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error(`Colgado después de: ${currentStep()}`)), script === 'perf' ? 1_500_000 : script === 'fx' ? 1_700_000 : script === 'speech' ? 900_000 : script === 'panel' || script === 'canvas' || script === 'promo' || script === 'ia' || script === 'agente' || script === 'nube' ? 400_000 : 150_000),
    )
    const report = await Promise.race([scripts[script]?.() ?? preview(script.replace('preview:', '')), stuck])
    await platform.report({ loadMs, readyMs, cuttableMs, ...report })
  } catch (e) {
    await platform.report({ error: (e as Error).stack ?? String(e), notice: state().notice })
  }
}








