/** El panel derecho: arriba qué es lo elegido y el buscador; debajo, una sola columna de tarjetas. */
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Search, X } from '../icons'
import { saveElement, notify } from '../store'
import { undoClips } from '../clipUndo'
import { commands } from '../commands'
import { length, type Clip } from '../model/timeline'
import { savePreset } from '../myPresets'
import { saveStyle } from '../myStyles'
import { TextStudio, Touches } from './TextStudio'
import { MoreMenu } from './MoreMenu'
import { timecode } from './format'
import { InspectorSearch, Montage } from './InspectorParts'
import { OrganizeActions } from './OrganizeActions'
import { touchedCard, useAskedCard, useCardSearch } from './inspectorNav'

import { useInspector } from './inspectorModel'
import { ClipCards } from './InspectorBodies'
import { TitleCards } from './InspectorTitles'

/** Solo aparece cuando hay clips elegidos. */
export function Inspector() {
  const c = useInspector()
  const body = useRef<HTMLDivElement>(null)
  const [query, setQuery] = useState('')
  const none = useCardSearch(body, query)
  // Otro tipo de capa, otro modo u otra búsqueda: se empieza por arriba (entre dos del mismo tipo se queda donde estaba).
  const kindShown = c && `${c.kind}|${c.studio}|${query}`
  useLayoutEffect(() => {
    if (body.current) body.current.scrollTop = 0
  }, [kindShown])
  useAskedCard(body)
  // Lo buscado para una capa no vale para la siguiente.
  const picked = c?.first.id
  useEffect(() => setQuery(''), [picked])

  if (!c) return null
  const { setEditorMode, chosen, first, ids, visual, text, adjustment, shape, graphic, plainText, studio, kind, name, maskSection } = c
  return (
    <aside className="inspector" aria-label="Inspector">
      <div className="inspector-top">
        {/* El nombre propio y el color de la tarjeta se cambian con el clic derecho sobre la capa. */}
        <div className="inspector-name">
          <h2 title={name}>{name}</h2>
          {name !== kind && <span className="inspector-kind">{kind}</span>}
          <output>{timecode(chosen.reduce((sum, c) => sum + length(c), 0))}</output>
          <MoreMenu
            items={[
              ...(chosen.every((c) => c.title || c.inner) ? [{ label: 'Guardar como elemento', run: () => saveElement() }] : []),
              ...(text && !shape && !graphic ? [{ label: 'Guardar como mi estilo', run: () => notify(`Guardado como «${saveStyle(text, (first as Clip).blend)}» en el panel Texto.`) }] : []),
              ...(visual && !text && !adjustment ? [{ label: 'Guardar preajuste', run: () => notify(`Guardado como «${savePreset(first as Clip)}».`) }] : []),
              { label: 'Deshacer en este clip', run: () => undoClips([...ids]) },
              { label: 'Duplicar', run: commands.duplicate },
              { label: 'Eliminar', run: commands.deleteSelection },
            ]}
          />
        </div>
        <label className="search inspector-search">
          <Search size={13} aria-hidden />
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar un ajuste…" aria-label="Buscar un ajuste" />
          {query && (
            <button type="button" className="icon" onClick={() => setQuery('')} aria-label="Borrar la búsqueda">
              <X size={11} aria-hidden />
            </button>
          )}
        </label>
        {plainText && (
          <div className="editor-switch" role="group" aria-label="Cómo editar el texto">
            <button aria-pressed={studio} onClick={() => setEditorMode('studio')} title="Controles visuales, sin fotogramas clave">
              Editor
            </button>
            <button aria-pressed={!studio} onClick={() => setEditorMode('advanced')} title="Fotogramas clave, propiedades y todos los ajustes">
              Avanzado
            </button>
          </div>
        )}
      </div>

      <div className={studio ? 'inspector-body studio-host' : 'inspector-body'} ref={body} onPointerDownCapture={touchedCard} onFocusCapture={touchedCard}>
        <InspectorSearch.Provider value={query.trim()}>
          {studio ? (
            <TextStudio key={first.id} clip={first as Clip} mask={maskSection} />
          ) : (
            // Otra capa, otras tarjetas: nada de lo escrito o abierto dentro pasa de una a otra.
            <div className="cards" key={first.id}>
              <Montage ids={ids} />
              <OrganizeActions />
              {text ? <TitleCards c={c} /> : <ClipCards c={c} />}
              {plainText && <Touches clip={first as Clip} />}
            </div>
          )}
        </InspectorSearch.Provider>
        {none && <p className="note">Ningún ajuste se llama «{query.trim()}».</p>}
      </div>
    </aside>
  )
}
