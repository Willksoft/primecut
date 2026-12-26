/** Cambiar el nombre de algo de los espacios: un video, una carpeta o un proyecto. */
import { useEffect, useRef, useState } from 'react'
import { Sheet } from './Sheet'

export function PedirNombre({ valor, onListo, onClose }: { valor: string; onListo: (nombre: string) => void; onClose: () => void }) {
  const [nombre, setNombre] = useState(valor)
  const campo = useRef<HTMLInputElement>(null)
  useEffect(() => campo.current!.select(), [])
  return (
    <Sheet
      title="Cambiar nombre"
      action="Guardar"
      disabled={!nombre.trim()}
      onClose={onClose}
      onSubmit={() => {
        if (nombre.trim() !== valor) onListo(nombre.trim())
        onClose()
      }}
    >
      <div className="fields">
        <label htmlFor="nombre-nuevo">Nombre</label>
        <input id="nombre-nuevo" ref={campo} type="text" maxLength={80} value={nombre} onChange={(e) => setNombre(e.target.value)} />
      </div>
    </Sheet>
  )
}
