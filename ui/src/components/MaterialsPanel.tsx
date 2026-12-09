/** Módulo «Materiales»: todos en un sitio, para vestir textos y formas con un clic. */
import { useMemo, useState } from 'react'
import { useMyLibrary } from '../myLibrary'
import { commands } from '../commands'
import { SIDE } from '../media/sample'
import { applyMaterial, refracted } from '../media/material'
import { allMaterials } from '../model/library'
import { dressed, materialLayer, type MaterialPreset } from '../model/material-presets'
import { styled, type Title } from '../model/title'
import { useReady } from '../useReady'
import { dropText, player, useStore } from '../store'
import { ALL, Catalog, filterChoices, groupNames } from './Catalog'
import { ModuleHeader } from './ModuleHeader'
import { Tile } from './Tile'
import { MATERIAL_DRAG } from './Timeline'
import { ThemePanel } from './ThemePanel'
import { searchable } from '../i18n/lang'

const DARK = '#1b1b1d'

/** Una forma entre cuadrado y círculo, como las muestras de degradados. */
function squircle(g: OffscreenCanvasRenderingContext2D, size: number, drop = 0): void {
  const half = size / 2
  g.beginPath()
  for (let i = 0; i <= 72; i++) {
    const turn = (i / 72) * Math.PI * 2
    const at = (v: number) => Math.sign(v) * Math.abs(v) ** 0.46
    g.lineTo(SIDE / 2 + at(Math.cos(turn)) * half, SIDE / 2 + drop + at(Math.sin(turn)) * half)
  }
  g.closePath()
}

/** Manchas de color y rayas detrás de lo que deja ver, para que se note lo que desenfoca y tuerce. */
function behind(): OffscreenCanvas {
  const canvas = new OffscreenCanvas(SIDE, SIDE)
  const g = canvas.getContext('2d')!
  g.fillStyle = DARK
  g.fillRect(0, 0, SIDE, SIDE)
  for (const [x, y, r, color] of [[0.28, 0.3, 0.3, '#2f6bff'], [0.74, 0.34, 0.24, '#ff2f8e'], [0.52, 0.76, 0.32, '#ff9d2e']] as const) {
    g.fillStyle = color
    g.beginPath()
    g.arc(x * SIDE, y * SIDE, r * SIDE, 0, Math.PI * 2)
    g.fill()
  }
  g.strokeStyle = 'rgba(255,255,255,0.7)'
  g.lineWidth = SIDE * 0.022
  for (let x = -SIDE; x < SIDE * 2; x += SIDE * 0.16) {
    g.beginPath()
    g.moveTo(x, 0)
    g.lineTo(x - SIDE * 0.5, SIDE)
    g.stroke()
  }
  return canvas
}

/** La muestra de un acabado de color: la misma forma con su degradado y su resplandor. */
function paintFinish(g: CanvasRenderingContext2D, preset: MaterialPreset): void {
  const { colors, glow } = preset.finish!
  g.fillStyle = DARK
  g.fillRect(0, 0, SIDE, SIDE)
  const paint = g.createLinearGradient(0, SIDE * 0.15, 0, SIDE * 0.85)
  colors.forEach((color, i) => paint.addColorStop(colors.length === 1 ? 0 : i / (colors.length - 1), color))
  const tile = new OffscreenCanvas(SIDE, SIDE)
  const t = tile.getContext('2d')!
  t.fillStyle = '#fff'
  squircle(t, SIDE * 0.66)
  t.fill()
  g.save()
  g.shadowColor = glow?.color ?? 'rgba(0,0,0,0.6)'
  g.shadowBlur = SIDE * (glow ? 0.16 : 0.07)
  g.fillStyle = paint
  g.beginPath()
  g.roundRect(SIDE * 0.17, SIDE * 0.17, SIDE * 0.66, SIDE * 0.66, SIDE * 0.24)
  g.fill()
  g.restore()
}

