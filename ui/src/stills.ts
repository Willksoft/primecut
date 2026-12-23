/**
 * «Cuadros»: la aplicación abre un proyecto, guarda como imagen los instantes pedidos y se cierra.
 * Así un agente ve cómo queda lo que ha montado, tal como lo pinta el visor, sin exportar el video.
 * Con «pintor», una sola aplicación atiende varios pedidos seguidos (sin arrancar cada vez).
 */
import { loadMapsIn } from './media/geo'
import { esperarHtml, faltanHtml } from './media/htmllayer'
import { loadPromoIn } from './media/promoassets'
import { loadSamples } from './media/samples'
import { quitarMiniaturasHtml } from './media/titleThumbnails'
import { fontsReady } from './media/titles'
import { loadFontsIn } from './media/webfonts'
import { loadModels } from './media/model3d'
import { platform } from './platform'
import { currentComposition, loadProject, player, useStore } from './store'

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** Un respiro corto: lo justo para que el navegador pinte, sin las esperas largas de antes. */
const nextPaint = () => sleep(40)

async function until(done: () => boolean, most: number): Promise<boolean> {
  for (const end = performance.now() + most; performance.now() < end; await sleep(50)) if (done()) return true
  return done()
}

type Job = NonNullable<Awaited<ReturnType<typeof platform.stillsJob>>>

async function draw(job: Job): Promise<void> {
  // Los cuadros llevan el fondo real del proyecto (negro), nunca la cuadrícula con que alguien mire el visor.
  player.backdrop = 'black'
  quitarMiniaturasHtml()
  await loadProject(job.project, job.id, (job.project as { name?: string }).name ?? null)
  // Las fotos y los videos del proyecto se abren después: sin ellos saldrían huecos.
  await until(() => {
    const { clips, items, media } = useStore.getState()
    return [...clips, ...items].every((c) => !media[c.mediaId] || media[c.mediaId].info.missing || Boolean(media[c.mediaId].asset))
  }, 60_000)
  await fontsReady
  const scene = currentComposition().tracks
  await Promise.all([loadFontsIn(scene), loadMapsIn(scene), loadPromoIn(scene), loadSamples(), loadModels()])
  await nextPaint()

  for (const [i, time] of job.times.entries()) {
    player.seek(time)
    await until(() => player.settled, 15_000)
    // Que el cuadro recién pintado llegue al lienzo y, si una imagen acaba de entrar, que se repinte.
    await nextPaint()
    await until(() => player.settled, 15_000)
    // Una capa HTML llega después y en dos pasos (se prepara y se pinta): se espera hasta que no pida nada más.
    // Dos vueltas seguidas sin novedad: con un equipo ocupado, el visor puede tardar en repintar lo que acaba de llegar.
    const limite = performance.now() + 120_000
    for (let quietas = 0; quietas < 2 && performance.now() < limite; ) {
      const antes = faltanHtml()
      await esperarHtml()
      await nextPaint()
      const pintado = await until(() => player.settled, 15_000)
      quietas = pintado && faltanHtml() === antes ? quietas + 1 : 0
    }
    const stage = document.querySelector<HTMLCanvasElement>('.stage canvas')
    if (!stage) throw new Error('No encuentro el visor.')
    const width = Math.min(job.width || stage.width, stage.width)
    const copy = document.createElement('canvas')
    copy.width = width
    copy.height = Math.round((stage.height * width) / stage.width)
    copy.getContext('2d')!.drawImage(stage, 0, 0, copy.width, copy.height)
    await platform.stillsSave(i, copy.toDataURL('image/png'))
  }
}

export async function stills(): Promise<void> {
  // El pintor se anuncia en la dirección: así sigue esperando aunque el primer pedido falle.
  let persistent = location.search.includes('pintor')
  for (;;) {
    let job: Job | null = null
    try {
      job = await platform.stillsJob()
    } catch (e) {
      // No se espera la respuesta: el agente ya tiene su resultado y el bucle no se queda colgado.
      void platform.stillsDone((e as Error).message || 'No se pudo leer el pedido de cuadros.').catch(() => undefined)
      if (!persistent) return
      await sleep(300)
      continue
    }
    if (!job) {
      if (!persistent) return
      await sleep(250)
      continue
    }
    persistent = persistent || Boolean(job.reusar)
    try {
      await draw(job)
      void platform.stillsDone('').catch(() => undefined)
    } catch (e) {
      void platform.stillsDone((e as Error).message || 'No se pudieron sacar los cuadros.').catch(() => undefined)
    }
    if (!persistent) return
  }
}
