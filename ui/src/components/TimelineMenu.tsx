import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { commands, setCameraOn, stillCameras } from '../commands'
import { ADJUSTMENT } from '../model/fx'
import { isGap } from '../model/gaps'
import { TAGS, tagById } from '../model/tags'
import { TITLE } from '../model/title'
import { useHint } from '../shortcuts'
import { notify, player, replaceWith, setTrackColor, useStore, enterCompound, enterGroup, withGroups } from '../store'
import { fullNote, saveElement, saveMove, savePack } from '../myLibrary'
import { cachedRanges, clearPrerender, prerender } from '../prerender'
import { addSequence } from '../sequences'
import { GESTOS } from '../model/interfaz-gestos'
import { ponerGesto } from '../interfazUi'
import { useViewerUi } from '../viewerUi'
import { useAnimationDialog } from '../animationTools'
import { saveLottie } from '../lottieLazy'
import { showMacros } from '../macros'
import { canUndoClip, undoClips } from '../clipUndo'
import { askCard } from './inspectorNav'
import type { Tab } from './InspectorParts'

/** Dónde se hizo el clic derecho: en la ventana, en el tiempo y sobre qué. */
export interface MenuAt {
  x: number
  y: number
  time: number
  /** Sin clip: se pulsó en un sitio vacío. */
  clipId: number | null
  /** Se abrió sobre el nombre de una pista (la columna de la izquierda). */
  lane?: number
  /** Se abrió sobre el visor: lleva además lo que se hace con lo elegido allí. */
  viewer?: boolean
}

type Entry = { label: string; run: () => void; disabled?: boolean; hint?: string; danger?: boolean } | 'colores' | null

