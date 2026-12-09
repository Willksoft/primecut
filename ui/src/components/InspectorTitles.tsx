/** Las tarjetas del panel derecho para textos, formas y piezas animadas, en el modo «Avanzado». */
import { useEffect, useState } from 'react'
import { Crosshair, Droplet, HalfCircle, ImagePlus, Motion, Shapes, SlidersHorizontal, Sparkles, Sphere, Type } from '../icons'
import { commands } from '../commands'
import { systemFontInfo, systemFonts, type InstalledFont } from '../media/systemfonts'
import { type Clip } from '../model/timeline'
import { STYLES } from '../model/title'
import { AlignButtons } from './AlignButtons'
import { FontPicker } from './FontPicker'
import { PerspectiveControls } from './PerspectiveControls'
import { ElementSound } from './ElementSound'
import { PieceLogo } from './PieceLogo'
import { ShapePhoto } from './PieceMedia'
import { GraphicControls } from './GraphicControls'
import { EffectPicker } from './EffectPicker'
import { LayerEffects } from './LayerEffects'
import { BackdropControl, MaterialControls } from './MaterialControls'
import { TextTiming } from './TextTiming'
import { Section } from './InspectorParts'

import type { InspectorCtx } from './inspectorModel'

/** Los efectos que se le han puesto a un texto. */
function AppliedEffects({ c }: { c: InspectorCtx }) {
  const { first, ids, effectControls, saveMine } = c
  const worn = first.effects ?? []
  return (
    <Section id="fx" ask="style" title="Efectos puestos" icon={Sparkles} initially={worn.length > 0} used={worn.length > 0} keywords="añadir efecto desenfoque resplandor viñeta grano lista orden ojo">
      {worn.map((effect) => effectControls(effect))}
      <EffectPicker ids={ids} worn={worn.map((e) => e.id)} />
      {saveMine()}
    </Section>
  )
}

/** Lo que enseña una forma o una pieza; en un texto, la tarjeta «Texto»: escribir junto a la letra, el tamaño y el color. */
function ContentCard({ c }: { c: InspectorCtx }) {
  const { first, ids, text, shape, graphic, single, tabs, slider } = c
  if (!text || !tabs.includes('text')) return null
  if (!graphic && !shape) return <TextCard c={c} />
  return (
    <Section id="content" ask="text" title="Contenido" icon={shape ? ImagePlus : Type} initially keywords="texto foto logo icono estilo listo">
      {graphic ? (
        <>
          <GraphicControls part="content" title={text} ids={ids} slider={slider} />
          {single && <PieceLogo id={first.id} />}
        </>
      ) : (
        <ShapePhoto key={first.id} id={first.id} title={text} slider={slider} />
      )}
    </Section>
  )
}

function TextCard({ c }: { c: InspectorCtx }) {
  const { first, ids, text, end, start, slider, toggle, replaceTitle } = c
  const [installed, setInstalled] = useState<InstalledFont[]>([])
  useEffect(() => {
    let gone = false
    void systemFonts().then((list) => !gone && setInstalled(list))
    return () => {
      gone = true
    }
  }, [text?.font])
  const family = systemFontInfo(text?.font, installed)
  if (!text) return null
  return (
    <Section id="text" ask="text style" title="Texto" icon={Type} initially keywords="escribir contenido fuente letra tamaño color negrita cursiva mayúsculas estilo listo">
      <label className="field">
        <span>Texto</span>
        <textarea
          id="title-text"
          rows={3}
          value={text.text}
          placeholder="Escribe aquí"
          aria-label="Texto en pantalla"
          onFocus={start}
          onChange={(e) => commands.setTitle(new Set([first.id]), { text: e.target.value })}
          onBlur={end}
        />
      </label>
      <FontPicker value={text.font} onPick={(font) => replaceTitle({ font })} text={text.text} />
      {slider('title-size', 'Tamaño', `${Math.round(text.size * 1000) / 10} %`, 2, 25, 0.5, Math.round(text.size * 200) / 2, (v) => commands.setTitle(ids, { size: v / 100 }))}
      <label className="row switch">
        <span>Color</span>
        <input type="color" value={text.color} onChange={(e) => replaceTitle({ color: e.target.value })} />
      </label>
      {toggle('Negrita', text.bold, () => replaceTitle({ bold: !text.bold }))}
      {toggle('Cursiva', Boolean(text.italic), () => replaceTitle({ italic: !text.italic }), Boolean(family && !family.italic))}
      {toggle('Mayúsculas', Boolean(text.uppercase), () => replaceTitle({ uppercase: !text.uppercase }))}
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
    </Section>
  )
}

