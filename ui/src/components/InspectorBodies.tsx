/** Las tarjetas del panel derecho para videos, fotos, sonidos, capas de efectos y cámaras. */
import { useSyncExternalStore, type ReactNode } from 'react'
import { ChromaSection } from './ChromaSection'
import { CutoutSection } from './CutoutSection'
import { CleanSection, SphereSection } from './CleanSection'
import { CoverSection, ReframeSection, SteadySection } from './MotionTools'
import { SoundFxSection } from './SoundFxSection'
import { CornersSection } from './MaskSection'
import { StyleSection } from './StyleSection'
import { Properties } from './Properties'
import { CameraControls } from './CameraControls'
import {
  Activity,
  ArrowDownLeft,
  ArrowDownRight,
  ArrowUpLeft,
  ArrowUpRight,
  Blend,
  Blocks,
  Brackets,
  Camera,
  ColorRing,
  Crosshair,
  Layers,
  Pipette,
  Scissors,
  Sparkles,
  Sphere,
  Transition,
  Video,
  Volume2,
  X,
} from '../icons'
import { applyFluid } from '../clipTools'
import { slowestOf } from '../model/fluid'
import { commands, keyMoment } from '../commands'
import { valueAt } from '../model/audio'
import { showLibrary } from '../layout'
import { isNeutral, type Color } from '../model/color'
import { FILTERS, nameOf, TRANSITIONS } from '../model/fx'
import { speedOf, type Clip, type Look } from '../model/timeline'
import { removePreset, savePreset } from '../myPresets'
import { MatchColor } from './MatchColor'
import { VstSection } from './VstSection'
import { hosted } from '../platform'
import { notify, player, useStore } from '../store'
import { ColorCurves } from './ColorCurves'
import { ColorWheels } from './ColorWheels'
import { CurveEditor } from './CurveEditor'
import { LutFinish } from './Panels'
import { EffectPicker } from './EffectPicker'
import { LayerEffects } from './LayerEffects'
import { MontageSection } from './MontageSection'
import { CardTabs, COLORS, CORNERS, CROP, Section } from './InspectorParts'

import type { InspectorCtx } from './inspectorModel'
import { GridTransitionControls } from './GridControls'
import { ResetButton } from './ResetButton'

const CORNER_ICONS = [ArrowUpLeft, ArrowUpRight, ArrowDownLeft, ArrowDownRight]

