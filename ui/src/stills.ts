/**
 * «Cuadros»: la aplicación abre un proyecto, guarda como imagen los instantes pedidos y se cierra.
 * Así un agente ve cómo queda lo que ha montado, tal como lo pinta el visor, sin exportar el video.
 */
import { loadMapsIn } from './media/geo'
import { loadPromoIn } from './media/promoassets'
import { loadSamples } from './media/samples'
import { fontsReady } from './media/titles'
import { loadFontsIn } from './media/webfonts'
import { platform } from './platform'
import { currentComposition, loadProject, player, useStore } from './store'

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

async function until(done: () => boolean, most: number): Promise<boolean> {
  for (const end = performance.now() + most; performance.now() < end; await sleep(50)) if (done()) return true
  return done()
}

export async function stills(): Promise<void> {
  try {
    const job = await platform.stillsJob()
    // Los cuadros llevan el fondo real del proyecto (negro), nunca la cuadrícula con que alguien mire el visor.
    player.backdrop = 'black'
    await loadProject(job.project, job.id, (job.project as { name?: string }).name ?? null)
    // Las fotos y los videos del proyecto se abren después: sin ellos saldrían huecos.
    await until(() => {
      const { clips, items, media } = useStore.getState()
      return [...clips, ...items].every((c) => !media[c.mediaId] || media[c.mediaId].info.missing || Boolean(media[c.mediaId].asset))
    }, 60_000)
    await fontsReady
    const scene = currentComposition().tracks
    await Promise.all([loadFontsIn(scene), loadMapsIn(scene), loadPromoIn(scene), loadSamples()])
    await sleep(600)

    for (const [i, time] of job.times.entries()) {
      player.seek(time)
      await sleep(80)
      await until(() => player.settled, 15_000)
      // Un respiro: las imágenes que acaban de llegar vuelven a pintar el cuadro.
      await sleep(160)
      await until(() => player.settled, 15_000)
      const stage = document.querySelector<HTMLCanvasElement>('.stage canvas')
      if (!stage) throw new Error('No encuentro el visor.')
      const width = Math.min(job.width || stage.width, stage.width)
      const copy = document.createElement('canvas')
      copy.width = width
      copy.height = Math.round((stage.height * width) / stage.width)
      copy.getContext('2d')!.drawImage(stage, 0, 0, copy.width, copy.height)
      await platform.stillsSave(i, copy.toDataURL('image/png'))
    }
    await platform.stillsDone('')
  } catch (e) {
    await platform.stillsDone((e as Error).message || 'No se pudieron sacar los cuadros.')
  }
}
