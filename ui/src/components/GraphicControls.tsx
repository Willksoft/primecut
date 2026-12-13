import { PartsControls } from './PartsControls'
import type { ReactNode } from 'react'
import { commands } from '../commands'
import { chosenSize, graphicKind, GRAPHICS, isBackground, withSize, PALETTES, TAKES_LOGO, USES_IMAGES, type Graphic } from '../model/graphics'
import { ICON_MOVES, ICON_STYLES } from '../model/icons'
import { BUTTON_MOVES, buttonMove, buttonSign } from '../model/kit-buttons'
import { MAP_STYLES, MAP_THEMES } from '../model/kit-maps'
import { CALENDAR_THEMES, CHAT_THEMES, GLOW_THEMES, TEXT_PAINTS } from '../model/kit-extra'
import { BOLD_THEMES } from '../model/bulk-presets'
import { ACCENTS, THEMES } from '../model/elements'
import { DESIGNS, PIECES, PRESETS, shapeOfDesign } from '../model/presets'
import { FontPicker } from './FontPicker'
import { SKINS } from '../model/apps'
import { APPEARS, BACKS, CAMERA, FINISHES, FRAMES, kitKind, LOOPS } from '../model/kit'
import { AppChoices, IconChoices, PiecePhotos } from './PieceMedia'
import { Entrances } from './Entrances'
import { BURSTS, POINTERS } from '../media/stage'
import { LOOKS } from '../model/looks'
import type { Title } from '../model/title'
import { beginChange } from '../store'
import { OwnCode } from './OwnCode'
import { OwnAjustes } from './OwnAjustes'
import { EJEMPLO_PIEZA, nombresDelGuion, PIEZA_PROPIA } from '../model/ownpiece'
import { CAPA_HTML } from '../model/htmllayer'
import { HtmlCode } from './HtmlCode'

type SliderRow = (id: string, label: string, shown: string, min: number, max: number, step: number, value: number, apply: (value: number) => void) => ReactNode

const FINISH_NAMES: Record<string, string> = {
  plain: 'Liso', solid: 'Lleno', glow: 'Con luz', outline: 'Con borde', line: 'De borde', chalk: 'A mano', dots: 'De puntos', shadow: 'Con sombra', two: 'A dos colores', thick: 'Grueso', gradient: 'Degradado', rings: 'En capas',
}

type Theme = [id: string, name: string, colors: string[]]
const SIMPLE: Theme[] = THEMES.map((t) => [t.id, t.name, ['#c6f432', t.panel, t.ink]])

/** Las combinaciones de color que le quedan bien a cada tipo de pieza. */
/** Las combinaciones de las referencias, en los botones que las tienen. */
const BUTTON_THEMES: Record<string, Theme[]> = {
  'btn-generate': [
    ['morado', 'Morado', ['#6a2cff', '#dcb0ff', '#ffffff']], ['verde', 'Verde', ['#119a45', '#b6ff8e', '#ffffff']],
    ['azul', 'Azul', ['#1561ff', '#a6dcff', '#ffffff']], ['claro', 'Gris claro', ['#cfd0d6', '#ffffff', '#16171c']],
  ],
  'btn-aurora': [
    ['azul', 'Azul y melocotón', ['#3a6bff', '#ffb494', '#ffffff']], ['menta', 'Menta y rosa', ['#58e0b4', '#ff86cc', '#10202a']],
    ['melocoton', 'Melocotón y azul', ['#ffb494', '#4a74ff', '#ffffff']],
  ],
}

function themesFor(kind: string): Theme[] {
  if (isBackground(kind) || kind === 'icon' || kind === 'emoji' || kind.startsWith('map-')) return []
  if (kind.startsWith('btn-')) return BUTTON_THEMES[kind] ?? []
  if (/^(tf|gw)-/.test(kind)) return GLOW_THEMES
  if (kind.startsWith('ms-')) return CHAT_THEMES
  if (kind.startsWith('cal-')) return CALENDAR_THEMES
  if (PIECES.some((p) => p.kind === kind)) return SIMPLE
  return kitKind(kind) ? BOLD_THEMES : []
}

