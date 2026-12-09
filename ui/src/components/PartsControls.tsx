/** Las partes de una pieza: ocultar, cambiar de color o de texto y sacar cada una a su capa. */
import { Eye, EyeOff, Layers } from '../icons'
import { useEffect, useRef, useState } from 'react'
import { drawGraphic, partsOf } from '../media/graphics'
import { parted, type Part, type Scan } from '../media/pieceparts'
import type { Graphic } from '../model/graphics'
import type { Title } from '../model/title'
import { extractPart, nativeLayers, splitParts, useStore } from '../store'

function Thumb({ title, part, tall }: { title: Title; part: Part; tall: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [width, height] = tall ? [36, 64] : [64, 36]
  useEffect(() => {
    const target = canvas.current!
    // Se dibujan de una en una, sin trabar el panel.
    const timer = window.setTimeout(() => {
      const big = new OffscreenCanvas(width * 5, height * 5)
      const graphic = title.graphic!
      const alone: Title = { ...title, x: 0.5, y: 0.5, graphic: { ...graphic, only: [part.id], hide: undefined, back: undefined } }
      const pen = big.getContext('2d', { willReadFrequently: true })!
      // Se prueba en varios instantes: en alguno puede estar todavía transparente.
      for (const time of part.times) {
        pen.clearRect(0, 0, big.width, big.height)
        drawGraphic(pen, alone, { width: big.width, height: big.height }, time)
        const { data } = pen.getImageData(0, 0, big.width, big.height)
        if (data.some((v, i) => i % 4 === 3 && v > 24)) break
      }
      const g = target.getContext('2d')!
      g.clearRect(0, 0, target.width, target.height)
      g.drawImage(big, 0, 0, target.width, target.height)
    }, part.id * 15)
    return () => clearTimeout(timer)
  }, [title, part, width, height])
  return <canvas ref={canvas} width={width * 2} height={height * 2} style={{ width, height }} />
}

export function PartsControls({ title, id, set }: { title: Title; id: number; set: (change: Partial<Graphic>) => void }) {
  const graphic = title.graphic!
  const tall = useStore((s) => s.format === '9:16')
  const [scan, setScan] = useState<Scan | null>(null)
  // Al cambiar de pieza o de textos, la lista deja de valer.
  const key = `${id}|${graphic.kind}|${title.text}|${graphic.second ?? ''}|${graphic.value ?? ''}`
  useEffect(() => setScan(null), [key])

  const hidden = new Set(graphic.hide)
  const shown = scan ? scan.parts.filter((p) => !graphic.only?.length || graphic.only.includes(p.id)) : []
  const hide = (part: number) => {
    const next = new Set(hidden)
    if (!next.delete(part)) next.add(part)
    set({ hide: next.size ? [...next] : undefined })
  }
  const tone = (part: number, color: string) => set({ tones: { ...graphic.tones, [part]: color } })
  const word = (from: string, to: string) => {
    const words = { ...graphic.words, [from]: to }
    if (to === from) delete words[from]
    set({ words: Object.keys(words).length ? words : undefined })
  }

  return (
    <div className="section-body parts">
      <h3 className="panel-title">Partes de la pieza</h3>
      {!scan ? (
        <>
          <p className="note">Oculta, colorea o cambia el texto de cada parte, o sácala a su propia capa para moverla y animarla aparte.</p>
          <button className="secondary" onClick={() => setScan(partsOf(title))}>
            <Layers size={14} /> Ver las partes
          </button>
        </>
      ) : (
        <>
          <button className="secondary" disabled={shown.length < 2} onClick={() => splitParts(id, shown.map((p) => p.id))}>
            <Layers size={14} /> Separar todas en capas
          </button>
          <button className="secondary" onClick={() => nativeLayers(id)} title="Textos y figuras sencillas pasan a capas de texto y de forma, como se ven en el cursor">
            <Layers size={14} /> Capas editables
          </button>
          <ul className="part-list">
            {shown.map((part) => (
              <li key={part.id} data-off={hidden.has(part.id) || undefined}>
                <Thumb title={title} part={part} tall={tall} />
                <span title={part.name}>{part.name}</span>
                {part.kind !== 'imagen' && (
                  <input type="color" aria-label={`Color de ${part.name}`} title="Color" value={graphic.tones?.[part.id] ?? part.color ?? '#ffffff'} onChange={(e) => tone(part.id, e.target.value)} />
                )}
                <button className="icon" aria-pressed={hidden.has(part.id)} aria-label={`Ocultar ${part.name}`} title={hidden.has(part.id) ? 'Mostrar' : 'Ocultar'} onClick={() => hide(part.id)}>
                  {hidden.has(part.id) ? <EyeOff size={13} /> : <Eye size={13} />}
                </button>
                <button className="icon" disabled={shown.length < 2} aria-label={`Sacar ${part.name} a su capa`} title="Sacar a su capa" onClick={() => extractPart(id, part.id)}>
                  <Layers size={13} />
                </button>
              </li>
            ))}
          </ul>
          {scan.texts.length > 0 && (
            <>
              <span className="label">Textos de dentro</span>
              {scan.texts.map((text) => (
                <input key={text} type="text" aria-label={`En vez de «${text}»`} title={`En vez de «${text}»`} value={graphic.words?.[text] ?? text} onChange={(e) => word(text, e.target.value)} />
              ))}
            </>
          )}
          {parted(graphic) && !graphic.only?.length && (
            <button className="secondary" onClick={() => set({ hide: undefined, tones: undefined, words: undefined })}>
              Dejar como venía
            </button>
          )}
        </>
      )}
    </div>
  )
}