/** Los efectos puestos, el montaje de varios, la cámara, la transición y dónde está la imagen. */
function PlaceCards({ c }: { c: InspectorCtx }) {
  const { first, ids, entry, adjustment, look, on, single, camera, slider, framing, effectControls, saveMine, transformed, cropped } = c
  return (
    <>
      {!single && !adjustment && (
        <Section id="montage" ask="video" title="Montaje" icon={Blocks} initially keywords="pantalla dividida cortes al ritmo">
          <MontageSection ids={ids} />
        </Section>
      )}
      {camera && (
        <>
          <Section id="camera" ask="video" title="Cámara" icon={Camera} initially>
            <CameraControls key={`camera-${first.id}`} clip={first as Clip} />
          </Section>
          <Section id="camera-props" ask="video" title="Propiedades de la cámara" icon={Crosshair} initially keywords="curva claves">
            <Properties key={`camera-props-${first.id}`} clip={first as Clip} />
          </Section>
        </>
      )}
      {!camera && (
        <Section
          // Al poner o quitar uno se vuelve a leer si debe estar abierto.
          key={`fx-${first.effects?.length ?? 0}`}
          id="fx"
          ask="video"
          title="Efectos puestos"
          icon={Sparkles}
          initially={adjustment || Boolean(first.effects?.length)}
          used={Boolean(first.effects?.length)}
          on={on('effects')}
          onToggle={() => commands.togglePart(ids, 'effects')}
          keywords="añadir efecto desenfoque resplandor viñeta grano pixelar espejo after effects lista orden ojo"
        >
          {adjustment && <p className="note">Actúa sobre todo lo que tiene debajo mientras dura.</p>}
          {first.effects?.map((effect) => effectControls(effect))}
          <EffectPicker ids={ids} worn={first.effects?.map((e) => e.id) ?? []} />
          {saveMine()}
        </Section>
      )}
      {entry?.transition && !camera && (
        <Section id="transition" ask="video" title="Transición" icon={Transition} initially>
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
          <GridTransitionControls id={entry.transition.id} />
          {slider('transition-duration', 'Duración', `${entry.transition.duration.toFixed(1)} s`, 0.2, 3, 0.1, entry.transition.duration, (v) =>
            commands.setTransitionDuration(ids, v),
          )}
          <button className="toggle" onClick={() => commands.removeTransition(ids)}>
            Quitar la transición
          </button>
        </Section>
      )}
      {!adjustment && !camera && (
        <Section
          id="framing"
          ask="video"
          title="Transformar"
          icon={Crosshair}
          keywords="posición tamaño escala rotación ajustar rellenar esquina"
          initially
          on={on('transform')}
          onToggle={() => commands.togglePart(ids, 'transform')}
          onReset={transformed ? () => commands.replaceLook(ids, cropped ? { crop: look.crop } : undefined) : undefined}
        >
          {framing('zoom', 'Escala', 10, 400, (look.zoom ?? 1) * 100, ' %', (v) => ({ zoom: v / 100 }))}
          {framing('pos-x', 'Posición X', -100, 100, (look.x ?? 0) * 100, ' %', (v) => ({ x: v / 100 }))}
          {framing('pos-y', 'Posición Y', -100, 100, (look.y ?? 0) * 100, ' %', (v) => ({ y: v / 100 }))}
          {framing('rotate', 'Rotación', -180, 180, look.rotate ?? 0, '°', (v) => ({ rotate: v }))}
          <div className="corners" role="group" aria-label="Imagen pequeña en una esquina">
            {CORNERS.map(([label, , x, y], at) => {
              const Icon = CORNER_ICONS[at]
              return (
                <button key={label} title={label} aria-label={label} onClick={() => commands.replaceLook(ids, { zoom: 0.35, x, y })}>
                  <Icon size={15} aria-hidden />
                </button>
              )
            })}
            <ResetButton className="reset-corners" label="Restablecer la imagen" onClick={() => commands.replaceLook(ids, undefined)} disabled={!first.look} />
          </div>
          <div className="segmented" role="group" aria-label="Ajuste al cuadro">
            <button aria-pressed={!look.fill} onClick={() => commands.replaceLook(ids, transformed || cropped ? { ...look, fill: false } : undefined)}>
              Ajustar
            </button>
            <button aria-pressed={Boolean(look.fill)} onClick={() => commands.replaceLook(ids, { ...look, fill: true })}>
              Rellenar
            </button>
          </div>
        </Section>
      )}
    </>
  )
}