/** Dónde va el texto y su contorno, sombra y caja. */
function LetterCards({ c }: { c: InspectorCtx }) {
  const { ids, text, slider, toggle, replaceTitle } = c
  if (!text) return null
  return (
    <>
      <Section id="text-place" ask="style" title="Posición y espaciado" icon={Crosshair} initially keywords="alineación horizontal altura entrecaracteres entrelineado inclinación">
        <AlignButtons className="segmented" value={text.align} onPick={(align) => replaceTitle({ align })} />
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
      <Section id="text-look" ask="style" title="Contorno, sombra y caja" icon={HalfCircle} used={Boolean(text.outline || text.box)}>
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
  )
}

/** El aspecto: la letra, la forma o la pieza, su material y los efectos de la capa. */
function LookCards({ c }: { c: InspectorCtx }) {
  const { ids, text, shape, graphic, slider, shapeControls } = c
  if (!text) return null
  const material = (
    <Section id="material" ask="style" title="Material y cristal" icon={Sphere} initially keywords="metal vidrio relieve desenfocar detrás">
      <MaterialControls title={text} ids={ids} slider={slider} />
      <BackdropControl title={text} ids={ids} slider={slider} />
    </Section>
  )
  const effects = (
    <Section id="layer-effects" ask="style" title="Efectos de capa" icon={Sparkles} initially keywords="brillo sombra desenfoque propiedad animar color">
      <LayerEffects title={text} ids={ids} slider={slider} />
    </Section>
  )
  if (graphic)
    return (
      <>
        <Section id="piece-look" ask="style" title="Aspecto de la pieza" icon={Droplet} initially keywords="colores diseño estilo acabado posición y tamaño letra">
          <GraphicControls part="style" title={text} ids={ids} slider={slider} />
        </Section>
        {effects}
      </>
    )
  if (shape)
    return (
      <>
        {shapeControls()}
        {material}
        {effects}
      </>
    )
  return (
    <>
      <LetterCards c={c} />
      {material}
      {effects}
    </>
  )
}

/** Cómo entra, cómo sale y cómo se mueve. */
function MoveCards({ c }: { c: InspectorCtx }) {
  const { first, ids, text, slots, graphic, single, slider, movement } = c
  if (!text || !single) return null
  return (
    <>
      {graphic && (
        <Section id="piece-motion" ask="motion" title="Movimiento de la pieza" icon={Motion} initially keywords="entrada mientras dura velocidad sonido">
          <GraphicControls part="motion" title={text} ids={ids} slider={slider} />
          <ElementSound id={first.id} />
        </Section>
      )}
      {slots.textMotion && (
        <Section id="text-timing" ask="motion" title="Entrada, salida y bucle" icon={Motion} initially keywords="animación duración aparecer escribir">
          <TextTiming key={`timing-${first.id}`} clip={first as Clip} block={slots.asBlock} />
        </Section>
      )}
      {movement}
    </>
  )
}

/** Perspectiva, los ajustes finos de la pieza, máscara, mezcla e información. */
function ExtraCards({ c }: { c: InspectorCtx }) {
  const { ids, text, graphic, slider, maskSection, blendSection, information } = c
  if (!text) return null
  return (
    <>
      <Section id="perspective" ask="more" title="Perspectiva" icon={Shapes} keywords="inclinar 3d esquinas girar">
        <PerspectiveControls title={text} ids={ids} slider={slider} />
      </Section>
      {graphic && (
        <Section id="piece-more" ask="more" title="Más ajustes de la pieza" icon={SlidersHorizontal} keywords="fondo desenfocado partes">
          <GraphicControls part="more" title={text} ids={ids} slider={slider} />
        </Section>
      )}
      {maskSection}
      {blendSection}
      {information}
    </>
  )
}

export function TitleCards({ c }: { c: InspectorCtx }) {
  return (
    <>
      <ContentCard c={c} />
      <AppliedEffects c={c} />
      <LookCards c={c} />
      <MoveCards c={c} />
      <ExtraCards c={c} />
    </>
  )
}
