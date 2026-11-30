/** Tu logo en las piezas con marca: elegirlo, importarlo, pintarlo y ponerlo en todo el proyecto. */
import { ImagePlus } from 'lucide-react'
import { TAKES_LOGO } from '../model/graphics'
import { importLogo, setPieceLogo, useStore } from '../store'

export function PieceLogo({ id }: { id: number }) {
  const graphic = useStore((s) => s.items.find((i) => i.id === id)?.title?.graphic)
  const order = useStore((s) => s.order)
  const media = useStore((s) => s.media)
  if (!graphic || !TAKES_LOGO.has(graphic.kind)) return null
  const pictures = order.filter((m) => media[m]?.info.image && !media[m].info.name.startsWith('Base '))
  const current = graphic.logo && media[graphic.logo] ? graphic.logo : ''

  return (
    <details className="perspective" open>
      <summary>Logo</summary>
      <label className="row switch">
        <span>Marca</span>
        <select aria-label="Logo de la pieza" value={current} onChange={(e) => setPieceLogo(id, { logo: e.target.value || undefined })}>
          <option value="">La de la pieza</option>
          {pictures.map((m) => (
            <option key={m} value={m}>
              {media[m].info.name}
            </option>
          ))}
        </select>
      </label>
      <div className="row">
        <button className="secondary" onClick={() => void importLogo(id)} title="SVG, PNG, WebP, AVIF o JPG">
          <ImagePlus size={14} /> Importar logo…
        </button>
        {current && (
          <button className="secondary" onClick={() => setPieceLogo(id, { logo: current, logoColor: graphic.logoColor }, true)} title="Lo pone en todas las piezas del proyecto que admiten logo">
            En todo el proyecto
          </button>
        )}
      </div>
      {current && (
        <label className="row switch">
          <span>Pintarlo de un color</span>
          <input type="checkbox" checked={Boolean(graphic.logoColor)} onChange={(e) => setPieceLogo(id, { logo: current, logoColor: e.target.checked ? '#ffffff' : undefined })} />
          {graphic.logoColor && (
            <input type="color" aria-label="Color del logo" value={graphic.logoColor} onChange={(e) => setPieceLogo(id, { logo: current, logoColor: e.target.value })} />
          )}
        </label>
      )}
    </details>
  )
}
