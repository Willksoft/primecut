/**
 * El material de un texto o una forma: cuál es, cómo se ve y cómo cambia. Cada número y cada color
 * tiene su rombo: pone una clave en el cursor y, entre claves, va pasando de una a otra.
 */
import { backdropOf } from '../model/glass'
import { Diamond } from '../icons'
import { useSyncExternalStore, type ReactNode } from 'react'
import { commands } from '../commands'
import { colorAt, colorKeyIndex, keyIndex, removeColorKey, removeFxKey, setColorKey, setFxKey, trackValue } from '../model/fxanim'
import { filled, MATERIAL_KINDS, materialOf, METALS, type Material, type MaterialColor, type MaterialKind, type MaterialNumber, adaptFor } from '../model/material'
import { length, speedOf } from '../model/timeline'
import type { Title } from '../model/title'
import { beginChange, player, useStore } from '../store'

type SliderRow = (id: string, label: string, shown: string, min: number, max: number, step: number, value: number, apply: (value: number) => void) => ReactNode

/** Qué números lleva cada material: [campo, nombre, factor del deslizador, mínimo, máximo, unidad]. */
type Row = [MaterialNumber, string, number, number, number, string]
const DEPTH: Row = ['depth', 'Relieve', 1000, 2, 60, '']
const SHINE: Row = ['shine', 'Reflejos', 100, 0, 200, ' %']
const ANGLE: Row = ['angle', 'Dirección de la luz', 1, -180, 180, '°']
const SPEED: Row = ['speed', 'Movimiento', 100, 0, 200, ' %']
const GRAIN: Row = ['grain', 'Grano', 100, 0, 100, ' %']
const FROST: Row = ['frost', 'Desenfoque de lo de debajo', 1000, 0, 60, '']
const INSIDE = (label: string): Row => ['inside', label, 100, 0, 100, ' %']

/** Cuánto envuelve cada letra o figura; a 0 se pinta sobre la caja entera. */
const ADAPT: Row = ['adapt', 'Seguir la forma', 100, 0, 100, ' %']
const ROWS: Record<MaterialKind, Row[]> = {
  metal: [DEPTH, SHINE, INSIDE('Contraste del reflejo'), ANGLE, SPEED, GRAIN, ['brush', 'Cepillado', 100, 0, 100, ' %']],
  gradient: [ADAPT, DEPTH, ['shine', 'Brillo del canto', 100, 0, 200, ' %'], SPEED, GRAIN, ['brush', 'Trama de puntos', 100, 0, 100, ' %']],
  orb: [ADAPT, DEPTH, ['shine', 'Brillo del canto', 100, 0, 200, ' %'], SPEED, GRAIN],
  glass: [DEPTH, SHINE, ANGLE, SPEED, GRAIN, FROST],
  liquid: [DEPTH, SHINE, ANGLE, SPEED, GRAIN, FROST, ['refraction', 'Cuánto tuerce', 1000, 0, 100, '']],
  iridescent: [ADAPT, DEPTH, SHINE, ANGLE, SPEED, GRAIN, INSIDE('Color por dentro')],
  frost: [INSIDE('Cuánto tiñe'), FROST, GRAIN],
  edge: [DEPTH, SHINE, ANGLE, SPEED, GRAIN, INSIDE('Color del lado')],
  aura: [ADAPT, DEPTH, SHINE, SPEED, GRAIN, INSIDE('Fuerza de las manchas')],
}

const COLORS: Record<MaterialKind, [MaterialColor, string][]> = {
  metal: [['tint', 'Otro color']],
  glass: [['tint', 'Color'], ['tint2', 'Segundo color']],
  liquid: [['tint', 'Color'], ['tint2', 'Segundo color']],
  iridescent: [['tint', 'Color'], ['tint2', 'Segundo color'], ['tint3', 'Tercer color']],
  frost: [['tint', 'Color del velo']],
  edge: [['tint', 'Color de la luz'], ['tint2', 'Color del filo'], ['tint3', 'Color del fondo']],
  aura: [['tint', 'Color base'], ['tint2', 'Mancha izquierda'], ['tint3', 'Mancha derecha']],
  gradient: [['tint', 'Color principal'], ['tint2', 'Segundo color'], ['tint3', 'Color de fondo']],
  orb: [['tint', 'Color principal'], ['tint2', 'Segundo color'], ['tint3', 'Tercer color']],
}

