/**
 * Lo del cliente en una tarjeta o en un proyecto: mandarle el video por un enlace y ver qué contestó. Él lo abre en su
 * navegador, sin instalar nada. Es `data-sin-ia`: lo que se manda fuera lo decide la persona.
 */
import { useState } from 'react'
import { copiarMensaje, mandar, tarjetaDe, type Destino } from '../cliente'
import { Check, Copy, Eye, MessageSquare } from '../icons'
import { revisar, type Tarjeta } from '../model/tablero'
import { tocar, useNube } from '../nube'
import { nubeApi } from '../nubeApi'

function estadoDe({ video, revision }: Pick<Tarjeta, 'video' | 'revision'>): string {
  if (revision) return revision.es === 'aprobada' ? `Aprobado por ${revision.nombre}` : `${revision.nombre} pidió cambios`
  return video ? 'Esperando respuesta' : 'Lo ve y lo comenta en su navegador, sin instalar nada.'
}

export function ParaCliente({ destino, fijo }: { destino: Destino; fijo?: boolean }) {
  const disponible = useNube((s) => s.disponible)
  useNube((s) => s.tableros)
  const [enviando, setEnviando] = useState(false)
  const sitio = 'tarjeta' in destino ? destino : tarjetaDe(destino.proyecto)
  const tarjeta = sitio?.tarjeta ?? { video: null, revision: null }
  if (!disponible || (fijo && !tarjeta.video && !tarjeta.revision)) return null
  const { video, revision } = tarjeta
  const enviar = async () => {
    setEnviando(true)
    try {
      await mandar(destino)
    } finally {
      setEnviando(false)
    }
  }
  return (
    <section className="para-cliente" data-revision={revision?.es ?? (video ? 'espera' : '')} aria-label="Para tu cliente" data-sin-ia>
      <strong>Para tu cliente</strong>
      <p role="status">
        {revision?.es === 'aprobada' ? <Check size={14} aria-hidden /> : revision ? <MessageSquare size={14} aria-hidden /> : null}
        <span>{estadoDe(tarjeta)}</span>
      </p>
      <div>
        {!fijo && (
          <button type="button" className="secondary" disabled={enviando} onClick={() => void enviar()}>
            {enviando ? 'Enviando' : video ? 'Nueva versión' : 'Enviar video'}
          </button>
        )}
        {!fijo && sitio && video && revision?.es !== 'aprobada' && (
          <button type="button" className="secondary" onClick={() => tocar(sitio.tablero, (doc, quien, en) => revisar(doc, sitio.tarjeta.id, 'aprobada', quien, en))}>
            Aprobado
          </button>
        )}
        {sitio && video && (
          <>
            <button type="button" className="icon" onClick={() => void copiarMensaje(sitio.tarjeta.titulo, video.archivo)} aria-label="Copiar mensaje con el enlace" title="Copiar mensaje con el enlace">
              <Copy size={14} />
            </button>
            <button type="button" className="icon" onClick={() => void nubeApi.verVideo(video.archivo)} aria-label="Ver como tu cliente" title="Ver como tu cliente">
              <Eye size={14} />
            </button>
          </>
        )}
      </div>
    </section>
  )
}