/** Volumen, fundidos, voz y arreglos: todo lo del sonido en una sola tarjeta. */
function SoundCard({ c }: { c: InspectorCtx }) {
  const { chosen, first, ids, muted, volume, music, ducking, level, slider, toggle, fade, toggleDuck, volumeRow, muteButton, hasAudio } = c
  const { pans, pan: still = 0 } = first as Clip
  // Con puntos de balance, el deslizador enseña el del cursor según se mueve.
  const time = useSyncExternalStore(
    (changed) => player.subscribe(changed),
    () => (pans?.length ? player.time : 0),
  )
  if (!hasAudio) return null
  const pan = Math.round((pans?.length ? valueAt(pans, keyMoment(first.id, time) ?? first.from) : still) * 100)
  return (
    <Section
      id="sound"
      ask="audio"
      title="Sonido"
      icon={Volume2}
      initially
      used={muted || volume !== 100 || Boolean(first.fadeIn || first.fadeOut) || pan !== 0 || Boolean(pans?.length)}
      keywords="volumen balance panorama izquierda derecha silenciar fundido voz ecualizador compresor graves agudos mejorar igualar ruido plugin vst efecto reverb"
    >
      <CardTabs
        id="sound"
        label="Qué hacer con el sonido"
        pages={[
          [
            'volume',
            'Volumen',
            () => (
              <div className="section-body">
                {volumeRow}
                {slider(
                  'pan',
                  'Balance',
                  pan === 0 ? 'Centro' : `${pan < 0 ? 'Izq.' : 'Der.'} ${Math.abs(pan)} %`,
                  -100,
                  100,
                  5,
                  pan,
                  (v) => commands.setPan(ids, v / 100),
                )}
                {fade('fadeIn', 'Fundido entrada')}
                {fade('fadeOut', 'Fundido salida')}
                {music && (
                  <>
                    {toggle('Bajar cuando hay voz', ducking, toggleDuck)}
                    {ducking && slider('duck-level', 'Mientras hablan', `${level} %`, 5, 80, 5, level, (v) => commands.adjust(ids, { duckLevel: v / 100 }))}
                  </>
                )}
                {muteButton}
                {chosen.length === 1 && (
                  <button className="toggle" onClick={() => commands.addPoint(first.id)} title="También con Alt+clic sobre la onda del clip">
                    Punto de volumen
                  </button>
                )}
                <button className="toggle" onClick={() => commands.addPan(ids)} title="Pon dos o más y cambia el balance en cada uno: el sonido pasa de un lado al otro">
                  Punto de balance
                </button>
                {chosen.some((c) => (c as Clip).pans?.length) && (
                  <button className="toggle" onClick={() => commands.clearPans(ids)}>
                    Quitar los de balance
                  </button>
                )}
                {chosen.some((c) => c.points?.length) && (
                  <button className="toggle" onClick={() => commands.clearPoints(ids)}>
                    Quitar los puntos
                  </button>
                )}
              </div>
            ),
          ],
          ['voice', 'Voz y EQ', () => <SoundFxSection key={`${first.id}-${(first as Clip).mediaId}`} clip={first as Clip} />],
          ...(hosted ? [vstPage(first as Clip)] : []),
          [
            'fix',
            'Mejorar',
            () => (
              <div className="section-body">
                <button className="toggle" onClick={commands.matchLoudness} title="Ajusta el volumen para que todos los elegidos suenen parecido">
                  Igualar volumen
                </button>
                <button className="toggle" onClick={commands.reduceNoise} title="Crea una copia con el ruido de fondo reducido">
                  Reducir ruido
                </button>
              </div>
            ),
          ],
        ]}
      />
    </Section>
  )
}

/** Velocidad: la normal o una curva, con congelar e invertir. */
function SpeedCard({ c }: { c: InspectorCtx }) {
  const { first, ids, visual, timed, speedButtons } = c
  if (!timed) return null
  return (
    <Section
      id="speed"
      ask="speed"
      title="Velocidad"
      icon={Activity}
      initially
      used={Boolean(first.curve) || speedOf(first) !== 1}
      keywords="curva rápida cámara lenta fluida fotogramas intermedios congelar cuadro invertir al revés"
      extra={<span className="card-value">{first.curve ? 'Curva' : `${speedOf(first)}×`}</span>}
    >
      <CardTabs
        id="speed"
        label="Cómo cambiar la velocidad"
        pages={[
          ['normal', 'Normal', () => <div className="section-body">{speedButtons}</div>],
          ['curve', 'Curva', () => <CurveEditor curve={first.curve} onChange={(curve) => commands.setCurve(ids, curve)} />, Boolean(first.curve)],
        ]}
      />
      {visual && (
        <div className="card-pair">
          <button className="toggle" onClick={() => void commands.freeze()} title="Congela el cuadro que está en el cursor">
            Congelar cuadro
          </button>
          <button className="toggle" onClick={() => void commands.reverse()} title="El clip se ve al revés">
            Invertir
          </button>
        </div>
      )}
      {visual && (first.fluid || slowestOf(first) < 0.999) && (
        <div className="card-pair">
          {first.fluid ? (
            <button className="toggle" aria-pressed onClick={() => void applyFluid(null)} title="Vuelve al video original">
              Quitar fluidez
            </button>
          ) : (
            <>
              <button className="toggle" onClick={() => void applyFluid('motion')} title="Calcula los fotogramas que faltan siguiendo el movimiento. Lo más suave, pero tarda">
                Suavizar
              </button>
              <button className="toggle" onClick={() => void applyFluid('blend')} title="Funde un fotograma con el siguiente. Rápido">
                Fundir
              </button>
            </>
          )}
        </div>
      )}
    </Section>
  )
}

