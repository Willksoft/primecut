/** Módulo «Materiales»: todos en un sitio, para vestir textos y formas con un clic. */
import { useState } from 'react'
import { commands } from '../commands'
import { SIDE } from '../media/sample'
import { applyMaterial, refracted } from '../media/material'
import { dressed, MATERIAL_PRESETS, type MaterialPreset } from '../model/material-presets'
import { shaped } from '../model/shapes'
import { styled, type Title } from '../model/title'
import { dropText, player, useStore } from '../store'
import { Catalog } from './Catalog'
import { Tile } from './Tile'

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

/** La muestra: un cuadrado redondeado con ese material y su sombra, sobre fondo oscuro. */
function paint(g: CanvasRenderingContext2D, preset: MaterialPreset, time: number): void {
  const material = preset.material
  const through = !material || material.kind === 'glass' || material.kind === 'frost' || material.kind === 'liquid'
  const side = SIDE * 0.76
  g.fillStyle = DARK
  g.fillRect(0, 0, SIDE, SIDE)
  const back = through ? behind() : undefined
  if (back) g.drawImage(back, 0, 0)

  const silhouette = new OffscreenCanvas(SIDE, SIDE)
  const s = silhouette.getContext('2d')!
  s.fillStyle = '#fff'
  squircle(s, side)
  s.fill()

  // La sombra, sin pintar la forma: así no ensucia lo que se ve a través.
  const cast = new OffscreenCanvas(SIDE, SIDE)
  const c = cast.getContext('2d')!
  c.filter = `blur(${SIDE * 0.05}px)`
  c.fillStyle = 'rgba(0,0,0,0.6)'
  squircle(c, side, SIDE * 0.05)
  c.fill()
  c.filter = 'none'
  c.globalCompositeOperation = 'destination-out'
  squircle(c, side)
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

export function MaterialsPanel() {
  const [create, setCreate] = useState<'shape' | 'text'>('shape')
  const items = useStore((s) => s.items)
  const selection = useStore((s) => s.selection)
  const selected = items.filter((i) => selection.includes(i.id) && i.title && !i.title.graphic)

  const apply = (preset: MaterialPreset) => {
    if (selected.length) return commands.applyMaterialPreset(new Set(selected.map((i) => i.id)), preset.id)
    const base: Title =
      create === 'text'
        ? { ...styled('title', 'Material'), size: 0.2, bold: true }
        : { ...shaped('rect'), color: '#ffffff', shape: { kind: 'rect', width: 0.5, height: 0.3, corner: 0.5 } }
    dropText({ shape: dressed(base, preset) }, player.time, 0)
  }

  return (
    <>
      <p className="note">
        {selected.length
          ? `Clic: se aplica a ${selected.length === 1 ? 'la capa elegida' : `las ${selected.length} capas elegidas`}.`
          : 'Elige un texto o una forma para vestirlo. Sin nada elegido, el clic crea uno nuevo.'}
      </p>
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
        entries={MATERIAL_PRESETS}
        render={(preset) => (
          <Tile key={preset.id} name={preset.name} fav={['material', preset.id]} animate rest={0.6} onClick={() => apply(preset)} paint={(g, t) => paint(g, preset, t * 2)} />
        )}
      />
      <p className="note">Colores, relieve, reflejos y animación: en la pestaña «Estilo» de la capa. Las piezas de cristal y «Luz y cristal» están en Gráficos.</p>
    </>
  )
}
