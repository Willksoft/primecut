/** Una pieza del catálogo pasada a capas editables dentro de la aplicación. */
import { graphicTitle } from './model/graphics'
import { commands } from './commands'
import { sleep, state, until } from './selftest-shared'
import { addGraphic, nativeLayers, player, useStore } from './store'

export async function nativePieces(): Promise<object> {
  const checks: Record<string, boolean | string> = {}
  player.seek(0)
  await addGraphic(graphicTitle('cal-booking'))
  await until(() => state().items.some((i) => i.title?.graphic?.kind === 'cal-booking'), 'la pieza en las pistas', 20_000)
  const piece = state().items.find((i) => i.title?.graphic?.kind === 'cal-booking')!
  player.seek(piece.at + 2.8)
  useStore.setState({ selection: [piece.id] })
  await sleep(500)

  const natives = nativeLayers(piece.id)
  await sleep(400)
  const layers = state().items
  const texts = layers.filter((i) => i.title?.text && !i.title.graphic)
  const shapes = layers.filter((i) => i.title?.shape)
  checks.made = natives > 5 || `capas nativas: ${natives} · ${state().notice}`
  checks.texts = texts.some((i) => i.title!.text === 'Elige tu hora') || `textos: ${texts.map((i) => i.title!.text).join(', ')}`
  checks.shapes = shapes.length > 3 || `formas: ${shapes.length}`
  checks.rest = layers.some((i) => i.title?.graphic?.only?.length) || 'no quedó nada como parte de la pieza'
  checks.lanes = new Set(layers.map((i) => i.lane)).size === layers.length || 'dos capas en la misma pista'
  checks.sameTime = layers.every((i) => Math.abs(i.at - piece.at) < 0.001) || 'alguna empieza en otro momento'

  commands.undo()
  await sleep(400)
  checks.undo = (state().items.length === 1 && state().items[0].title?.graphic?.only === undefined) || `quedan ${state().items.length}`

  const failed = Object.entries(checks).filter(([, value]) => value !== true)
  return { checks, natives, layers: layers.length, ...(failed.length ? { error: failed.map(([name, value]) => `${name}: ${value}`).join(' | ') } : {}) }
}