/** Qué es el segundo texto y el número de cada elemento; sin nombre, no se pide. */
const SECOND: Record<string, string> = {
  list: 'Elementos (uno por línea)',
  lower: 'Cargo',
  counter: 'Delante del número',
  bars: 'Valores, separados por comas',
  picker: 'Las otras tarjetas (una por línea)',
  form: 'Lo que se escribe en cada campo (una línea por campo)',
  chatcard: 'Cargo y, debajo, el saludo',
  chat: 'La respuesta',
  calendar: 'Días separados por | y, debajo, cada cita como nombre|hora',
  wire: 'Idioma, botón y caja (una línea cada uno)',
  timeline: 'Descripción y, debajo, fecha|texto (con * delante sale como etiqueta)',
  pair: 'La segunda pieza',
  brand: 'Lema',
  propia: 'Segundo texto',
}
/** No llevan texto. */
const MUTE = ['cursor', 'icon', 'emoji', 'clock', 'code', 'swoosh', 'border', 'rule']
const VALUE: Record<string, [label: string, max: number]> = { counter: ['Hasta', 1000000], progress: ['Llega al %', 100], donut: ['Porcentaje', 100] }

/** Lo que una pieza lleva dentro: qué se escribe, qué número y qué fotos. */
function contentOf(graphic: Graphic) {
  const background = isBackground(graphic.kind)
  const start = graphicKind(graphic.kind).start
  const kit = kitKind(graphic.kind)
  /** Escenas, textos, clics, formas y cortinas: ya traen su movimiento. */
  const motion = /^(sc|tx|cl|mf|ct|sub)-/.test(graphic.kind)
  const mute = MUTE.includes(graphic.kind) || Boolean(motion && kit && kit.text === '' && !['sc-app', 'mf-shapes'].includes(graphic.kind))
  const second = kit ? kit.hint : (SECOND[graphic.kind] ?? (start?.second !== undefined ? 'Segundo texto' : undefined))
  const value = kit
    ? kit.value !== undefined
      ? ([kit.valueName ?? 'Número', 1_000_000_000] as const)
      : undefined
    : (VALUE[graphic.kind] ?? (start?.value !== undefined ? (['Número', 1_000_000_000] as const) : undefined))
  const text = !background && !mute
  const photos = USES_IMAGES.includes(graphic.kind)
  const app = graphic.kind.startsWith('nt-')
  const icon = Boolean(kit?.icon)
  const own = graphic.kind === PIEZA_PROPIA
  const html = graphic.kind === CAPA_HTML
  const all = { background, start, kit, motion, text, second, value, photos, app, icon, own, html }
  // Una capa HTML lleva todo en su código.
  if (html) return { ...all, text: false, second: undefined, value: undefined, photos: false }
  if (!own) return all
  // Una pieza propia solo pide lo que su guion lee: un campo que no cambia nada confunde.
  const reads = nombresDelGuion(graphic.code?.trim() ? graphic.code : EJEMPLO_PIEZA)
  return {
    ...all,
    text: reads.has('texto') || reads.has('lineas'),
    second: reads.has('segundo') ? second : undefined,
    value: reads.has('valor') ? (['Número', 1_000_000_000] as const) : undefined,
    photos: reads.has('foto'),
  }
}

/** Si la pieza tiene algo que enseñar en «Contenido». */
export function hasContent(graphic: Graphic): boolean {
  const c = contentOf(graphic)
  // La pieza propia siempre tiene contenido: sus ajustes y su código.
  return c.own || c.html || c.text || Boolean(c.second) || Boolean(c.value) || c.photos || c.app || c.icon || TAKES_LOGO.has(graphic.kind)
}

export type PiecePart = 'content' | 'style' | 'motion' | 'more'

