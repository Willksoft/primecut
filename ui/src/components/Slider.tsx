import type { CSSProperties, InputHTMLAttributes } from 'react'

/** Deslizador con la parte recorrida rellena; si el cero queda en medio, se rellena desde el cero. */
export function Slider(props: InputHTMLAttributes<HTMLInputElement> & { min: number; max: number; value: number }) {
  const at = (value: number) => ((value - props.min) / (props.max - props.min)) * 100
  const filled = at(props.value)
  const zero = props.min < 0 && props.max > 0 ? at(0) : 0
  return <input {...props} type="range" className="slider" style={{ '--filled': `${filled}%`, '--lo': `${Math.min(zero, filled)}%`, '--hi': `${Math.max(zero, filled)}%` } as CSSProperties} />
}
