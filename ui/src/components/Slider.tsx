import type { CSSProperties, InputHTMLAttributes } from 'react'

/** Deslizador con la parte recorrida rellena. */
export function Slider(props: InputHTMLAttributes<HTMLInputElement> & { min: number; max: number; value: number }) {
  const filled = ((props.value - props.min) / (props.max - props.min)) * 100
  return <input {...props} type="range" className="slider" style={{ '--filled': `${filled}%` } as CSSProperties} />
}
