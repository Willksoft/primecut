/**
 * Tu logo en las piezas con marca: reemplazarlo en un clic (y que la pieza tome sus colores), elegir uno de la
 * biblioteca, pintarlo y ponerlo en todo el proyecto. También vale soltar una imagen de la biblioteca encima de la
 * pieza, en el visor o en la línea de tiempo.
 */
import { useState } from 'react'
import { Droplet, ImagePlus } from '../icons'
import { TAKES_LOGO } from '../model/graphics'
import { importLogo, setPieceLogo, useStore } from '../store'

export function PieceLogo({ id }: { id: number }) {
  const graphic = useStore((s) => s.items.find((i) => i.id === id)?.title?.graphic)
  const order = useStore((s) => s.order)
  const media = useStore((s) => s.media)
  // Al reemplazar el logo, la pieza toma sus colores (se puede apagar para quedarse con los de ahora).
  const [takeColors, setTakeColors] = useState(true)
  if (!graphic || !TAKES_LOGO.has(graphic.kind)) return null
  const pictures = order.filter((m) => media[m]?.info.image && !media[m].info.name.startsWith('Base '))
  const current = graphic.logo && media[graphic.logo] ? graphic.logo : ''

  return (
    <details className="perspective" open>
      <summary>Logo</summary>
      <div className="row">
        <button onClick={() => void importLogo(id, takeColors)} title="SVG, PNG, WebP, AVIF o JPG. También puedes soltar una imagen de la biblioteca encima de la pieza.">
          <ImagePlus size={14} /> {current ? 'Reemplazar logo…' : 'Poner tu logo…'}
        </button>
        {current && (
          <button className="secondary" onClick={() => setPieceLogo(id, { logo: current, logoColor: graphic.logoColor }, false, true)} title="Acento, fondo y texto a juego con el logo">
            <Droplet size={14} /> Sus colores
          </button>
        )}
      </div>
      <label className="row switch">
        <span>Tomar los colores del logo</span>
        <input type="checkbox" role="switch" checked={takeColors} onChange={(e) => setTakeColors(e.target.checked)} />
      </label>
      <label className="row switch">
        <span>Marca</span>
        <select aria-label="Logo de la pieza" value={current} onChange={(e) => setPieceLogo(id, { logo: e.target.value || undefined }, false, takeColors)}>
          <option value="">La de la pieza</option>
          {pictures.map((m) => (
            <option key={m} value={m}>
              {media[m].info.name}
            </option>
          ))}
        </select>
      </label>
      {current && (
        <div className="motion-buttons">
          <button className="secondary" onClick={() => setPieceLogo(id, { logo: current, logoColor: graphic.logoColor }, true, takeColors)} title="Lo pone en todas las piezas del proyecto que admiten logo">
            En todo el proyecto
          </button>
        </div>
      )}
      {current && (
        <label className="row switch">
          <span>Pintarlo de un color</span>
          <input type="checkbox" role="switch" checked={Boolean(graphic.logoColor)} onChange={(e) => setPieceLogo(id, { logo: current, logoColor: e.target.checked ? '#ffffff' : undefined })} />
          {graphic.logoColor && (
            <input type="color" aria-label="Color del logo" value={graphic.logoColor} onChange={(e) => setPieceLogo(id, { logo: current, logoColor: e.target.value })} />
          )}
        </label>
      )}
    </details>
  )
}
