/** El botón de distribuciones: un menú con un dibujo de cómo queda cada una. */
import { LayoutPanelLeft } from 'lucide-react'
import { LAYOUTS, type LayoutId } from '../model/layouts'
import { setPref, usePrefs } from '../preferences'
import { Dropdown } from './Dropdown'

/** Rectángulos [x, y, ancho, alto, clase] de cada distribución, en un cuadro de 40×28. */
const SHAPES: Record<LayoutId, [number, number, number, number, 'bar' | 'panel' | 'viewer' | 'rail'][]> = {
  classic: [[2, 6, 9, 13, 'panel'], [12, 6, 16, 13, 'viewer'], [29, 6, 9, 13, 'panel'], [2, 20, 36, 6, 'panel']],
  rail: [[2, 6, 4, 20, 'rail'], [7, 6, 8, 13, 'panel'], [16, 6, 13, 13, 'viewer'], [30, 6, 8, 13, 'panel'], [7, 20, 31, 6, 'panel']],
  railRight: [[34, 6, 4, 20, 'rail'], [2, 6, 8, 13, 'panel'], [11, 6, 13, 13, 'viewer'], [25, 6, 8, 13, 'panel'], [2, 20, 31, 6, 'panel']],
  reels: [[2, 6, 4, 20, 'rail'], [7, 6, 8, 20, 'viewer'], [16, 6, 12, 13, 'panel'], [29, 6, 9, 13, 'panel'], [16, 20, 22, 6, 'panel']],
  reelsRight: [[34, 6, 4, 20, 'rail'], [25, 6, 8, 20, 'viewer'], [12, 6, 12, 13, 'panel'], [2, 6, 9, 13, 'panel'], [2, 20, 22, 6, 'panel']],
  mirror: [[2, 6, 9, 13, 'panel'], [12, 6, 16, 13, 'viewer'], [29, 6, 9, 13, 'panel'], [2, 20, 36, 6, 'panel']],
  focus: [[2, 6, 4, 20, 'rail'], [7, 6, 5, 13, 'panel'], [13, 6, 19, 13, 'viewer'], [33, 6, 5, 13, 'panel'], [7, 20, 31, 6, 'panel']],
}

function Thumb({ id }: { id: LayoutId }) {
  return (
    <svg className="layout-thumb" width="40" height="28" viewBox="0 0 40 28" aria-hidden>
      <rect x="0.5" y="0.5" width="39" height="27" rx="3" fill="none" stroke="currentColor" opacity="0.45" />
      <rect x="2" y="2" width="36" height="3" rx="1" fill="currentColor" opacity="0.25" />
      {SHAPES[id].map(([x, y, w, h, kind], n) => (
        <rect key={n} x={x} y={y} width={w} height={h} rx="1" fill={kind === 'viewer' ? 'var(--accent)' : 'currentColor'} opacity={kind === 'viewer' ? 0.9 : kind === 'rail' ? 0.5 : 0.28} />
      ))}
    </svg>
  )
}

export function LayoutMenu() {
  const layout = usePrefs((s) => s.layout)
  return (
    <Dropdown
      label="Distribución"
      value={layout}
      onPick={(id) => setPref('layout', id as LayoutId)}
      icon={<LayoutPanelLeft size={17} aria-hidden />}
      title="Distribución de la ventana"
      wide={300}
      options={LAYOUTS.map((l) => ({ id: l.id, label: l.name, hint: l.hint, art: <Thumb id={l.id} /> }))}
    />
  )
}
