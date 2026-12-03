import { saveElement } from '../store'
import { commands } from '../commands'
import { length, type Clip } from '../model/timeline'
import { savePreset } from '../myPresets'
import { saveStyle } from '../myStyles'
import { notify } from '../store'
import { TextStudio, Touches } from './TextStudio'
import { MoreMenu } from './MoreMenu'
import { timecode } from './format'
import { Montage, TABS } from './InspectorParts'
import { InspectorIdentity } from './InspectorIdentity'

import { useInspector } from './inspectorModel'
import { AppliedEffects, GraphicBody, ShapeBody, TextBody, ClipBody, ColorBody, AudioBody, MotionBody, MoreBody } from './InspectorBodies'

export function Inspector() {
  const c = useInspector()
  if (!c) return null
  const { setEditorMode, setWanted, chosen, first, ids, hasAudio, info, visual, text, adjustment, shape, graphic, single, plainText, studio, tabs, tab, opening, kind } = c
  return (
    <aside className="inspector" aria-label="Inspector">
      <div className="inspector-top">
        <div className="inspector-name">
          <h2>{kind}</h2>
          <output>{timecode(chosen.reduce((sum, c) => sum + length(c), 0))}</output>
          <MoreMenu
            items={[
              ...(chosen.every((c) => c.title || c.inner) ? [{ label: 'Guardar como elemento', run: () => saveElement() }] : []),
              ...(text && !shape && !graphic ? [{ label: 'Guardar como mi estilo', run: () => notify(`Guardado como «${saveStyle(text, (first as Clip).blend)}» en el panel Texto.`) }] : []),
              ...(visual && !text && !adjustment ? [{ label: 'Guardar preajuste', run: () => notify(`Guardado como «${savePreset(first as Clip)}».`) }] : []),
              { label: 'Duplicar', run: commands.duplicate },
              { label: 'Eliminar', run: commands.deleteSelection },
            ]}
          />
        </div>
        <InspectorIdentity
          id={single ? first.id : undefined}
          name={single ? first.name : undefined}
          tag={chosen.every((c) => c.tag === first.tag) ? first.tag : undefined}
          automatic={info?.name ?? text?.text ?? 'El de siempre'}
          ids={ids}
        />
        {single && (info?.name ?? text?.text) && <p className="name">{info?.name ?? text?.text}</p>}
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
        {!studio && (
        <div className="inspector-tabs" role="tablist" aria-label="Ajustes">
          {tabs.map((id) => {
            const Icon = TABS[id][1]
            return (
              <button key={id} role="tab" aria-selected={tab === id} onClick={() => setWanted(id)} aria-label={TABS[id][0]}>
                <Icon size={16} aria-hidden />
                <span>{TABS[id][0]}</span>
              </button>
            )
          })}
        </div>
        )}
      </div>

      {studio && (
        <div className="inspector-body studio-host">
          <TextStudio key={first.id} clip={first as Clip} />
        </div>
      )}
      {!studio && (
      <div className="inspector-body" data-tab={tab}>
        {opening && <Montage ids={ids} />}
        {plainText && (tab === 'text' || tab === 'motion') && <Touches clip={first as Clip} />}

        {text && tab === 'style' && Boolean(first.effects?.length) && <AppliedEffects c={c} />}

        {graphic && <GraphicBody c={c} />}

        {shape && <ShapeBody c={c} />}

        {text && !shape && !graphic && <TextBody c={c} />}

        {!text && visual && <ClipBody c={c} />}

        {visual && !text && <ColorBody c={c} />}

        {hasAudio && tab === 'audio' && <AudioBody c={c} />}

        {!text && <MotionBody c={c} />}

        {!text && <MoreBody c={c} />}
      </div>
      )}
    </aside>
  )
}
