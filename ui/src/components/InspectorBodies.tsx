import { ChromaSection } from './ChromaSection'
import { CutoutSection } from './CutoutSection'
import { ReframeSection, SteadySection } from './MotionTools'
import { SoundFxSection } from './SoundFxSection'
import { CornersSection, MaskSection } from './MaskSection'
import { Properties } from './Properties'
import { CameraControls } from './CameraControls'
import { TextTiming } from './TextTiming'
import { X } from 'lucide-react'
import { commands } from '../commands'
import { isNeutral, type Color } from '../model/color'
import { FILTERS, nameOf, TRANSITIONS } from '../model/fx'
import { type Clip, type Look } from '../model/timeline'
import { STYLES } from '../model/title'
import { removePreset, savePreset } from '../myPresets'
import { MatchColor } from './MatchColor'
import { notify, useStore } from '../store'
import { ColorWheels } from './ColorWheels'
import { CurveEditor } from './CurveEditor'
import { LutFinish } from './Panels'
import { FontPicker } from './FontPicker'
import { PerspectiveControls } from './PerspectiveControls'
import { ElementSound } from './ElementSound'
import { PieceLogo } from './PieceLogo'
import { ShapePhoto } from './PieceMedia'
import { MontageSection } from './MontageSection'
import { GraphicControls } from './GraphicControls'
import { LayerEffects } from './LayerEffects'
import { BackdropControl, MaterialControls } from './MaterialControls'
import { COLORS, CORNERS, CROP, Section } from './InspectorParts'

import type { InspectorCtx } from './inspectorModel'

export function AppliedEffects({ c }: { c: InspectorCtx }) {
  const { first, effectControls, saveMine, text } = c
  if (!text) return null
  return (
      <Section id="fx" title="Efectos puestos" initially used>
        {first.effects?.map((effect) => effectControls(effect))}
        {saveMine()}
      </Section>
  )
}

export function GraphicBody({ c }: { c: InspectorCtx }) {
  const { first, ids, text, slots, single, tab, slider, maskSection, blendSection, information, movement, graphic } = c
  if (!graphic) return null
  return (
      <div role="tabpanel" key={tab}>
        {tab === 'text' && (
          <>
            <GraphicControls part="content" title={text!} ids={ids} slider={slider} />
            {single && <PieceLogo id={first.id} />}
          </>
        )}
        {tab === 'style' && (
          <>
            <LayerEffects title={text!} ids={ids} slider={slider} />
            <GraphicControls part="style" title={text!} ids={ids} slider={slider} />
          </>
        )}
        {tab === 'motion' && (
          <>
            <GraphicControls part="motion" title={text!} ids={ids} slider={slider} />
            {single && <ElementSound id={first.id} />}
            {single && slots.textMotion && <TextTiming key={`timing-${first.id}`} clip={first as Clip} block={slots.asBlock} />}
            {movement}
          </>
        )}
        {tab === 'more' && (
          <>
            <PerspectiveControls title={text!} ids={ids} slider={slider} />
            <GraphicControls part="more" title={text!} ids={ids} slider={slider} />
            {maskSection}
            {blendSection}
            {information}
          </>
        )}
      </div>
  )
}

export function ShapeBody({ c }: { c: InspectorCtx }) {
  const { first, ids, text, slots, shape, single, tab, slider, maskSection, blendSection, shapeControls, information, movement } = c
  if (!shape) return null
  return (
      <div role="tabpanel" key={tab}>
        {tab === 'text' && shape.photo && <ShapePhoto key={first.id} id={first.id} title={text!} slider={slider} />}
        {tab === 'style' && (
          <>
            <MaterialControls title={text!} ids={ids} slider={slider} />
            <BackdropControl title={text!} ids={ids} slider={slider} />
            <LayerEffects title={text!} ids={ids} slider={slider} />
            {shapeControls()}
          </>
        )}
        {tab === 'motion' && (
          <>
            {single && slots.textMotion && <TextTiming key={`timing-${first.id}`} clip={first as Clip} block={slots.asBlock} />}
            {movement}
          </>
        )}
        {tab === 'more' && (
          <>
            <PerspectiveControls title={text!} ids={ids} slider={slider} />
            {maskSection}
            {blendSection}
            {information}
          </>
        )}
      </div>
  )
}

