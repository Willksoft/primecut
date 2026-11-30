import { PartsControls } from './PartsControls'
import type { ReactNode } from 'react'
import { commands } from '../commands'
import { graphicKind, GRAPHICS, isBackground, PALETTES, USES_IMAGES, type Graphic } from '../model/graphics'
import { ICON_MOVES, ICON_STYLES } from '../model/icons'
import { MAP_STYLES, MAP_THEMES } from '../model/kit-maps'
import { CALENDAR_THEMES, CHAT_THEMES, GLOW_THEMES, TEXT_PAINTS } from '../model/kit-extra'
import { BOLD_THEMES } from '../model/bulk-presets'
import { ACCENTS, THEMES } from '../model/elements'
import { DESIGNS, PIECES, PRESETS, shapeOfDesign } from '../model/presets'
import { FontPicker } from './FontPicker'
import { APPS, SKINS } from '../model/apps'
import { APPEARS, BACKS, CAMERA, FINISHES, FRAMES, KIT_ICONS, kitKind, LOOPS } from '../model/kit'
import { PhotoList } from './Photos'
import { Entrances } from './Entrances'
import { BURSTS, POINTERS } from '../media/stage'
import { LOOKS } from '../model/looks'
import type { Title } from '../model/title'
import { beginChange } from '../store'

type SliderRow = (id: string, label: string, shown: string, min: number, max: number, step: number, value: number, apply: (value: number) => void) => ReactNode

const FINISH_NAMES: Record<string, string> = {
  plain: 'Liso', solid: 'Lleno', glow: 'Con luz', outline: 'Con borde', line: 'De borde', chalk: 'A mano', dots: 'De puntos', shadow: 'Con sombra', two: 'A dos colores', thick: 'Grueso', gradient: 'Degradado', rings: 'En capas',
}

type Theme = [id: string, name: string, colors: string[]]
const SIMPLE: Theme[] = THEMES.map((t) => [t.id, t.name, ['#c6f432', t.panel, t.ink]])

/** Las combinaciones de color que le quedan bien a cada tipo de pieza. */
function themesFor(kind: string): Theme[] {
  if (isBackground(kind) || kind === 'icon' || kind === 'emoji' || kind.startsWith('map-')) return []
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
}
/** No llevan texto. */
const MUTE = ['cursor', 'icon', 'emoji', 'clock', 'code', 'swoosh', 'border', 'rule']
const VALUE: Record<string, [label: string, max: number]> = { counter: ['Hasta', 1000000], progress: ['Llega al %', 100], donut: ['Porcentaje', 100] }