export function MaterialControls({ title, ids, slider }: { title: Title; ids: Set<number>; slider: SliderRow }) {
  const items = useStore((s) => s.items)
  const time = useSyncExternalStore(
    (changed) => player.subscribe(changed),
    () => player.time,
  )
  const material = title.material && filled(title.material)
  // Solo una capa puede tener claves: dónde empieza y en qué momento suyo está el cursor.
  const item = ids.size === 1 ? items.find((i) => i.id === [...ids][0]) : undefined
  const here = item ? Math.round((item.from + Math.max(0, Math.min(length(item), time - item.at)) * speedOf(item)) * 1000) / 1000 : 0
  const inside = Boolean(item && time >= item.at - 0.001 && time <= item.at + length(item) + 0.001)

  /** Un cambio suelto es un paso de deshacer; los deslizadores ya se agrupan solos. */
  const step = (change: () => void) => {
    const done = beginChange()
    change()
    done()
  }
  const once = (next: Material | undefined) =>
    step(() => commands.setTitle(ids, next ? { material: next } : { material: undefined, materialKeys: undefined, materialColors: undefined }))
  const write = (change: Partial<Title>) => commands.setTitle(ids, change)
  const some = <T extends object>(o: T) => (Object.keys(o).length ? o : undefined)

  const diamond = (label: string, animated: boolean, marked: boolean, onClick: () => void) =>
    item && (
      <button
        type="button"
        className="icon key-toggle"
        data-animated={animated || undefined}
        aria-pressed={marked}
        disabled={!inside}
        onClick={onClick}
        aria-label={`${marked ? 'Quitar' : 'Poner'} clave: ${label}`}
        title={!inside ? 'El cursor está fuera de la capa' : marked ? 'Quitar la clave del cursor' : 'Poner una clave en el cursor'}
      >
        <Diamond size={12} fill={marked ? 'currentColor' : 'none'} />
      </button>
    )

  const number = ([key, label, factor, min, max, unit]: Row) => {
    const track = title.materialKeys?.[key]
    const usual = key === 'adapt' ? adaptFor(material!, title.shape?.kind) : Number(material![key] ?? 0)
    const current = track ? trackValue(track, here) : usual
    const value = Math.round(current * factor)
    const marked = keyIndex(track, here) >= 0
    const keys = (next: ReturnType<typeof setFxKey> | undefined) => {
      const all = { ...title.materialKeys, [key]: next }
      if (!next) delete all[key]
      return some(all)
    }
    return (
      <div className="keyed-row" key={key}>
        {slider(`material-${key}`, label, `${value}${unit}`, min, max, 1, value, (v) =>
          // Animado, se escribe en la clave del cursor; quieto, tal cual.
          write(track ? { materialKeys: keys(setFxKey(track, here, v / factor)) } : { material: { ...material!, [key]: v / factor } }),
        )}
        {diamond(label, Boolean(track), marked, () =>
          step(() => {
            const next = marked ? removeFxKey(track!, here) : setFxKey(track, here, current)
            write({ materialKeys: keys(next), ...(next ? {} : { material: { ...material!, [key]: current } }) })
          }),
        )}
      </div>
    )
  }

  const color = ([key, label]: [MaterialColor, string]) => {
    const track = title.materialColors?.[key]
    const current = track ? colorAt(track, here) : (material![key] ?? '#ffffff')
    const marked = colorKeyIndex(track, here) >= 0
    const keys = (next: ReturnType<typeof setColorKey> | undefined) => {
      const all = { ...title.materialColors, [key]: next }
      if (!next) delete all[key]
      return some(all)
    }
    return (
      <div className="keyed-row" key={key}>
        <label className="row switch">
          <span>{label}</span>
          <input
            type="color"
            value={current}
            onChange={(e) => step(() => write(track ? { materialColors: keys(setColorKey(track, here, e.target.value)) } : { material: { ...material!, [key]: e.target.value } }))}
          />
        </label>
        {diamond(label, Boolean(track), marked, () =>
          step(() => {
            const next = marked ? removeColorKey(track!, here) : setColorKey(track, here, current)
            write({ materialColors: keys(next), ...(next ? {} : { material: { ...material!, [key]: current } }) })
          }),
        )}
      </div>
    )
  }

  return (
    <div className="section-body material-controls" role="group" aria-label="Material">
      <label className="row switch">
        <span>Material</span>
        <select value={material?.kind ?? ''} onChange={(e) => once(e.target.value ? materialOf(e.target.value as MaterialKind) : undefined)}>
          <option value="">Ninguno (color liso)</option>
          {MATERIAL_KINDS.map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
      </label>
      {material && (
        <>
          {material.kind === 'metal' && (
            <div className="swatches" role="group" aria-label="Metales">
              {METALS.map(([id, name, tint]) => (
                <button key={id} type="button" aria-pressed={material.tint === tint} aria-label={name} title={name} style={{ background: tint }} onClick={() => once({ ...material, tint })} />
              ))}
            </div>
          )}
          {COLORS[material.kind].map(color)}
          {ROWS[material.kind].map(number)}
        </>
      )}
    </div>
  )
}

/** Cuánto desenfoca una forma o la caja de un texto lo que tiene detrás: cristal sin cambiar su color. */
export function BackdropControl({ title, ids, slider }: { title: Title; ids: Set<number>; slider: SliderRow }) {
  if (title.graphic || title.material) return null
  const value = Math.round(backdropOf(title) * 1000)
  return (
    <>
      {slider('backdrop', 'Cristal: desenfocar lo de detrás', value ? `${value}` : 'No', 0, 60, 1, value, (v) => commands.setTitle(ids, { backdrop: v / 1000 }))}
      {value > 0 && (
        <label className="row switch" title="Solo desenfoca: no aviva ni aclara el color de lo de detrás">
          <span>Sin tinte</span>
          <input type="checkbox" role="switch" checked={Boolean(title.clearGlass)} onChange={(e) => commands.setTitle(ids, { clearGlass: e.target.checked || undefined })} />
        </label>
      )}
    </>
  )
}
