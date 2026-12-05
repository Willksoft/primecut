import { AlignCenter, AlignJustify, AlignLeft, AlignRight } from '../icons'
import type { Title } from '../model/title'

const ALIGNS: [Title['align'], string, typeof AlignLeft][] = [
  ['left', 'Izquierda', AlignLeft],
  ['center', 'Centro', AlignCenter],
  ['right', 'Derecha', AlignRight],
  ['justify', 'Justificar', AlignJustify],
]

/** La alineación de un texto: cada opción con su dibujo; el nombre se lee al pasar por encima. */
export function AlignButtons({ value, onPick, className }: { value: Title['align']; onPick: (align: Title['align']) => void; className: string }) {
  return (
    <div className={`${className} align-buttons`} role="group" aria-label="Alineación">
      {ALIGNS.map(([align, name, Icon]) => (
        <button key={align} type="button" aria-pressed={value === align} aria-label={name} title={name} onClick={() => onPick(align)}>
          <Icon size={17} aria-hidden />
        </button>
      ))}
    </div>
  )
}