/** Los ajustes de un fondo o de un elemento animado. */
export function GraphicControls({ title, ids, slider }: { title: Title; ids: Set<number>; slider: SliderRow }) {
  const graphic = title.graphic!
  const background = isBackground(graphic.kind)
  /** Las piezas de «Elementos»: su dibujo se elige aquí. */
  const piece = PIECES.some((p) => p.kind === graphic.kind) && graphic.style ? { kind: graphic.kind, design: graphic.style } : null
  const colors = graphic.colors ?? []
  const set = (change: Partial<Graphic>) => {
    const done = beginChange()
    commands.setTitle(ids, { graphic: { ...graphic, ...change } })
    done()
  }
  const live = (change: Partial<Graphic>) => commands.setTitle(ids, { graphic: { ...graphic, ...change } })
  const map = graphic.kind.startsWith('map-')
  const names = background ? ['Base', 'Color 1', 'Color 2', 'Color 3'] : map ? ['Lo señalado', 'Tierra', 'Mar y fondo'] : ['Acento', 'Panel', 'Tinta']
  // Los del catálogo no tienen nombre propio para su segundo texto ni su número.
  const start = graphicKind(graphic.kind).start
  const kit = kitKind(graphic.kind)
  /** Escenas, textos, clics, formas y cortinas: ya traen su movimiento. */
  const motion = /^(sc|tx|cl|mf|ct|sub)-/.test(graphic.kind)
  const mute = MUTE.includes(graphic.kind) || Boolean(motion && kit && kit.text === '' && !['sc-app', 'mf-shapes'].includes(graphic.kind))
  const [pointerKind = '', burstKind = '', from = ''] = graphic.kind.startsWith('cl-') ? (graphic.style ?? '').split('|') : []
  const click = (at: number, value: string) => set({ style: [pointerKind, burstKind, from].map((v, i) => (i === at ? value : v)).join('|') })
  const secondLabel = kit ? kit.hint : (SECOND[graphic.kind] ?? (start?.second !== undefined ? 'Segundo texto' : undefined))
  const value = kit
    ? kit.value !== undefined
      ? ([kit.valueName ?? 'Número', 1_000_000_000] as const)
      : undefined
    : (VALUE[graphic.kind] ?? (start?.value !== undefined ? (['Número', 1_000_000_000] as const) : undefined))

  return (
    <>
      <div className="section-body">
        {!background && <Entrances graphic={graphic} set={set} live={live} slider={slider} />}
        {graphic.kind === 'icon' || graphic.kind === 'emoji' ? (
          <>
            <label className="row switch">
              <span>Estilo</span>
              <select value={graphic.style ?? 'plano'} onChange={(e) => set({ style: e.target.value })}>
                {ICON_STYLES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="row switch">
              <span>Movimiento</span>
              <select value={graphic.move ?? 'pop'} onChange={(e) => set({ move: e.target.value })}>
                {ICON_MOVES.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </label>
          </>
        ) : (
          <label className="row switch">
            <span>Tipo</span>
            <select value={graphic.kind} onChange={(e) => set({ kind: e.target.value })}>
              {GRAPHICS.filter((g) => g.group === graphicKind(graphic.kind).group).map((g) => (
                <option key={g.kind} value={g.kind}>
                  {g.name}
                </option>
              ))}
            </select>
          </label>
        )}
        {!background && !mute && (
          <>
            {graphic.kind.startsWith('tx-') && <span className="label">Cada línea es un paso</span>}
            <textarea
              rows={Math.min(8, Math.max(2, title.text.split('\n').length))}
              value={title.text}
              aria-label={`Texto de ${graphicKind(graphic.kind).name}`}
              onChange={(e) => commands.setTitle(ids, { text: e.target.value })}
            />
          </>
        )}
        {!background && graphic.kind !== 'icon' && graphic.kind !== 'emoji' && (kitKind(graphic.kind) !== undefined) && (
          <div className="row switch">
            <span>Letra</span>
            <FontPicker value={graphic.font} onPick={(font) => set({ font })} />
          </div>
        )}
        {graphic.kind.startsWith('tx-') && (
          <label className="row switch">
            <span>Acabado de la letra</span>
            <select value={graphic.style ?? ''} onChange={(e) => set({ style: e.target.value || undefined })}>
              {LOOKS.map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        )}
        {!background && !graphic.kind.startsWith('ct-') && (
          <label className="row switch">
            <span>Fondo desenfocado</span>
            <select value={graphic.back ?? ''} onChange={(e) => set({ back: e.target.value || undefined })}>
              {BACKS.map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        )}
        {graphic.kind.startsWith('cl-') &&
          (
            [
              ['Cursor', 0, pointerKind, POINTERS],
              ['Al hacer clic', 1, burstKind, BURSTS],
              ['Llega desde', 2, from, [['br', 'Abajo derecha'], ['bl', 'Abajo izquierda'], ['tr', 'Arriba derecha'], ['tl', 'Arriba izquierda'], ['r', 'La derecha'], ['b', 'Abajo']]],
            ] as [string, number, string, [string, string][]][]
          ).map(([label, at, value, options]) => (
            <label className="row switch" key={label}>
              <span>{label}</span>
              <select value={value} onChange={(e) => click(at, e.target.value)}>
                <option value="">Como viene</option>
                {options.map(([id, name]) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
          ))}
        {secondLabel && (
          <>
            <span className="label">{secondLabel}</span>
            <textarea rows={Math.min(6, (start?.second ?? '').split('\n').length)} value={graphic.second ?? ''} aria-label={secondLabel} onChange={(e) => live({ second: e.target.value })} />
          </>
        )}
        {value && (
          <label className="row switch">
            <span>{value[0]}</span>
            <input type="number" min={0} max={value[1]} value={graphic.value ?? 0} onChange={(e) => set({ value: Number(e.target.value) })} />
          </label>
        )}
        {USES_IMAGES.includes(graphic.kind) && <PhotoList graphic={graphic} set={set} id={[...ids][0]} />}
        {ids.size === 1 && graphic.kind !== 'icon' && graphic.kind !== 'emoji' && <PartsControls title={title} id={[...ids][0]} set={set} />}
        {!background && (
          <label className="row switch">
            <span>Mientras está</span>
            <select value={graphic.loop ?? (motion ? 'quieto' : 'vivo')} onChange={(e) => set({ loop: e.target.value })}>
              {(motion ? [['quieto', 'Solo su animación'] as [string, string], ...LOOPS.filter(([id]) => CAMERA.includes(id))] : LOOPS).map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        )}
        {kit && (
          <>
            {!motion && (
              <label className="row switch">
                <span>Aparece con</span>
                <select value={graphic.appear ?? ''} onChange={(e) => set({ appear: e.target.value || undefined })}>
                  <option value="">Como viene</option>
                  {APPEARS.map(([id, name]) => (
                    <option key={id} value={id}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {kit.icon && (
              <label className="row switch">
                <span>Icono</span>
                <select value={graphic.icon ?? kit.icon} onChange={(e) => set({ icon: e.target.value })}>
                  {[...new Set([graphic.icon ?? kit.icon, ...KIT_ICONS])].map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {kit.every !== undefined &&
              slider('kit-every', 'Cambia cada', `${(graphic.interval ?? kit.every).toFixed(1)} s`, 2, 80, 1, Math.round((graphic.interval ?? kit.every) * 10), (v) => live({ interval: v / 10 }))}
            {!motion && slider('kit-round', 'Esquinas', `${Math.round((graphic.round ?? 1) * 100)} %`, 0, 250, 5, Math.round((graphic.round ?? 1) * 100), (v) => live({ round: v / 100 }))}
            {!motion && slider('kit-gap', 'Separación', `${Math.round((graphic.gap ?? 1) * 100)} %`, 0, 300, 5, Math.round((graphic.gap ?? 1) * 100), (v) => live({ gap: v / 100 }))}
            {graphic.kind.startsWith('nt-') && (
              <>
                <label className="row switch">
                  <span>Aplicación</span>
                  <select value={graphic.app ?? kit.app} onChange={(e) => set({ app: e.target.value })}>
                    {APPS.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="row switch">
                  <span>Estilo</span>
                  <select value={graphic.style || 'claro'} onChange={(e) => set({ style: e.target.value })}>
                    {SKINS.map(([id, name]) => (
                      <option key={id} value={id}>
                        {name}
                      </option>
                    ))}
                  </select>
                </label>
              </>
            )}
            {kit.glass && !graphic.kind.startsWith('nt-') && (
              <label className="row switch">
                <span>Acabado</span>
                <select value={graphic.style ?? 'cristal'} onChange={(e) => set({ style: e.target.value })}>
                  {FINISHES.map(([id, name]) => (
                    <option key={id} value={id}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {graphic.kind.startsWith('car-') && !kit.glass && (
              <label className="row switch">
                <span>Marco de las fotos</span>
                <select value={graphic.style ?? ''} onChange={(e) => set({ style: e.target.value || undefined })}>
                  {FRAMES.map(([id, name]) => (
                    <option key={id} value={id}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {kit.glass && (
              <>
                {slider('kit-frost', 'Desenfoque del cristal', `${graphic.frost ?? 18}`, 0, 40, 1, graphic.frost ?? 18, (v) => live({ frost: v }))}
                {slider('kit-tint', 'Color del cristal', `${graphic.tint ?? 16} %`, 0, 70, 1, graphic.tint ?? 16, (v) => live({ tint: v }))}
              </>
            )}
          </>
        )}
        {!background && (
          <label className="row switch">
            <span>Desenfoque de movimiento</span>
            <input type="checkbox" role="switch" checked={graphic.blur !== false} onChange={() => set({ blur: graphic.blur === false ? undefined : false })} />
          </label>
        )}
        {background && (
          <label className="row switch">
            <span>Paleta</span>
            <select value="" onChange={(e) => set({ colors: [...PALETTES.find((p) => p.id === e.target.value)!.colors] })}>
              <option value="" disabled>
                Elegir…
              </option>
              {PALETTES.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
        )}
        {!background && !/^(tx|tf|cl|ct|sub)-/.test(graphic.kind) && graphic.kind !== 'icon' && graphic.kind !== 'emoji' && (
          <label className="row switch">
            <span>Fondo de la pieza</span>
            <input type="checkbox" checked={!graphic.bare} onChange={(e) => set({ bare: e.target.checked ? undefined : true })} />
          </label>
        )}
        {themesFor(graphic.kind).length > 0 && (
          <label className="row switch">
            <span>Colores listos</span>
            <select value="" onChange={(e) => set({ colors: [...themesFor(graphic.kind).find(([id]) => id === e.target.value)![2]] })}>
              <option value="" disabled>
                Elegir…
              </option>
              {themesFor(graphic.kind).map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        )}
        {!background && colors.length > 0 && (
          <div className="swatches" role="group" aria-label="Color principal">
            {ACCENTS.map(([color, name]) => (
              <button key={color} aria-pressed={colors[0] === color} aria-label={name} title={name} style={{ background: color }} onClick={() => set({ colors: [color, ...colors.slice(1)] })} />
            ))}
          </div>
        )}
        {piece && (
          <>
            <label className="row switch">
              <span>Diseño</span>
              <select value={shapeOfDesign(piece)} onChange={(e) => set({ style: piece.design.includes('.') ? `${e.target.value}.${piece.design.split('.')[1]}` : e.target.value })}>
                {DESIGNS.filter((p) => p.kind === piece.kind).map((p) => (
                  <option key={p.design} value={shapeOfDesign(p)}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            {piece.design.includes('.') && (
              <label className="row switch">
                <span>Acabado</span>
                <select value={piece.design.split('.')[1]} onChange={(e) => set({ style: `${shapeOfDesign(piece)}.${e.target.value}` })}>
                  {[...new Set(PRESETS.filter((p) => p.kind === piece.kind).map((p) => p.design.split('.')[1]))].map((finish) => (
                    <option key={finish} value={finish}>
                      {FINISH_NAMES[finish] ?? finish}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </>
        )}
        {graphic.kind.startsWith('tf-') && (
          <label className="row switch">
            <span>Pintura</span>
            <select value={graphic.style || 'liso'} onChange={(e) => set({ style: e.target.value })}>
              {TEXT_PAINTS.map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        )}
        {map && (
          <label className="row switch">
            <span>Dibujo del mapa</span>
            <select value={graphic.style || 'plano'} onChange={(e) => set({ style: e.target.value })}>
              {MAP_STYLES.map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        )}
        {map && (
          <label className="row switch">
            <span>Estilo del mapa</span>
            <select value="" onChange={(e) => set({ colors: [...MAP_THEMES.find(([id]) => id === e.target.value)![2]] })}>
              <option value="" disabled>
                Elegir…
              </option>
              {MAP_THEMES.map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        )}
        {names.slice(0, colors.length).map((name, i) => (
          <label className="row switch" key={name}>
            <span>{name}</span>
            <input type="color" value={colors[i]} onChange={(e) => live({ colors: colors.map((c, k) => (k === i ? e.target.value : c)) })} />
          </label>
        ))}
        {slider('graphic-speed', 'Velocidad', `${(graphic.speed ?? 1).toFixed(2)}×`, 0, 400, 5, Math.round((graphic.speed ?? 1) * 100), (v) => live({ speed: v / 100 }))}
        {!background && (
          <>
            {slider('graphic-size', 'Tamaño', `${Math.round((graphic.size ?? 1) * 100)} %`, 20, 400, 5, Math.round((graphic.size ?? 1) * 100), (v) => live({ size: v / 100 }))}
            {slider('graphic-x', 'Horizontal', `${Math.round(title.x * 100)} %`, 0, 100, 1, Math.round(title.x * 100), (v) => commands.setTitle(ids, { x: v / 100 }))}
            {slider('graphic-y', 'Vertical', `${Math.round(title.y * 100)} %`, 0, 100, 1, Math.round(title.y * 100), (v) => commands.setTitle(ids, { y: v / 100 }))}
          </>
        )}
      </div>
    </>
  )
}
