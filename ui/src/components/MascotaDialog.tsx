/** Personalizar al personaje del agente: una mascota ya vestida o la mezcla que se quiera. Se cambia al momento. */
import { useState } from 'react'
import { Agent, Pencil, Shuffle, Undo2 } from '../icons'
import { activarMascota, LARGO_NOMBRE, ponerMascota, ponerNombre, useMascota, useMascotaActiva, useNombrePropio } from '../mascota.ts'
import { CABEZA, CARA, COLORES, DE_SIEMPRE, ESPALDA, FORMAS, MASCOTAS, alAzar, iguales, nombreDeFabrica, type Gesto, type Mascota } from '../model/mascotas.ts'
import { useStore } from '../store'
import { Personaje } from './Personaje'
import { Sheet } from './Sheet'

type Apartado = 'todas' | keyof Mascota

const APARTADOS: { id: Apartado; nombre: string }[] = [
  { id: 'todas', nombre: 'Todas' },
  { id: 'forma', nombre: 'Forma' },
  { id: 'color', nombre: 'Color' },
  { id: 'cabeza', nombre: 'Cabeza' },
  { id: 'cara', nombre: 'Cara' },
  { id: 'espalda', nombre: 'Espalda' },
]
const LISTAS: Record<keyof Mascota, Record<string, { nombre: string }>> = { forma: FORMAS, color: COLORES, cabeza: CABEZA, cara: CARA, espalda: ESPALDA }

interface Ficha {
  id: string
  nombre: string
  mascota: Mascota
}

/** Las fichas de un apartado: las ya vestidas, o la de ahora con cada opción puesta. */
function fichasDe(apartado: Apartado, ahora: Mascota): Ficha[] {
  if (apartado === 'todas') return Object.entries(MASCOTAS).map(([id, { nombre, ...mascota }]) => ({ id, nombre, mascota }))
  const fichas = Object.entries(LISTAS[apartado]).map(([id, { nombre }]) => ({ id, nombre, mascota: { ...ahora, [apartado]: id } }))
  const obligado = apartado === 'forma' || apartado === 'color'
  return obligado ? fichas : [{ id: 'nada', nombre: 'Nada', mascota: { ...ahora, [apartado]: undefined } }, ...fichas]
}

const AL_CAMBIAR: readonly Gesto[] = ['contento', 'salta', 'guina', 'celebra']

export function MascotaDialog() {
  const mascota = useMascota()
  const activa = useMascotaActiva()
  const [apartado, setApartado] = useState<Apartado>('todas')
  const [orden, setOrden] = useState<{ gesto: Gesto; n: number }>()
  const poner = (nueva: Mascota) => {
    ponerMascota(nueva)
    setOrden((o) => ({ n: (o?.n ?? 0) + 1, gesto: AL_CAMBIAR[(o?.n ?? 0) % AL_CAMBIAR.length] }))
  }
  const propio = useNombrePropio()

  return (
    <Sheet title="Personalizar agente" action="Listo" wide only onSubmit={() => useStore.setState({ dialog: null })}>
      <div className="mascota-elegir" data-apagada={!activa || undefined}>
        <div className="mascota-muestra">
          {activa ? <Personaje lado={132} juega orden={orden} /> : <Agent size={64} className="mascota-icono" aria-hidden />}
          {activa ? (
            <label className="mascota-nombre">
              <input value={propio} maxLength={LARGO_NOMBRE} placeholder={nombreDeFabrica(mascota) ?? 'Ponle nombre'} onChange={(e) => ponerNombre(e.target.value)} aria-label="Nombre de tu mascota" title="Nombre de tu mascota" spellCheck={false} autoComplete="off" />
              <Pencil size={13} aria-hidden />
            </label>
          ) : (
            <strong>Sin mascota</strong>
          )}
          <div className="mascota-botones">
            <button type="button" className="secondary" disabled={!activa} onClick={() => poner(alAzar())}>
              <Shuffle size={15} /> Al azar
            </button>
            <button type="button" className="secondary" disabled={!activa || iguales(mascota, DE_SIEMPRE)} onClick={() => poner(DE_SIEMPRE)}>
              <Undo2 size={15} /> El original
            </button>
          </div>
          <label className="mascota-ver">
            Mostrar mascota
            <input type="checkbox" role="switch" checked={activa} onChange={(e) => activarMascota(e.target.checked)} />
          </label>
        </div>
        <div className="mascota-opciones" inert={!activa}>
          <div className="chips" role="group" aria-label="Qué cambiar">
            {APARTADOS.map(({ id, nombre }) => (
              <button key={id} type="button" className="chip" aria-pressed={apartado === id} onClick={() => setApartado(id)}>
                {nombre}
              </button>
            ))}
          </div>
          <div className="mascota-fichas" key={apartado}>
            {fichasDe(apartado, mascota).map((f) => (
              <button key={f.id} type="button" className="mascota-ficha" aria-pressed={iguales(f.mascota, mascota)} onClick={() => poner(f.mascota)}>
                <Personaje lado={46} mascota={f.mascota} posa />
                <span>{f.nombre}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </Sheet>
  )
}
