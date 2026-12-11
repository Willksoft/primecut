/** Textos, formas y voz: lo que se suelta desde los paneles y la voz leída. Parte del almacén (store.ts, que lo vuelve a exportar). */
import { avoiding } from './model/locks'
import { connect, flush, type Item } from './model/connected'
import { duration, length, type Clip } from './model/timeline'
import { styled, TITLE } from './model/title'
import { fromPreset, withAnimator } from './model/animators'
import { shaped } from './model/shapes'
import { base, isBlank } from './model/background'
import { usePrefs } from './preferences'
import { platform } from './platform'
import { adopt } from './projectFiles'
import { addGraphic, ensureCanvas, makeRoom } from './additions'
import { commit, dismiss, get, notify, player, snapTime, useStore } from './store'

/** Pone una forma de 3 s en el cursor, encima de lo que haya. */
export function addShape(kind: string, look?: string, anim?: string): void {
  dropText({ shape: shaped(kind, look, anim) }, player.time, 0)
}

/** Lo que se arrastra desde el panel de texto: un estilo, una animación o una forma. */
export interface TextDrag {
  /** Una forma o un gráfico entero, listo para poner. */
  shape?: NonNullable<Clip['title']>
  style?: Omit<NonNullable<Clip['title']>, 'text'>
  animation?: { kind: 'animIn' | 'animOut' | 'animLoop'; id: string }
  /** Un ajuste de animador de letras (ver animators.ts), para entrar o para salir. */
  animator?: { preset: string; mode: 'in' | 'out' }
  /** El modo de fusión que lleva el texto con lo de debajo (ver blend.ts). */
  blend?: string
}

/**
 * Suelta un texto del panel en el timeline. Una animación soltada sobre un texto se
 * le pone a ese; en cualquier otro caso se crea uno de 3 s donde se suelta.
 */
export function dropText({ style, animation, animator, shape, blend }: TextDrag, time: number, lane: number): void {
  if (shape?.graphic) return void addGraphic(shape, time, lane)
  // Lo recién puesto enseña sus ajustes, no la pestaña que hubiera.
  if (!animation && !animator) useStore.setState({ inspectorTab: 'text' })
  const { clips, items, tracks } = get()
  if (!clips.length) return void (ensureCanvas() && dropText({ style, animation, animator, shape, blend }, 0, lane))
  player.pause()
  const motion = animation ? { [animation.kind]: animation.id } : {}
  const under = items.find((i) => i.title && !i.title.shape && i.lane === lane && time >= i.at && time < i.at + length(i))
  if ((animation || animator) && under) {
    const made = animator && fromPreset(animator.preset, under.from, length(under), animator.mode)
    const next = items.map((i) => (i.id === under.id ? { ...i, title: made ? withAnimator({ ...i.title!, ...motion }, made) : { ...i.title!, ...motion } } : i))
    commit(clips, { items: next, selection: [under.id], time: player.time })
    return
  }
  const at = snapTime(Math.min(time, Math.max(0, duration(clips) - 0.1)))
  const base = shape ?? (style ? { ...style, text: 'Escribe aquí' } : styled('title', 'Escribe aquí'))
  const placed = avoiding(tracks, items, (list) => {
    // Encima del video: soltado en la principal o en las de audio, va a la primera libre de arriba.
    const seconds = usePrefs.getState().textSeconds
    const result = connect(list, TITLE, seconds, (lane > 0 ? flush(list, lane, at, seconds) : null) ?? at, false, lane > 0 ? lane : undefined)
    const made = animator && fromPreset(animator.preset, result.added.from, seconds, animator.mode)
    const added: Item = { ...result.added, muted: true, ...(blend ? { blend } : {}), title: made ? withAnimator({ ...base, ...motion }, made) : { ...base, ...motion } }
    return { items: result.items.map((i) => (i.id === added.id ? added : i)), added }
  })
  if (commit(clips, { items: placed.items, selection: [placed.added.id], time: player.time })) void makeRoom(items)
}

/** Un texto leído por una voz de Windows, colocado en el cursor. */
export async function narrate(text: string, voice: string, rate: number): Promise<void> {
  const at = player.time
  notify('Creando la voz…', { kind: 'busy', key: 'narrate' })
  try {
    const made = await platform.speak(text, voice, rate)
    await adopt(made)
    for (let waited = 0; waited < 600 && !get().media[made.id]?.asset; waited++) await new Promise((resolve) => setTimeout(resolve, 50))
    const length = get().media[made.id]?.asset?.media.duration
    if (!length) throw new Error('No se pudo abrir la voz creada.')
    // Sin nada montado, el fondo por defecto se alarga para que quepa la voz entera.
    if (isBlank(get().clips, get().items) && length > duration(get().clips)) commit([base(Math.ceil(length))], { items: get().items })
    const { clips, items } = get()
    const start = Math.min(at, Math.max(0, duration(clips) - 0.1))
    const placed = connect(items, made.id, Math.min(length, duration(clips) - start), start, true)
    dismiss('narrate')
    commit(clips, { items: placed.items, selection: [placed.added.id], time: start })
    if (length > duration(clips) - start + 0.2) notify('La voz es más larga que el video: alarga el timeline para oírla entera.')
  } catch (e) {
    dismiss('narrate')
    notify((e as Error).message, { kind: 'error' })
  }
}