/** La pestaña de plugins VST (solo dentro de la aplicación). */
const vstPage = (clip: Clip): [string, string, () => ReactNode, boolean] => [
  'vst',
  'VST',
  () => <VstSection key={`${clip.id}-${clip.mediaId}`} clip={clip} />,
  Boolean(clip.vst),
]

/** Color: los ajustes, las ruedas, el LUT y los efectos de la capa. */
function ColorCard({ c }: { c: InspectorCtx }) {
  const { scope, first, ids, adjustment, on, end, start, slider } = c
  const neutral = isNeutral(first.color)
  return (
    <Section
      id="color-card"
      ask="color"
      title="Color"
      icon={ColorRing}
      initially
      on={on('color')}
      onToggle={() => commands.togglePart(ids, 'color')}
      onReset={!neutral ? () => commands.resetColor(ids) : undefined}
      used={!neutral}
      keywords="exposición contraste saturación temperatura tinte tono ruedas curvas lut efectos de capa parada rgb histograma vectorscopio medidores igualar"
    >
      <button className="toggle" aria-pressed={scope} onClick={() => useStore.setState({ scope: !scope })}>
        <Pipette size={14} aria-hidden /> {scope ? 'Ocultar los medidores' : 'Ver los medidores'}
      </button>
      {!adjustment && <MatchColor ids={ids} />}
      <CardTabs
        key={first.id}
        id="color"
        label="Qué color tocar"
        jump={['lut', first.filter?.id]}
        pages={[
          [
            'adjust',
            'Ajustar',
            () => (
              <div className="section-body">
                {COLORS.map(([key, label]) =>
                  slider(`color-${key}`, label, `${Math.round((first.color?.[key] ?? 0) * 100)}`, -100, 100, 1, Math.round((first.color?.[key] ?? 0) * 100), (v) =>
                    commands.setColor(ids, { [key]: v / 100 }),
                  ),
                )}
                <ResetButton label="Restablecer color" onClick={() => commands.resetColor(ids)} disabled={neutral} />
              </div>
            ),
          ],
          ['wheels', 'Ruedas', () => <ColorWheels color={first.color} onStart={start} onChange={(change: Partial<Color>) => commands.setColor(ids, change)} onEnd={end} />],
          ['curves', 'Curvas', () => <ColorCurves color={first.color} onStart={start} onChange={(change: Partial<Color>) => commands.setColor(ids, change)} onEnd={end} />],
          [
            'lut',
            'LUT',
            () =>
              first.filter ? (
                <div className="section-body">
                  <h3 className="panel-title">{`LUT · ${nameOf(FILTERS, first.filter.id)}`}</h3>
                  {slider('filter-amount', 'Intensidad', `${Math.round(first.filter.amount * 100)} %`, 5, 100, 5, Math.round(first.filter.amount * 100), (v) =>
                    commands.setFilterAmount(ids, v / 100),
                  )}
                  <LutFinish id={first.filter.id} />
                  <button className="toggle" onClick={() => commands.setFilter(null)}>
                    Quitar el LUT
                  </button>
                </div>
              ) : (
                <div className="section-body">
                  <p className="note">No tiene ningún LUT.</p>
                  <button className="toggle" onClick={() => (showLibrary(true), useStore.setState({ section: 'filters' }))}>
                    Elegir uno en «LUTs»
                  </button>
                </div>
              ),
            Boolean(first.filter),
          ],
          ['layer', 'Efectos', () => <LayerEffects clip={first as Clip} ids={ids} slider={slider} />, Boolean(first.fx)],
        ]}
      />
    </Section>
  )
}