/** Los ajustes de un fondo o de un elemento animado, por pestaña. */
export function GraphicControls({ title, ids, slider, part }: { title: Title; ids: Set<number>; slider: SliderRow; part: PiecePart }) {
  const graphic = title.graphic!
  const { background, start, kit, motion, text, second: secondLabel, value, photos } = contentOf(graphic)
  /** Las piezas de «Elementos»: su dibujo se elige aquí. */
  const piece = PIECES.some((p) => p.kind === graphic.kind) && graphic.style ? { kind: graphic.kind, design: graphic.style } : null
  const colors = graphic.colors ?? []
  const button = kit?.group === 'Botones'
  const sign = buttonSign(graphic.kind)
  const set = (change: Partial<Graphic>) => {
    const done = beginChange()
    commands.setTitle(ids, { graphic: { ...graphic, ...change } })
    done()
  }
  const live = (change: Partial<Graphic>) => commands.setTitle(ids, { graphic: { ...graphic, ...change } })
  const map = graphic.kind.startsWith('map-')
  const names = button ? ['Color principal', 'Segundo color', graphic.kind === 'btn-tabs' ? 'Fondo y texto' : 'Texto e icono'] : background ? (graphic.kind.startsWith('bg-g-') ? ['Fondo', 'Color principal', 'Segundo color'] : ['Base', 'Color 1', 'Color 2', 'Color 3']) : map ? ['Lo señalado', 'Tierra', 'Mar y fondo'] : ['Acento', 'Panel', 'Tinta']
  const icons = graphic.kind === 'icon' || graphic.kind === 'emoji'
  const [pointerKind = '', burstKind = '', from = ''] = graphic.kind.startsWith('cl-') ? (graphic.style ?? '').split('|') : []
  const click = (at: number, next: string) => set({ style: [pointerKind, burstKind, from].map((v, i) => (i === at ? next : v)).join('|') })

  /** Un desplegable con su nombre a la izquierda. */
  const choose = (label: string, current: string, options: readonly (readonly [string, string])[], onChange: (value: string) => void, placeholder?: string) => (
    <label className="row switch" key={label}>
      <span>{label}</span>
      <select value={current} onChange={(e) => onChange(e.target.value)}>
        {placeholder !== undefined && (
          <option value="" disabled={placeholder === 'Elegir…'}>
            {placeholder}
          </option>
        )}
        {options.map(([id, name]) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </select>
    </label>
  )

  if (part === 'content')
    return (
      <div className="section-body">
        {graphic.kind === PIEZA_PROPIA && <OwnAjustes title={title} ids={ids} slider={slider} />}
        {graphic.kind === CAPA_HTML && <HtmlCode title={title} ids={ids} />}
        {text && (
          <label className="field">
            <span>{graphic.kind.startsWith('tx-') ? 'Texto (cada línea es un paso)' : kit && kit.text === '' ? 'Título (opcional)' : 'Texto'}</span>
            <textarea
              rows={Math.min(8, Math.max(2, title.text.split('\n').length))}
              value={title.text}
              aria-label={`Texto de ${graphicKind(graphic.kind).name}`}
              onChange={(e) => commands.setTitle(ids, { text: e.target.value })}
            />
          </label>
        )}
        {secondLabel && (
          <label className="field">
            <span>{secondLabel}</span>
            <textarea rows={Math.min(8, Math.max(2, (graphic.second ?? start?.second ?? '').split('\n').length))} value={graphic.second ?? ''} aria-label={secondLabel} onChange={(e) => live({ second: e.target.value })} />
          </label>
        )}
        {value && (
          <label className="row switch">
            <span>{value[0]}</span>
            <input type="number" min={0} max={value[1]} value={graphic.value ?? 0} onChange={(e) => set({ value: Number(e.target.value) })} />
          </label>
        )}
        {(graphic.kind.startsWith('nt-') || graphic.kind === 'nv-appicon') && <AppChoices value={graphic.app ?? kit?.app ?? ''} onPick={(app) => set({ app })} />}
        {kit?.icon && <IconChoices value={graphic.icon ?? kit.icon} removable={Boolean(sign)} onPick={(icon) => set({ icon })} />}
        {sign && (graphic.icon ?? kit?.icon) !== 'none' &&
          choose('Lado del icono', graphic.iconSide ?? sign[1], [['izquierda', 'Antes del texto'], ['derecha', 'Después del texto']], (side) => set({ iconSide: side as Graphic['iconSide'] }))}
        {photos && !graphic.models && ids.size === 1 && <PiecePhotos key={[...ids][0]} title={title} id={[...ids][0]} set={set} />}
        {graphic.kind === PIEZA_PROPIA && (
          <details className="fine">
            <summary>Código (avanzado)</summary>
            <OwnCode title={title} ids={ids} />
          </details>
        )}
      </div>
    )

  if (part === 'motion')
    return (
      <div className="section-body">
        {!background && <Entrances graphic={graphic} set={set} live={live} slider={slider} />}
        {!background &&
          choose(
            'Mientras dura',
            graphic.loop ?? (motion ? 'quieto' : 'vivo'),
            motion ? [['quieto', 'Solo su animación'] as const, ...LOOPS.filter(([id]) => CAMERA.includes(id))] : LOOPS,
            (loop) => set({ loop }),
          )}
        {kit && !motion && choose('Aparece con', graphic.appear ?? '', APPEARS, (appear) => set({ appear: appear || undefined }), 'Como viene')}
        {icons && choose('Movimiento', graphic.move ?? 'pop', ICON_MOVES.map((m) => [m.id, m.name] as const), (move) => set({ move }))}
        {button && graphic.kind !== 'btn-switch' && choose('Movimiento del icono', graphic.move ?? buttonMove(graphic.kind), BUTTON_MOVES, (move) => set({ move }))}
        {slider('graphic-speed', 'Velocidad', `${(graphic.speed ?? 1).toFixed(2)}×`, 0, 400, 5, Math.round((graphic.speed ?? 1) * 100), (v) => live({ speed: v / 100 }))}
        {kit?.every !== undefined &&
          slider('kit-every', 'Cambia cada', `${(graphic.interval ?? kit.every).toFixed(1)} s`, 2, 80, 1, Math.round((graphic.interval ?? kit.every) * 10), (v) => live({ interval: v / 10 }))}
      </div>
    )

  if (part === 'more')
    return (
      <div className="section-body">
        {!background && !graphic.kind.startsWith('ct-') && choose('Fondo desenfocado', graphic.back ?? '', BACKS, (back) => set({ back: back || undefined }))}
        {ids.size === 1 && !icons && <PartsControls title={title} id={[...ids][0]} set={set} />}
      </div>
    )

  const themes = themesFor(graphic.kind)
  return (
    <div className="section-body">
      {/* Los colores, arriba: es lo que más se cambia del aspecto. */}
      {!background && colors.length > 0 && (
        <div className="swatches" role="group" aria-label="Color principal">
          {ACCENTS.map(([color, name]) => (
            <button key={color} aria-pressed={colors[0] === color} aria-label={name} title={name} style={{ background: color }} onClick={() => set({ colors: [color, ...colors.slice(1)] })} />
          ))}
        </div>
      )}
      {background && choose('Paleta', '', PALETTES.map((p) => [p.id, p.name] as const), (id) => set({ colors: [...PALETTES.find((p) => p.id === id)!.colors] }), 'Elegir…')}
      {themes.length > 0 && choose('Colores listos', '', themes.map(([id, name]) => [id, name] as const), (id) => set({ colors: [...themes.find((t) => t[0] === id)![2]] }), 'Elegir…')}
      {names.slice(0, colors.length).map((name, i) => (
        <label className="row switch" key={name}>
          <span>{name}</span>
          <input type="color" value={colors[i]} onChange={(e) => live({ colors: colors.map((c, k) => (k === i ? e.target.value : c)) })} />
        </label>
      ))}

      <h3 className="panel-title">Diseño</h3>
      {background && choose('Textura', graphic.style === 'puntos' ? 'puntos' : '', [['', 'Lisa'], ['puntos', 'Trama de puntos']], (style) => set({ style: style || undefined }))}
      {icons
        ? choose('Estilo', graphic.style ?? 'plano', ICON_STYLES.map((s) => [s.id, s.name] as const), (style) => set({ style }))
        : choose('Tipo', graphic.kind, GRAPHICS.filter((g) => g.group === graphicKind(graphic.kind).group).map((g) => [g.kind, g.name] as const), (kind) => set({ kind, ...(kind === PIEZA_PROPIA ? { code: graphic.code ?? EJEMPLO_PIEZA } : {}) }))}
      {!background && !icons && kit !== undefined && (
        <div className="row switch">
          <span>Letra</span>
          <FontPicker value={graphic.font} onPick={(font) => set({ font })} />
        </div>
      )}
      {graphic.kind.startsWith('tx-') && choose('Acabado de la letra', graphic.style ?? '', LOOKS, (style) => set({ style: style || undefined }))}
      {graphic.kind.startsWith('cl-') && (
        <>
          {choose('Cursor', pointerKind, POINTERS, (v) => click(0, v), 'Como viene')}
          {choose('Al hacer clic', burstKind, BURSTS, (v) => click(1, v), 'Como viene')}
          {choose('Llega desde', from, [['br', 'Abajo derecha'], ['bl', 'Abajo izquierda'], ['tr', 'Arriba derecha'], ['tl', 'Arriba izquierda'], ['r', 'La derecha'], ['b', 'Abajo']], (v) => click(2, v), 'Como viene')}
        </>
      )}
      {kit?.styles && choose('Diseño', graphic.style ?? kit.style ?? '', kit.styles, (style) => set({ style }))}
      {graphic.kind.startsWith('nt-') && choose('Estilo', graphic.style || 'claro', SKINS, (style) => set({ style }))}
      {kit?.glass && !graphic.kind.startsWith('nt-') && choose('Acabado', graphic.style ?? 'cristal', FINISHES, (style) => set({ style }))}
      {graphic.kind.startsWith('car-') && !kit?.glass && choose('Marco de las fotos', graphic.style ?? '', FRAMES, (style) => set({ style: style || undefined }))}
      {piece &&
        choose('Forma', shapeOfDesign(piece), DESIGNS.filter((p) => p.kind === piece.kind).map((p) => [shapeOfDesign(p), p.name] as const), (shape) =>
          set({ style: piece.design.includes('.') ? `${shape}.${piece.design.split('.')[1]}` : shape }),
        )}
      {piece?.design.includes('.') &&
        choose('Acabado', piece.design.split('.')[1], [...new Set(PRESETS.filter((p) => p.kind === piece.kind).map((p) => p.design.split('.')[1]))].map((f) => [f, FINISH_NAMES[f] ?? f] as const), (finish) =>
          set({ style: `${shapeOfDesign(piece)}.${finish}` }),
        )}
      {graphic.kind.startsWith('tf-') && choose('Pintura', graphic.style || 'liso', TEXT_PAINTS, (style) => set({ style }))}
      {map && choose('Dibujo del mapa', graphic.style || 'plano', MAP_STYLES, (style) => set({ style }))}
      {map && choose('Estilo del mapa', '', MAP_THEMES.map(([id, name]) => [id, name] as const), (id) => set({ colors: [...MAP_THEMES.find((t) => t[0] === id)![2]] }), 'Elegir…')}

      {!background && (
        <>
          <h3 className="panel-title">Posición y tamaño</h3>
          {slider('graphic-size', 'Tamaño', `${Math.round(chosenSize(graphic) * 100)} %`, 20, 400, 5, Math.round(chosenSize(graphic) * 100), (v) => live(withSize(graphic, v / 100)))}
          {slider('graphic-x', 'Horizontal', `${Math.round(title.x * 100)} %`, 0, 100, 1, Math.round(title.x * 100), (v) => commands.setTitle(ids, { x: v / 100 }))}
          {slider('graphic-y', 'Vertical', `${Math.round(title.y * 100)} %`, 0, 100, 1, Math.round(title.y * 100), (v) => commands.setTitle(ids, { y: v / 100 }))}
        </>
      )}

      {!background && (
        <details className="fine">
          <summary>Ajustes finos</summary>
          {kit && !motion && slider('kit-round', 'Esquinas', `${Math.round((graphic.round ?? 1) * 100)} %`, 0, 250, 5, Math.round((graphic.round ?? 1) * 100), (v) => live({ round: v / 100 }))}
          {kit && !motion && slider('kit-gap', 'Separación', `${Math.round((graphic.gap ?? 1) * 100)} %`, 0, 300, 5, Math.round((graphic.gap ?? 1) * 100), (v) => live({ gap: v / 100 }))}
          {kit?.glass && slider('kit-frost', 'Desenfoque del cristal', `${graphic.frost ?? 18}`, 0, 40, 1, graphic.frost ?? 18, (v) => live({ frost: v }))}
          {kit?.glass && slider('kit-tint', 'Color del cristal', `${graphic.tint ?? 16} %`, 0, 70, 1, graphic.tint ?? 16, (v) => live({ tint: v }))}
          {!/^(tx|tf|cl|ct|sub)-/.test(graphic.kind) && !icons && (
            <label className="row switch">
              <span>Fondo de la pieza</span>
              <input type="checkbox" role="switch" checked={!graphic.bare} onChange={(e) => set({ bare: e.target.checked ? undefined : true })} />
            </label>
          )}
        </details>
      )}
    </div>
  )
}
