/** Lo que se ve de un video sin abrirlo: qué dijo el cliente, para cuándo es, quién lo lleva y cuánto se ha comentado. */
import { MessageSquare } from '../icons'
import { locale } from '../i18n/lang'
import { cuando, type Tarjeta } from '../model/tablero'
import { Retrato } from './Compartir'

const dia = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', timeZone: 'UTC' })

/** Hoy en este equipo, como la escribe un campo de fecha. */
export const hoy = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function DatosVideo({ tarjeta }: { tarjeta: Tarjeta }) {
  const plazo = cuando(tarjeta.fecha, hoy())
  const { revision } = tarjeta
  return (
    <>
      {(revision || tarjeta.video) && (
        <span className="tarjeta-revision" data-revision={revision?.es ?? 'espera'}>
          {revision ? (revision.es === 'aprobada' ? 'Aprobado' : 'Pide cambios') : 'Con el cliente'}
        </span>
      )}
      {(plazo || tarjeta.persona || tarjeta.comentarios > 0) && (
        <span className="tarjeta-pie">
          {plazo && <time data-plazo={plazo}>{dia.format(new Date(tarjeta.fecha))}</time>}
          {tarjeta.comentarios > 0 && (
            <span>
              <MessageSquare size={13} aria-hidden /> {tarjeta.comentarios}
            </span>
          )}
          {tarjeta.persona && <Retrato nombre={tarjeta.persona} size={20} />}
        </span>
      )}
    </>
  )
}
