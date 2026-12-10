/** La ventana se cae de verdad (la página y, después, el navegador entero) y tiene que volver sola con el proyecto. */
import { PRESETS } from './model/export'
import { platform } from './platform'
import { sleep, state, until } from './selftest-shared'
import { addTitle, adopt, appendMedia, createProject, exportVideo, openStartup, refreshProjects, saveNow } from './store'

type Checks = Record<string, boolean | string>

const never = () => new Promise<never>(() => {})
/** Tira la ventana; lo que llevaba la prueba se lo guarda la aplicación. */
const fall = (step: 'pagina' | 'navegador', checks: Checks) => platform.crash(step, JSON.stringify({ step, checks }))

/** Primera parte: un proyecto con un video y un texto, y la página se cae mientras el motor exporta. */
export async function crash(): Promise<object> {
  const original = state().media[state().clips[0].mediaId].info
  await createProject('Caída')
  await adopt(original)
  appendMedia(original.id)
  await until(() => state().clips.some((c) => c.mediaId === original.id), 'el video en el timeline', 20_000)
  addTitle()
  await saveNow()
  await sleep(500)
  void exportVideo({ ...PRESETS.find((p) => p.id === 'youtube')!.settings, mode: 'full', format: 'mp4', width: 1920, height: 1080, name: 'caida' })
  await until(() => (state().progress ?? 0) > 0.02, 'que empiece la exportación', 60_000)
  await fall('pagina', {})
  return never()
}

/** Lo que sigue cada vez que la ventana vuelve. */
export async function crashReturned(): Promise<void> {
  const { step, checks } = JSON.parse((await platform.crashNote()) ?? '{}') as { step: string; checks: Checks }
  const notices: string[] = []
  const watch = setInterval(() => {
    const { notice } = state()
    if (notice && notices.at(-1) !== notice) notices.push(notice)
  }, 50)
  try {
    // Como el arranque normal (main.tsx).
    await refreshProjects()
    await openStartup()
    const name = step === 'pagina' ? 'página' : 'navegador'
    checks[`${name}: vuelve al proyecto`] = state().project === 'Caída' || `abrió «${state().project}»`
    checks[`${name}: con su video y su texto`] = (state().clips.length === 1 && state().items.some((i) => i.title)) || `${state().clips.length} clips y ${state().items.length} capas`
    checks[`${name}: la dirección queda limpia`] = !location.search.includes('recuperado') || location.search
    await sleep(300)
    if (step === 'pagina') {
      // En un equipo rápido el video puede acabar antes de que vuelva la ventana: entonces dice eso.
      checks['dice qué pasa con la exportación'] = notices.some((n) => n.includes('sigue exportando') || n.includes('exportado')) || notices.join(' · ')
      await until(() => notices.some((n) => n.includes('exportado')), 'el aviso de que acabó de exportar', 180_000)
      checks['avisa al terminar'] = notices.some((n) => n.includes('exportado')) || notices.join(' · ')
      await fall('navegador', checks)
      await never()
    }
    checks['dice que se ha vuelto a abrir'] = notices.some((n) => n.includes('se ha vuelto a abrir')) || notices.join(' · ')
    await platform.report({ checks })
  } catch (e) {
    await platform.report({ error: (e as Error).stack ?? String(e), checks, notices })
  } finally {
    clearInterval(watch)
  }
}