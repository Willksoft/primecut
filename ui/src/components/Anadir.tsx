/** Añadir algo escribiendo su nombre: un video, un estado o una carpeta. */
import { useState, type KeyboardEvent } from 'react'
import { Film, Plus } from '../icons'
import type { ProjectSummary } from '../platform'

const llano = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').trim().toLowerCase()
const SUGERIDOS = 5

/**
 * Un botón que se vuelve campo para escribir el nombre de lo nuevo. Enter lo añade y deja seguir escribiendo (con `uno`, no). Con `ya` ofrece
 * debajo los videos que ya existen; escribir el nombre de uno es lo mismo que elegirlo.
 */
export function Anadir({ texto, sitio, className, uno, ya = [], onNuevo }: { texto: string; sitio: string; className: string; uno?: boolean; ya?: ProjectSummary[]; onNuevo: (nombre: string, proyecto?: ProjectSummary) => void }) {
  const [escribiendo, setEscribiendo] = useState(false)
  const [busca, setBusca] = useState('')
  const poner = (campo: HTMLInputElement) => {
    const nombre = campo.value.trim()
    campo.value = ''
    setBusca('')
    if (nombre) onNuevo(nombre, ya.find((p) => llano(p.name) === llano(nombre)))
  }
  if (!escribiendo)
    return (
      <button className={className} onClick={() => setEscribiendo(true)}>
        <Plus size={16} aria-hidden /> <span>{texto}</span>
      </button>
    )
  const sugeridos = ya.filter((p) => llano(p.name).includes(llano(busca))).slice(0, SUGERIDOS)
  const campo = (
    <input
      className={`${className} escribiendo`}
      autoFocus
      placeholder={sitio}
      aria-label={sitio}
      onChange={(e) => setBusca(e.target.value)}
      onBlur={(e) => {
        poner(e.currentTarget)
        setEscribiendo(false)
      }}
      onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
          poner(e.currentTarget)
          if (uno) setEscribiendo(false)
        }
        if (e.key === 'Escape') {
          e.preventDefault()
          e.stopPropagation()
          e.currentTarget.value = ''
          setEscribiendo(false)
        }
      }}
    />
  )
  if (!sugeridos.length) return campo
  return (
    <>
      {campo}
      <div className="anadir-ya" role="group" aria-label="Los que ya tienes">
        {sugeridos.map((p) => (
          // Sin quitarle el foco al campo: si no, al salir de él se añadiría lo que se llevaba escrito.
          <button key={p.id} onPointerDown={(e) => e.preventDefault()} onClick={() => onNuevo(p.name, p)} title={p.name}>
            {p.thumbnail ? <img src={p.thumbnail} alt="" loading="lazy" /> : <Film size={14} aria-hidden />}
            <span translate="no">{p.name}</span>
          </button>
        ))}
      </div>
    </>
  )
}
