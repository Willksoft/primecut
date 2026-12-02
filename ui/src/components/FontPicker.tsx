import { ChevronDown } from 'lucide-react'
import { useEffect, useState } from 'react'
import { loadFont } from '../media/webfonts'
import { familyOf, fontName, type Title } from '../model/title'
import { FontGrid } from './Fonts'

/** La letra del texto elegido; al abrirlo, todas con su muestra. */
export function FontPicker({ value, onPick, text }: { value: string | undefined; onPick: (font: string) => void; text?: string }) {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    void loadFont(value).catch(() => {})
  }, [value])

  return (
    <div className="fonts">
      <button className="toggle current" aria-expanded={open} onClick={() => setOpen(!open)} style={{ fontFamily: familyOf({ font: value ?? 'inter' } as Title) }}>
        <span>{fontName(value)}</span>
        <ChevronDown size={14} aria-hidden />
      </button>
      {open && (
        <div className="font-list">
          <FontGrid value={value} onPick={onPick} text={text} />
        </div>
      )}
    </div>
  )
}
