/** Lo que se crea de un toque: clips cortos en una copia y un montaje con los cambios en los golpes. Parte de la autoprueba (selftest.ts, que la llama). */
import { crearClips, momentosDe, montarAlRitmo, materialDelRitmo } from './creaciones'
import { duration, newClip, place } from './model/timeline'
import type { Word } from './model/words'
import { createProject, loadProject, openStored, projectData } from './projectFiles'
import { openSequence, sequenceList } from './sequences'
import { addImported, projectCanvas, saveNow, useStore } from './store'

import { sleep, state, until } from './selftest-shared'

/** Lo que se «oye» en el video de prueba: dos ideas que se entienden solas y un relleno en medio. */
const FRASES = [
  '¿Sabes cuál es el error que cometen todos al empezar?',
  'Nunca guardan una copia de su trabajo.',
  'Yo lo aprendí por las malas y perdí 3 días.',
  'y bueno pues eso',
  'entonces luego seguimos con lo de antes',
  'La luz de la ventana es la mejor y es gratis.',
  'Ponte de lado y verás el cambio.',
  'Es el truco que nadie te cuenta.',
]

/** 25 palabras cada 10 s, con una pausa entre frases. */
function charla(): Word[] {
  const words: Word[] = []
  let at = 0.5
  for (const frase of FRASES) {
    for (const text of frase.split(' ')) {
      words.push({ from: at, to: at + 0.36, text } as Word)
      at += 0.4
    }
    at += 0.9
  }
  return words
}

export async function createInOneTouch(): Promise<object> {
  const checks: Record<string, boolean | string> = {}
  const video = state().order.find((id) => !state().media[id].info.audioOnly && !state().media[id].info.image)!
  const total = state().media[video].info.duration
  // cancion.wav: un golpe cada medio segundo, más fuerte desde el segundo 20. Se vuelve a añadir después, que cada video tiene sus medios.
  const musica = state().media[state().order.find((id) => state().media[id].info.audioOnly)!].info

  // Un video guardado, con solo el original en el timeline.
  useStore.setState({ clips: [newClip(video, total)], items: [], markers: [] })
  const montado = projectData()
  await createProject('Charla')
  const charlaId = state().projectId!
  await loadProject(montado, charlaId, 'Charla')
  await until(() => state().clips.length === 1 && Boolean(state().media[state().clips[0].mediaId]?.asset), 'abrir el video largo')
  await saveNow()

  // ---------- Clips cortos ----------
  const words = charla()
  const momentos = momentosDe(words, 2, 10)
  checks['propone dos momentos sin pisarse'] = (momentos.length === 2 && (momentos[0].to <= momentos[1].from || momentos[1].to <= momentos[0].from)) || JSON.stringify(momentos)
  checks['ninguno empieza a medias'] = momentos.every((m) => /^(¿Sabes|La luz)/.test(m.titulo)) || momentos.map((m) => m.titulo).join(' | ')
  const hechos = await crearClips(momentos, words, { vertical: true, captions: true })
  checks['crea los dos clips'] = hechos === 2 || `${hechos}: ${state().toasts.at(-1)?.text}`
  checks['en un video aparte'] = (state().projectId !== charlaId && state().project === 'Charla · Clips') || String(state().project)
  const lineas = sequenceList()
  checks['cada uno en su pestaña, por orden y con su nombre'] = lineas.map((q) => q.name).join() === momentos.map((m) => m.titulo).join() || JSON.stringify(lineas)
  for (const [i, linea] of lineas.entries()) {
    openSequence(linea.id)
    await sleep(300)
    const { clips, items } = state()
    const quiere = momentos[i] ? momentos[i].to - momentos[i].from : 0
    const dura = duration(clips)
    checks[`clip ${i + 1}: dura lo que su momento`] = Math.abs(dura - quiere) < 0.8 || `${dura} y no ${quiere}`
    const { width, height } = projectCanvas()
    checks[`clip ${i + 1}: vertical y lleno`] = (height > width && clips.every((c) => c.look?.fill)) || `${width}×${height}`
    const letras = items.filter((x) => x.title?.subtitle)
    checks[`clip ${i + 1}: captions dentro de su tramo`] = (letras.length > 0 && letras.every((x) => x.at >= 0 && x.at < dura)) || `${letras.length}`
  }
  await saveNow()

  await openStored(charlaId)
  await until(() => state().projectId === charlaId && Boolean(state().media[state().clips[0]?.mediaId]?.asset), 'volver al original')
  const { width, height } = projectCanvas()
  checks['el original se queda como estaba'] = (Math.abs(duration(state().clips) - total) < 0.1 && width > height && state().items.length === 0) || `${duration(state().clips)} s, ${width}×${height}`

  // ---------- Al ritmo ----------
  addImported(musica)
  await until(() => Boolean(materialDelRitmo().canciones.length && state().media[materialDelRitmo().canciones[0]].peaks), 'abrir la canción')
  const material = materialDelRitmo()
  const planos = montarAlRitmo({ cancion: material.canciones[0], planos: material.planos, ritmo: 'normal', segundos: 20, movimiento: true })
  await sleep(400)
  const { clips, items } = state()
  const golpe = (s: number) => Math.abs(s * 2 - Math.round(s * 2)) / 2
  const cambios = place(clips).map((p) => p.start)
  const desfase = items[0]?.from ?? 0
  checks['monta varios planos'] = (planos === clips.length && planos >= 6) || `${planos}`
  checks['los cambios caen en los golpes'] = cambios.slice(1).every((s) => golpe(s + desfase) < 0.07) || cambios.map((s) => (s + desfase).toFixed(2)).join()
  checks['elige la parte fuerte de la canción'] = desfase > 15 || `${desfase}`
  checks['dura lo pedido y la música también'] = (Math.abs(duration(clips) - 20) < 1.2 && Math.abs(items[0].to - items[0].from - duration(clips)) < 0.1) || `${duration(clips)}`
  checks['va en su pestaña y no pisa el montaje'] = sequenceList().map((q) => `${q.name}${q.active ? '*' : ''}`).join() === 'Secuencia 1,Al ritmo*' || JSON.stringify(sequenceList())
  checks['el sonido de los videos no tapa la música'] = clips.every((c) => c.muted)
  return { checks, momentos, cambios: cambios.map((s) => Math.round(s * 100) / 100), desfase }
}