/** La muestra: un cuadrado redondeado con ese material y su sombra, sobre fondo oscuro. */
function paint(g: CanvasRenderingContext2D, preset: MaterialPreset, time: number): void {
  if (preset.finish) return paintFinish(g, preset)
  const material = preset.material
  const through = !material || material.kind === 'glass' || material.kind === 'frost' || material.kind === 'liquid'
  const side = SIDE * 0.76
  const round = material?.kind === 'orb'
  /** La forma de la muestra: redonda para los orbes. */
  const outline = (c: OffscreenCanvasRenderingContext2D, drop = 0) => {
    if (!round) return squircle(c, side, drop)
    c.beginPath()
    c.arc(SIDE / 2, SIDE / 2 + drop, side / 2, 0, Math.PI * 2)
  }
  g.fillStyle = DARK
  g.fillRect(0, 0, SIDE, SIDE)
  const back = through ? behind() : undefined
  if (back) g.drawImage(back, 0, 0)

  const silhouette = new OffscreenCanvas(SIDE, SIDE)
  const s = silhouette.getContext('2d')!
  s.fillStyle = '#fff'
  outline(s)
  s.fill()

  // La sombra, sin pintar la forma: así no ensucia lo que se ve a través.
  const cast = new OffscreenCanvas(SIDE, SIDE)
  const c = cast.getContext('2d')!
  c.filter = `blur(${SIDE * 0.05}px)`
  c.fillStyle = 'rgba(0,0,0,0.6)'
  outline(c, SIDE * 0.05)
  c.fill()
  c.filter = 'none'
  c.globalCompositeOperation = 'destination-out'
  outline(c)
  c.fill()
  g.drawImage(cast, 0, 0)

  if (back) {
    const soft = new OffscreenCanvas(SIDE, SIDE)
    const t = soft.getContext('2d')!
    t.filter = `blur(${Math.max(1, (material?.frost ?? preset.backdrop ?? 0.01) * SIDE * 2)}px)`
    t.drawImage(back, 0, 0)
    t.filter = 'none'
    if (material?.kind === 'liquid') g.drawImage(refracted(silhouette, soft, material, time), 0, 0)
    else {
      t.globalCompositeOperation = 'destination-in'
      t.drawImage(silhouette, 0, 0)
      g.drawImage(soft, 0, 0)
    }
  }
  if (material) g.drawImage(applyMaterial(silhouette, material, time), 0, 0)
}

const plain = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

export function MaterialsPanel({ filter = '', onFilter }: { filter?: string; onFilter?: (value: string) => void }) {
  const [create, setCreate] = useState<'shape' | 'text'>('shape')
  const [chosen, setChosen] = useState(ALL)
  const [showTheme, setShowTheme] = useState(false)
  // Los de siempre y los sacados de los proyectos.
  const mine = useMyLibrary((s) => s.materiales)
  const ready = useReady()
  const materials = useMemo(allMaterials, [mine, ready])
  const items = useStore((s) => s.items)
  const selection = useStore((s) => s.selection)
  const selected = items.filter((i) => selection.includes(i.id) && i.title && !i.title.graphic)
  const wanted = plain(filter.trim())
  const entries = materials.filter((preset) => !wanted || plain(searchable(preset.name, preset.group)).includes(wanted))

  const apply = (preset: MaterialPreset) => {
    if (selected.length) return commands.applyMaterialPreset(new Set(selected.map((i) => i.id)), preset.id)
    const text: Title = { ...styled('title', 'Material'), size: 0.2, bold: true }
    dropText({ shape: create === 'text' ? dressed(text, preset) : materialLayer(preset) }, player.time, 0)
  }

  return (
    <>
      <ModuleHeader
        title="Materiales"
        count={entries.length}
        search={filter}
        onSearch={(value) => onFilter?.(value)}
        searchPlaceholder={`Buscar entre ${materials.length} materiales`}
        filterOptions={filterChoices(groupNames(materials))}
        filterValue={chosen}
        onFilter={setChosen}
        hint={`${selected.length ? `Clic: se aplica a ${selected.length === 1 ? 'la capa elegida' : `las ${selected.length} capas elegidas`}.` : 'Arrastra uno sobre un texto o una forma, o elige y haz clic. Sin nada elegido, crea una capa.'} Colores, relieve, reflejos y animación: en las tarjetas de la capa, a la derecha. Las piezas de cristal y «Luz y cristal» están en Gráficos.`}
      />
      <button className="secondary" title="Tema del proyecto y componentes de interfaz" aria-pressed={showTheme} onClick={() => setShowTheme((open) => !open)}>
        {showTheme ? 'Volver a los materiales' : 'Tema e interfaz'}
      </button>
      {showTheme && <ThemePanel />}
      {!showTheme && (
        <>
      {selected.length ? (
        <button className="secondary" onClick={() => commands.applyMaterialPreset(new Set(selected.map((i) => i.id)), '')}>
          Quitar el material
        </button>
      ) : (
        <div className="segmented" role="tablist" aria-label="Qué crear">
          <button role="tab" aria-selected={create === 'shape'} aria-pressed={create === 'shape'} onClick={() => setCreate('shape')}>
            Crear forma
          </button>
          <button role="tab" aria-selected={create === 'text'} aria-pressed={create === 'text'} onClick={() => setCreate('text')}>
            Crear texto
          </button>
        </div>
      )}
      <Catalog
        kind="material"
        entries={entries}
        chosen={chosen}
        onChosen={setChosen}
        resetKey={filter}
        render={(preset) => (
          <Tile key={preset.id} name={preset.name} fav={['material', preset.id]} animate rest={0.6} drag={[MATERIAL_DRAG, preset.id]} onClick={() => apply(preset)} paint={(g, t) => paint(g, preset, t * 2)} />
        )}
      />
        </>
      )}
    </>
  )
}