/** El menú del clic derecho sobre el timeline. */
export function TimelineMenu({ at, close }: { at: MenuAt; close: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const [replacing, setReplacing] = useState(false)
  const [coloring, setColoring] = useState(false)
  const [gesturing, setGesturing] = useState(false)
  const [place, setPlace] = useState({ left: at.x, top: at.y })
  const hint = useHint()
  const { clips, items, tracks, media, order, selection, clipboard } = useStore.getState()

  const item = items.find((i) => i.id === at.clipId)
  const clip = item ?? clips.find((c) => c.id === at.clipId && !isGap(c))
  const info = clip ? media[clip.mediaId]?.info : undefined
  const title = clip?.mediaId === TITLE
  const layer = clip?.mediaId === ADJUSTMENT
  const video = Boolean(info && !info.image && !info.audioOnly)
  const visual = Boolean(clip && !(item && item.lane < 0) && !info?.audioOnly)
  const sound = Boolean(info?.hasAudio || info?.audioOnly)
  const pasteable = clipboard.clips.length + clipboard.items.length > 0
  // Los archivos que pueden ocupar su sitio: sonido por sonido, imagen por imagen.
  const others = clip && info ? order.filter((id) => id !== clip.mediaId && media[id].asset && media[id].info.audioOnly === info.audioOnly) : []

  const from = (work: () => void) => () => {
    close()
    work()
  }
  /** Lo que actúa en el cursor lo hace donde se pulsó. */
  const there = (work: () => void) =>
    from(() => {
      player.seek(at.time)
      work()
    })
  const open = (tab: Tab) => from(() => askCard(tab))
  const hide = () =>
    useStore.setState({ items: items.map((i) => (selection.includes(i.id) ? { ...i, hidden: !item!.hidden } : i)) })
  const camera = Boolean(item?.cam)
  /** Se entró en el grupo de esta capa: lo del grupo actúa solo sobre ella. */
  const inside = Boolean(clip?.group) && clip!.group === useStore.getState().openGroup
  const oneGroup = Boolean(clip?.group) && selection.every((id) => [...clips, ...items].find((c) => c.id === id)?.group === clip!.group)
  /** Fuera del grupo, lo del grupo actúa sobre todas sus capas, aunque solo una esté elegida. */
  const onGroup = (work: () => void) =>
    from(() => {
      const now = useStore.getState().selection
      if (!inside) useStore.setState({ selection: withGroups(now.includes(clip!.id) ? now : [clip!.id]) })
      work()
    })

  // Sobre el visor, lo primero es lo que se hace con el propio elemento: escribirlo, distorsionarlo y dejarlo como estaba.
  const onText = Boolean(item?.title && !item.title.shape && !item.title.graphic)
  const viewerEntries: Entry[] =
    at.viewer && item?.title
      ? [
          onText ? { label: 'Editar el texto', hint: 'Doble clic', run: from(() => useViewerUi.getState().edit(item.id)) } : null,
          { label: 'Distorsionar (mover las esquinas)', run: from(() => useStore.setState({ cornerEdit: item.id })) },
          {
            label: 'Restablecer tamaño, giro e inclinación',
            run: from(() => {
              const ids = new Set([item.id])
              commands.setLook(ids, { zoom: 1, rotate: 0, scaleX: 1, scaleY: 1 })
              if (item.title!.skew) commands.setTitle(ids, { skew: undefined })
            }),
          },
          { label: 'Centrar en el cuadro', run: from(() => commands.setTitle(new Set([item.id]), { x: 0.5, y: 0.5 })) },
          null,
        ]
      : []

  // Dos o más textos elegidos se guardan juntos como un estilo propio: cada uno vuelve a salir en su capa.
  const chosenTexts = items.filter((i) => selection.includes(i.id) && i.title && !i.title.shape && !i.title.graphic)
  const packEntries: Entry[] = chosenTexts.length >= 2 ? [{ label: 'Guardar como mi estilo de textos', run: from(() => {
    const saved = savePack(chosenTexts)
    notify(saved ? `Guardado como «${saved}» en Texto → Estilos (o Animados), categoría «Mis estilos de varios textos».` : fullNote('packs') ?? 'No se pudo guardar ese estilo.', { kind: saved ? 'success' : 'error' })
  }) }] : []

  // Las capas elegidas (textos, formas, piezas y ajustes) se guardan juntas como un elemento o una transición propios, y la animación de una, como movimiento.
  const chosen = items.filter((i) => selection.includes(i.id) && (i.mediaId === TITLE || i.mediaId === ADJUSTMENT))
  const keepEntries: Entry[] = chosen.length
    ? [
        { label: chosen.length > 1 ? `Guardar las ${chosen.length} capas como mi elemento` : 'Guardar la capa como mi elemento', run: from(() => {
          const saved = saveElement(chosen, 'Interfaz', useStore.getState().format === 'auto' ? '16:9' : useStore.getState().format)
          notify(saved ? `Guardado como «${saved}» en Gráficos → De plantillas.` : fullNote('elementos') ?? 'No se pudo guardar ese elemento.', { kind: saved ? 'success' : 'error' })
        }) },
        { label: 'Guardar como mi transición', run: from(() => {
          const saved = saveElement(chosen, 'Transiciones', useStore.getState().format === 'auto' ? '16:9' : useStore.getState().format)
          notify(saved ? `Guardada como «${saved}» en Gráficos → De plantillas → Transiciones.` : fullNote('elementos') ?? 'No se pudo guardar esa transición.', { kind: saved ? 'success' : 'error' })
        }) },
        ...(chosen.length
          ? [{ label: 'Guardar como Lottie…', run: from(() => void saveLottie({ only: new Set(chosen.map((item) => item.id)) })) }]
          : []),
        ...(chosen.length === 1 && (chosen[0].keys?.length ?? 0) >= 2
          ? [{ label: 'Guardar su movimiento como mío', run: from(() => {
              const saved = saveMove(chosen[0])
              notify(saved ? `Guardado como «${saved}» en Animaciones.` : fullNote('movimientos') ?? 'Esa capa no tiene un movimiento de entrada que guardar.', { kind: saved ? 'success' : 'error' })
            }) }]
          : []),
      ]
    : []

  // Sobre el nombre de una pista: su nombre y su color.
  const trackEntries: Entry[] =
    at.lane === undefined
      ? []
      : [
          {
            label: 'Cambiar nombre de la pista…',
            run: from(() => useStore.setState({ dialog: 'rename', naming: { kind: 'track', lane: at.lane! } })),
          },
          { label: 'Color de la pista', run: () => setColoring(true) },
        ]

  // El color de una tarjeta (o de una pista) se aplica a lo elegido.
  const tagTargets = clip ? (selection.includes(clip.id) ? selection : [clip.id]) : []
  const currentTag = at.lane === undefined ? clip?.tag : tracks[at.lane]?.color
  const applyTag = (tag: string | undefined) => {
    if (at.lane !== undefined) setTrackColor(at.lane, tag)
    else if (tagTargets.length) commands.setTag(new Set(tagTargets), tag)
  }

  const animationEntries: Entry[] =
    selection.length > 1
      ? [
          { label: 'Organizar capas…', run: from(() => useAnimationDialog.getState().open('organizar')) },
          { label: 'Animar esto…', run: from(() => useAnimationDialog.getState().open('intencion')) },
          { label: 'Transición entre estados…', run: from(() => useAnimationDialog.getState().open('estados')) },
          null,
        ]
      : []

  const entries: Entry[] = clip
    ? [
        ...animationEntries,
        ...viewerEntries,
        ...packEntries,
        ...keepEntries,
        {
          label: 'Cambiar nombre…',
          run: from(() => useStore.setState({ dialog: 'rename', naming: { kind: 'clip', id: clip.id } })),
        },
        // El color de la tarjeta se elige de un toque; más abajo «Color…» es el color de la imagen.
        'colores',
        { label: 'Deshacer en este clip', disabled: !canUndoClip(clip.id), run: from(() => undoClips([clip.id])) },
        { label: 'Cortar aquí', run: from(() => commands.splitAt(at.time, item?.id)) },
        info ? { label: 'Reemplazar con…', run: () => setReplacing(true) } : null,
        { label: 'Duplicar', hint: hint('Duplicar'), run: from(commands.duplicate) },
        { label: 'Copiar', run: from(commands.copy) },
        { label: 'Cortar al portapapeles', run: from(commands.cut) },
        { label: 'Pegar aquí', disabled: !pasteable, run: there(commands.paste) },
        { label: 'Eliminar', danger: true, run: from(commands.deleteSelection) },
        sound ? { label: clip.muted ? 'Activar el sonido' : 'Silenciar', run: from(commands.toggleMute) } : null,
        !item && info?.hasAudio && !clip.muted ? { label: 'Separar el audio', run: from(commands.detachAudio) } : null,
        selection.length >= 2 && sound ? { label: 'Sincronizar por el sonido', run: from(commands.syncClips) } : null,
        selection.length >= 2 && sound && selection.some((id) => items.some((i) => i.id === id)) ? { label: 'Fundido cruzado del sonido', run: from(commands.crossfadeAudio) } : null,
        pasteable && !title ? { label: 'Pegar aspecto', run: from(() => commands.pasteAttributes('look')) } : null,
        pasteable && sound ? { label: 'Pegar volumen y sonido', run: from(() => commands.pasteAttributes('sound')) } : null,
        { label: 'Aplicar macro…', run: from(() => showMacros(true)) },
        video ? { label: 'Congelar este cuadro', run: there(() => void commands.freeze()) } : null,
        video ? { label: 'Invertir (al revés)', run: from(() => void commands.reverse()) } : null,
        camera ? { label: item!.hidden ? 'Encender la cámara' : 'Apagar la cámara', run: from(() => setCameraOn(new Set(selection.includes(item!.id) ? selection : [item!.id]), Boolean(item!.hidden))) } : null,
        camera ? { label: 'Dejar la cámara quieta', run: from(() => stillCameras(new Set(selection.includes(item!.id) ? selection : [item!.id]))) } : null,
        camera ? { label: 'Propiedades de la cámara…', run: open('video') } : null,
        item && item.lane > 0 && !camera ? { label: item.hidden ? 'Mostrar' : 'Ocultar', run: from(hide) } : null,
        visual && !camera ? { label: 'Gesto de interfaz…', run: () => setGesturing(true) } : null,
        visual && !camera ? { label: 'Animar…', run: open('motion') } : null,
        visual && !title && !camera && !layer && !clip.inner && selection.length <= 1 ? { label: 'Quitar fondo…', run: open('cutout') } : null,
        visual && !title && !camera ? { label: 'Color…', run: open('color') } : null,
        video ? { label: 'Velocidad…', run: open('speed') } : null,
        // En un texto, una forma o una pieza la posición y el tamaño están en «Estilo»; en un video, en «Básico».
        visual && !layer ? { label: 'Posición y tamaño…', run: open(title ? 'style' : 'video') } : null,
        selection.length > 1 && !oneGroup ? { label: 'Agrupar', run: from(commands.group) } : null,
        clip.group && !inside ? { label: 'Editar solo esta capa', hint: 'Doble clic', run: from(() => void enterGroup(clip.id)) } : null,
        clip.group ? { label: inside ? 'Sacar esta capa del grupo' : 'Desagrupar', run: onGroup(commands.ungroup) } : null,
        selection.length > 1 || (clip.group && !inside) ? { label: 'Crear clip compuesto', run: clip.group ? onGroup(commands.compound) : from(commands.compound) } : null,
        clip.inner ? { label: 'Editar dentro', hint: 'Doble clic', run: from(() => void enterCompound(clip.id)) } : null,
        clip.inner ? { label: 'Deshacer clip compuesto', run: from(commands.uncompound) } : null,
        { label: 'Poner marcador aquí', run: there(commands.addMarker) },
      ]
    : at.lane !== undefined
      ? trackEntries
      : [
          { label: 'Pegar aquí', disabled: !pasteable, run: there(commands.paste) },
          { label: 'Poner marcador aquí', run: there(commands.addMarker) },
          { label: 'Añadir texto aquí', run: there(commands.addTitle) },
          { label: 'Importar archivos…', run: from(commands.importVideos) },
          { label: 'Prerenderizar lo marcado', run: from(() => void prerender()) },
          cachedRanges().length ? { label: 'Borrar lo prerenderizado', run: from(clearPrerender) } : null,
          { label: 'Nueva línea de tiempo', run: from(() => addSequence()) },
          { label: 'Duplicar esta línea de tiempo', run: from(() => addSequence(true)) },
        ]

  // El menú no se sale de la ventana.
  useLayoutEffect(() => {
    const box = ref.current!.getBoundingClientRect()
    setPlace({
      left: Math.max(4, Math.min(at.x, window.innerWidth - box.width - 4)),
      top: Math.max(4, Math.min(at.y, window.innerHeight - box.height - 4)),
    })
    ref.current!.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus({ preventScroll: true })
  }, [at, replacing, coloring, gesturing])

  useEffect(() => {
    const outside = (e: Event) => !ref.current?.contains(e.target as Node) && close()
    const key = (e: KeyboardEvent) => {
      // Las teclas son del menú mientras está abierto.
      e.stopPropagation()
      if (e.key === 'Escape') close()
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
      e.preventDefault()
      const buttons = [...ref.current!.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')]
      const now = buttons.indexOf(document.activeElement as HTMLButtonElement)
      buttons[(now + (e.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length]?.focus()
    }
    window.addEventListener('pointerdown', outside, true)
    window.addEventListener('wheel', outside, true)
    window.addEventListener('keydown', key, true)
    window.addEventListener('blur', close)
    return () => {
      window.removeEventListener('pointerdown', outside, true)
      window.removeEventListener('wheel', outside, true)
      window.removeEventListener('keydown', key, true)
      window.removeEventListener('blur', close)
    }
  }, [close])

  return (
    <div ref={ref} className="context-menu glass" role="menu" style={place} onContextMenu={(e) => e.preventDefault()}>
      {gesturing ? (
        <>
          <button role="menuitem" onClick={() => setGesturing(false)}>
            ← Volver
          </button>
          {GESTOS.map((gesture) => (
            <button key={gesture.id} role="menuitem" title={gesture.nota} onClick={from(() => ponerGesto(gesture.id, selection.includes(clip!.id) ? selection : [clip!.id]))}>
              <span>{gesture.nombre}</span>
            </button>
          ))}
        </>
      ) : coloring ? (
        <>
          <button role="menuitem" onClick={() => setColoring(false)}>
            ← Volver
          </button>
          {TAGS.map((tag) => (
            <button key={tag.id} role="menuitem" aria-pressed={currentTag === tag.id} onClick={from(() => applyTag(tag.id))}>
              <i className="tag-dot" style={{ background: tag.color }} aria-hidden />
              <span>{tag.name}</span>
            </button>
          ))}
          <button role="menuitem" aria-pressed={!tagById(currentTag)} onClick={from(() => applyTag(undefined))}>
            <i className="tag-dot none" aria-hidden />
            <span>Sin color</span>
          </button>
        </>
      ) : replacing ? (
        <>
          <button role="menuitem" onClick={() => setReplacing(false)}>
            ‹ Volver
          </button>
          {others.map((id) => (
            <button key={id} role="menuitem" title={media[id].info.name} onClick={from(() => replaceWith(clip!.id, id))}>
              <span>{media[id].info.name}</span>
            </button>
          ))}
          {!others.length && <p>Importa primero el archivo que debe ocupar su sitio.</p>}
        </>
      ) : (
        entries.map((entry) => {
          if (!entry) return null
          if (entry === 'colores')
            return (
              <div key="colores" className="tag-row" role="group" aria-label="Color de la tarjeta">
                {TAGS.map((tag) => (
                  <button key={tag.id} role="menuitemradio" aria-checked={currentTag === tag.id} aria-label={tag.name} title={tag.name} style={{ background: tag.color }} onClick={from(() => applyTag(tag.id))} />
                ))}
                <button role="menuitemradio" className="none" aria-checked={!tagById(currentTag)} aria-label="Sin color" title="Sin color" onClick={from(() => applyTag(undefined))}>
                  ×
                </button>
              </div>
            )
          return (
            <button key={entry.label} role="menuitem" disabled={entry.disabled} data-danger={entry.danger || undefined} onClick={entry.run}>
              <span>{entry.label}</span>
              {entry.hint && <kbd>{entry.hint.replace(/[()]/g, '').trim()}</kbd>}
            </button>
          )
        })
      )}
    </div>
  )
}