export function TextBody({ c }: { c: InspectorCtx }) {
  const { first, ids, text, slots, single, tab, end, start, slider, toggle, replaceTitle, maskSection, blendSection, information, movement, shape, graphic } = c
  if (!text) return null
  if (shape) return null
  if (graphic) return null
  return (
      <div role="tabpanel" key={tab}>
        {tab === 'text' && (
          <div className="section-body">
            <label className="field">
              <span>Texto</span>
              <textarea
                id="title-text"
                rows={3}
                value={text.text}
                aria-label="Texto en pantalla"
                onFocus={start}
                onChange={(e) => commands.setTitle(new Set([first.id]), { text: e.target.value })}
                onBlur={end}
              />
            </label>
            <label className="row switch">
              <span>Estilo listo</span>
              <select value="" onChange={(e) => commands.applyStyle(STYLES.find((s) => s.id === e.target.value)!.style)}>
                <option value="" disabled>
                  Elegir…
                </option>
                {STYLES.map(({ id, label }) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}
        {tab === 'style' && (
          <>
            <MaterialControls title={text} ids={ids} slider={slider} />
            <BackdropControl title={text} ids={ids} slider={slider} />
            <LayerEffects title={text} ids={ids} slider={slider} />
            <Section id="text" title="Letra" initially>
              <FontPicker value={text.font} onPick={(font) => replaceTitle({ font })} text={text.text} />
              {slider('title-size', 'Tamaño', `${Math.round(text.size * 1000) / 10} %`, 2, 25, 0.5, Math.round(text.size * 200) / 2, (v) =>
                commands.setTitle(ids, { size: v / 100 }),
              )}
              <label className="row switch">
                <span>Color</span>
                <input type="color" value={text.color} onChange={(e) => replaceTitle({ color: e.target.value })} />
              </label>
              {toggle('Negrita', text.bold, () => replaceTitle({ bold: !text.bold }))}
              {toggle('Cursiva', Boolean(text.italic), () => replaceTitle({ italic: !text.italic }))}
              {toggle('Mayúsculas', Boolean(text.uppercase), () => replaceTitle({ uppercase: !text.uppercase }))}
            </Section>
            <Section id="text-place" title="Posición y espaciado" initially>
              <div className="segmented" role="group" aria-label="Alineación">
                {(['left', 'center', 'right'] as const).map((align) => (
                  <button key={align} aria-pressed={text.align === align} onClick={() => replaceTitle({ align })}>
                    {{ left: 'Izquierda', center: 'Centro', right: 'Derecha' }[align]}
                  </button>
                ))}
              </div>
              {slider('title-x', 'Horizontal', `${Math.round(text.x * 100)} %`, 0, 100, 1, Math.round(text.x * 100), (v) => commands.setTitle(ids, { x: v / 100 }))}
              {slider('title-y', 'Altura', `${Math.round(text.y * 100)} %`, 0, 100, 1, Math.round(text.y * 100), (v) => commands.setTitle(ids, { y: v / 100 }))}
              {slider('title-spacing', 'Entrecaracteres', `${Math.round((text.spacing ?? 0) * 100)}`, -10, 100, 1, Math.round((text.spacing ?? 0) * 100), (v) =>
                commands.setTitle(ids, { spacing: v / 100 }),
              )}
              {slider('title-leading', 'Entrelineado', (text.leading ?? 1.25).toFixed(2), 70, 300, 5, Math.round((text.leading ?? 1.25) * 100), (v) =>
                commands.setTitle(ids, { leading: v / 100 }),
              )}
              {slider('title-skew', 'Inclinación', `${Math.round(text.skew ?? 0)}°`, -45, 45, 1, Math.round(text.skew ?? 0), (v) => commands.setTitle(ids, { skew: v || undefined }))}
            </Section>
            <Section id="text-look" title="Contorno, sombra y caja">
              {toggle('Contorno', Boolean(text.outline), () => replaceTitle({ outline: text.outline ? undefined : '#000000' }))}
              {text.outline && (
                <>
                  <label className="row switch">
                    <span>Color del contorno</span>
                    <input type="color" value={text.outline} onChange={(e) => replaceTitle({ outline: e.target.value })} />
                  </label>
                  {slider('title-outline', 'Grosor', `${Math.round((text.outlineWidth ?? 0.1) * 100)}`, 2, 25, 1, Math.round((text.outlineWidth ?? 0.1) * 100), (v) =>
                    commands.setTitle(ids, { outlineWidth: v / 100 }),
                  )}
                </>
              )}
              {toggle('Sombra suave', !text.flat, () => replaceTitle({ flat: text.flat ? undefined : true }))}
              {toggle('Caja de fondo', text.box, () => replaceTitle({ box: !text.box }))}
              {text.box && (
                <>
                  <label className="row switch">
                    <span>Color de la caja</span>
                    <input type="color" value={text.boxColor ?? '#000000'} onChange={(e) => replaceTitle({ boxColor: e.target.value })} />
                  </label>
                  {slider('title-box', 'Opacidad', `${Math.round((text.boxOpacity ?? 0.62) * 100)} %`, 10, 100, 2, Math.round((text.boxOpacity ?? 0.62) * 100), (v) =>
                    commands.setTitle(ids, { boxOpacity: v / 100 }),
                  )}
                </>
              )}
            </Section>
          </>
        )}
        {tab === 'motion' && (
          <>
            {single && slots.textMotion && <TextTiming key={`timing-${first.id}`} clip={first as Clip} block={slots.asBlock} />}
            <h3 className="panel-title">El texto entero</h3>
            {movement}
          </>
        )}
        {tab === 'more' && (
          <>
            <PerspectiveControls title={text!} ids={ids} slider={slider} />
            {maskSection}
            {blendSection}
            {information}
          </>
        )}
      </div>
  )
}

export function ClipBody({ c }: { c: InspectorCtx }) {
  const { first, ids, entry, hasAudio, timed, adjustment, look, on, single, camera, tab, slider, framing, effectControls, saveMine, transformed, cropped, speedButtons, volumeRow, muteButton, text, visual } = c
  if (text) return null
  if (!visual) return null
  return (
      <div role="tabpanel" hidden={tab !== 'video'}>
        {single || adjustment ? null : <MontageSection ids={ids} />}
        {camera && (
          <>
            <Section id="camera" title="Cámara" initially>
              <CameraControls key={`camera-${first.id}`} clip={first as Clip} />
            </Section>
            <Properties key={`camera-props-${first.id}`} clip={first as Clip} />
          </>
        )}
        {!camera && (adjustment || Boolean(first.effects?.length)) && (
          <Section
            // Al poner o quitar uno se vuelve a leer si debe estar abierto.
            key={`fx-${first.effects?.length ?? 0}`}
            id="fx"
            title="Efectos puestos"
            initially
            used={Boolean(first.effects?.length)}
            on={on('effects')}
            onToggle={() => commands.togglePart(ids, 'effects')}
          >
            {adjustment && <p className="note">Actúa sobre todo lo que tiene debajo mientras dura.</p>}
            {!first.effects?.length && <p className="note">Añádelos desde el panel FX.</p>}
            {first.effects?.map((effect) => effectControls(effect))}
            {saveMine()}
          </Section>
        )}
        {entry?.transition && (
          <Section id="transition" title="Transición" initially>
            <label className="row switch">
              <span>Tipo</span>
              <select value={entry.transition.id.split('~')[0]} onChange={(e) => commands.setTransition(e.target.value)}>
                {TRANSITIONS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </label>
            {slider('transition-duration', 'Duración', `${entry.transition.duration.toFixed(1)} s`, 0.2, 3, 0.1, entry.transition.duration, (v) =>
              commands.setTransitionDuration(ids, v),
            )}
            <button className="toggle" onClick={() => commands.removeTransition(ids)}>
              Quitar la transición
            </button>
          </Section>
        )}

        {!adjustment && (
          <>
            <Section
              id="framing"
              title="Posición y tamaño"
              initially
              on={on('transform')}
              onToggle={() => commands.togglePart(ids, 'transform')}
              onReset={transformed ? () => commands.replaceLook(ids, cropped ? { crop: look.crop } : undefined) : undefined}
            >
              {framing('pos-x', 'Posición X', -100, 100, (look.x ?? 0) * 100, ' %', (v) => ({ x: v / 100 }))}
              {framing('pos-y', 'Posición Y', -100, 100, (look.y ?? 0) * 100, ' %', (v) => ({ y: v / 100 }))}
              {framing('zoom', 'Escala', 10, 400, (look.zoom ?? 1) * 100, ' %', (v) => ({ zoom: v / 100 }))}
              {framing('rotate', 'Rotación', -180, 180, look.rotate ?? 0, '°', (v) => ({ rotate: v }))}
              <div className="segmented" role="group" aria-label="Ajuste al cuadro">
                <button
                  aria-pressed={!look.fill}
                  onClick={() => commands.replaceLook(ids, transformed || cropped ? { ...look, fill: false } : undefined)}
                >
                  Ajustar
                </button>
                <button aria-pressed={Boolean(look.fill)} onClick={() => commands.replaceLook(ids, { ...look, fill: true })}>
                  Rellenar
                </button>
              </div>
              <div className="corners" role="group" aria-label="Imagen pequeña en una esquina">
                {CORNERS.map(([label, symbol, x, y]) => (
                  <button key={label} title={label} aria-label={label} onClick={() => commands.replaceLook(ids, { zoom: 0.35, x, y })}>
                    {symbol}
                  </button>
                ))}
                <button onClick={() => commands.replaceLook(ids, undefined)} disabled={!first.look}>
                  Restablecer
                </button>
              </div>
            </Section>
            {(timed || hasAudio) && (
              <div className="section-body basic">
                {timed && speedButtons}
                {hasAudio && (
                  <>
                    <h3 className="panel-title">Sonido</h3>
                    {volumeRow}
                    {muteButton}
                  </>
                )}
              </div>
            )}
          </>
        )}
      </div>
  )
}

export function ColorBody({ c }: { c: InspectorCtx }) {
  const { scope, first, ids, adjustment, on, tab, end, start, slider, visual, text } = c
  if (!visual) return null
  if (text) return null
  return (
      <div role="tabpanel" hidden={tab !== 'color'}>
        {tab === 'color' && <LayerEffects clip={first as Clip} ids={ids} slider={slider} />}
        <button className="toggle" aria-pressed={scope} onClick={() => useStore.setState({ scope: !scope })}>
          {scope ? 'Ocultar la parada RGB' : 'Ver la parada RGB'}
        </button>
        {!adjustment && <MatchColor ids={ids} />}
        <Section
          id="wheels"
          title="Ruedas de color"
          initially
          on={on('color')}
          onToggle={() => commands.togglePart(ids, 'color')}
          onReset={!isNeutral(first.color) ? () => commands.resetColor(ids) : undefined}
        >
          <ColorWheels color={first.color} onStart={start} onChange={(change: Partial<Color>) => commands.setColor(ids, change)} onEnd={end} />
        </Section>
        <Section id="color" title="Ajustes" initially>
          {COLORS.map(([key, label]) =>
            slider(`color-${key}`, label, `${Math.round((first.color?.[key] ?? 0) * 100)}`, -100, 100, 1, Math.round((first.color?.[key] ?? 0) * 100), (v) =>
              commands.setColor(ids, { [key]: v / 100 }),
            ),
          )}
          <button className="toggle" onClick={() => commands.resetColor(ids)} disabled={isNeutral(first.color)}>
            Restablecer color
          </button>
        </Section>
        {first.filter && (
          <Section id="filter" title={`LUT · ${nameOf(FILTERS, first.filter.id)}`} initially>
            {slider('filter-amount', 'Intensidad', `${Math.round(first.filter.amount * 100)} %`, 5, 100, 5, Math.round(first.filter.amount * 100), (v) =>
              commands.setFilterAmount(ids, v / 100),
            )}
            <LutFinish id={first.filter.id} />
            <button className="toggle" onClick={() => commands.setFilter(null)}>
              Quitar el LUT
            </button>
          </Section>
        )}
      </div>
  )
}

export function AudioBody({ c }: { c: InspectorCtx }) {
  const { chosen, first, ids, visual, timed, music, ducking, level, slider, toggle, fade, toggleDuck, speedButtons, volumeRow, muteButton, hasAudio } = c
  if (!hasAudio) return null
  return (
      <div role="tabpanel">
        {!visual && timed && <div className="section-body">{speedButtons}</div>}
        <Section id="audio" title="Volumen" initially>
          {volumeRow}
          {muteButton}
          {chosen.length === 1 && (
            <button className="toggle" onClick={() => commands.addPoint(first.id)} title="También con Alt+clic sobre la onda del clip">
              Punto de volumen en el cursor
            </button>
          )}
          {chosen.some((c) => c.points?.length) && (
            <button className="toggle" onClick={() => commands.clearPoints(ids)}>
              Quitar los puntos
            </button>
          )}
          {fade('fadeIn', 'Fundido entrada')}
          {fade('fadeOut', 'Fundido salida')}
          {music && (
            <>
              {toggle('Bajar cuando hay voz', ducking, toggleDuck)}
              {ducking && slider('duck-level', 'Mientras hablan', `${level} %`, 5, 80, 5, level, (v) => commands.adjust(ids, { duckLevel: v / 100 }))}
            </>
          )}
        </Section>
        <Section id="audio-voice" title="Voz, ecualizador y compresor">
          <SoundFxSection key={`${first.id}-${(first as Clip).mediaId}`} clip={first as Clip} />
        </Section>
        <Section id="audio-fix" title="Mejorar" initially>
          <button className="toggle" onClick={commands.matchLoudness} title="Ajusta el volumen para que todos los elegidos suenen parecido">
            Igualar volumen
          </button>
          <button className="toggle" onClick={commands.reduceNoise} title="Crea una copia con el ruido de fondo reducido">
            Reducir ruido
          </button>
        </Section>
      </div>
  )
}

export function MotionBody({ c }: { c: InspectorCtx }) {
  const { visual, tab, movement, text } = c
  if (text) return null
  return (
      <div role="tabpanel" hidden={tab !== 'motion'}>
        {visual && tab === 'motion' && movement}
      </div>
  )
}

export function MoreBody({ c }: { c: InspectorCtx }) {
  const { presets, chosen, first, ids, connected, info, visual, timed, adjustment, crop, on, tab, framing, blendSection, cropped, information, text } = c
  if (text) return null
  return (
      <div role="tabpanel" hidden={tab !== 'more'}>
        {!adjustment && visual && (
          <>
            {chosen.length === 1 && !first.inner && (
              <Section id="cutout" title="Quitar fondo (personas)" initially>
                <CutoutSection key={`${first.id}-${(first as Clip).mediaId}`} clip={first as Clip} />
              </Section>
            )}

            {chosen.length === 1 && !first.inner && (
              <Section id="chroma" title="Croma (pantalla verde)">
                <ChromaSection key={first.id} clip={first as Clip} />
              </Section>
            )}

            {chosen.length === 1 && !first.inner && (
              <>
                <Section id="mask" title="Máscara">
                  <MaskSection key={first.id} clip={first as Clip} />
                </Section>
                <Section id="corners" title="Esquinas (perspectiva)">
                  <CornersSection key={first.id} clip={first as Clip} />
                </Section>
              </>
            )}

            {chosen.length === 1 && info && !info.image && (
              <Section id="steady" title="Estabilizar y obturador">
                <SteadySection key={`${first.id}-${(first as Clip).mediaId}`} clip={first as Clip} />
              </Section>
            )}
            {!connected && !first.inner && (
              <Section id="reframe" title="Reencuadre automático">
                <ReframeSection />
              </Section>
            )}

            {!first.inner && <Section
              id="crop"
              title="Recortar"
              on={on('crop')}
              onToggle={() => commands.togglePart(ids, 'crop')}
              onReset={cropped ? () => commands.setLook(ids, { crop: [0, 0, 0, 0] }) : undefined}
            >
              {CROP.map((label, side) =>
                framing(`crop-${side}`, label, 0, 45, crop[side] * 100, ' %', (v) => ({
                  crop: crop.map((c, i) => (i === side ? v / 100 : c)) as Look['crop'],
                })),
              )}
            </Section>}
          </>
        )}
        {timed && (
          <Section id="curve" title="Curva de velocidad y cuadros">
            <CurveEditor curve={first.curve} onChange={(curve) => commands.setCurve(ids, curve)} />
            {visual && (
              <>
                <button className="toggle" onClick={() => void commands.freeze()}>
                  Congelar el cuadro del cursor
                </button>
                <button className="toggle" onClick={() => void commands.reverse()}>
                  Invertir (al revés)
                </button>
              </>
            )}
          </Section>
        )}
        {visual && blendSection}
        {visual && !adjustment && (
          <div className="inspector-foot">
            <div className="presets-row">
              {presets.length > 0 && (
                <select value="" aria-label="Aplicar un preajuste" onChange={(e) => commands.applyPreset(ids, presets.find((p) => p.name === e.target.value)!.values)}>
                  <option value="" disabled>
                    Aplicar preajuste…
                  </option>
                  {presets.map((p) => (
                    <option key={p.name}>{p.name}</option>
                  ))}
                </select>
              )}
              <button className="secondary" onClick={() => notify(`Guardado como «${savePreset(first as Clip)}».`)}>
                Guardar preajuste
              </button>
              {presets.length > 0 && (
                <button className="icon" onClick={() => removePreset(presets.at(-1)!.name)} title={`Borrar «${presets.at(-1)!.name}»`} aria-label="Borrar el último preajuste">
                  <X size={12} />
                </button>
              )}
            </div>
          </div>
        )}
        {information}
      </div>
  )
}