/** Quitar el fondo, croma, recorte, reencuadre, esquinas y estabilizar: lo que se usa de vez en cuando. */
function RepairCards({ c }: { c: InspectorCtx }) {
  const { chosen, first, ids, connected, info, crop, on, framing, cropped } = c
  const one = chosen.length === 1 && !first.inner
  return (
    <>
      {one && (
        <>
          <Section id="cutout" ask="more" title="Quitar fondo (personas)" icon={Scissors}>
            <CutoutSection key={`${first.id}-${(first as Clip).mediaId}`} clip={first as Clip} />
          </Section>
          <Section id="chroma" ask="more" title="Croma (pantalla verde)" icon={Pipette}>
            <ChromaSection key={first.id} clip={first as Clip} />
          </Section>
        </>
      )}
      {!first.inner && (
        <Section
          id="crop"
          ask="more"
          title="Recortar"
          icon={Brackets}
          on={on('crop')}
          onToggle={() => commands.togglePart(ids, 'crop')}
          onReset={cropped ? () => commands.setLook(ids, { crop: [0, 0, 0, 0] }) : undefined}
        >
          {CROP.map((label, side) =>
            framing(`crop-${side}`, label, 0, 45, crop[side] * 100, ' %', (v) => ({
              crop: crop.map((c, i) => (i === side ? v / 100 : c)) as Look['crop'],
            })),
          )}
        </Section>
      )}
      {!connected && one && info && !info.image && (
        <Section id="cover" ask="more" title="Tapar cara o zona" icon={Blend} keywords="difuminar desenfocar pixelar censurar matrícula privacidad seguir">
          <CoverSection />
        </Section>
      )}
      {!connected && !first.inner && (
        <Section id="reframe" ask="more" title="Reencuadre automático" icon={Video}>
          <ReframeSection />
        </Section>
      )}
      {one && (
        <Section id="corners" ask="more" title="Esquinas (perspectiva)" icon={Layers}>
          <CornersSection key={first.id} clip={first as Clip} />
        </Section>
      )}
      {chosen.length === 1 && info && !info.image && (
        <Section id="steady" ask="more" title="Estabilizar y obturador" icon={Camera}>
          <SteadySection key={`${first.id}-${(first as Clip).mediaId}`} clip={first as Clip} />
        </Section>
      )}
      {one && info && !info.image && !info.audioOnly && (
        <>
          <Section id="clean" ask="more" title="Ruido, parpadeo y lente" icon={Sparkles} used={Boolean(first.clean)} keywords="grano denoise flicker gopro dron ojo de pez distorsión enderezar">
            <CleanSection key={`${first.id}-${(first as Clip).mediaId}`} clip={first as Clip} />
          </Section>
          <Section id="sphere" ask="more" title="Video 360" icon={Sphere} used={Boolean((first as Clip).clean?.sphere)} keywords="360 grados esférico insta360 planeta vr girar">
            <SphereSection key={`${first.id}-${(first as Clip).mediaId}`} clip={first as Clip} />
          </Section>
        </>
      )}
    </>
  )
}

/** El pie con los preajustes, siempre a mano abajo. */
function PresetFoot({ c }: { c: InspectorCtx }) {
  const { presets, first, ids } = c
  return (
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
  )
}

/** Todo lo de un video, una foto, un sonido, una capa de efectos o una cámara, en una sola columna. */
export function ClipCards({ c }: { c: InspectorCtx }) {
  const { visual, adjustment, single, camera, maskSection, blendSection, movement, information, first } = c
  // Una cámara solo tiene lo suyo.
  if (camera) return <PlaceCards c={c} />
  return (
    <>
      {visual && <PlaceCards c={c} />}
      <SoundCard c={c} />
      <SpeedCard c={c} />
      {visual && blendSection}
      {visual && !adjustment && (
        <Section id="layerstyle" ask="more" title="Sombra y contorno" icon={Layers} used={Boolean(first.layerStyle)} keywords="resplandor borde silueta sticker estilo de capa">
          <StyleSection clip={first as Clip} ids={c.ids} />
        </Section>
      )}
      {visual && single && !first.inner && maskSection}
      {visual && <ColorCard c={c} />}
      {visual && movement}
      {visual && !adjustment && <RepairCards c={c} />}
      {information}
      {visual && !adjustment && <PresetFoot c={c} />}
    </>
  )
}
