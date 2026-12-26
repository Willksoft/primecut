/** Un video del proyecto: abrirlo en el editor, sus datos, lo del cliente y los comentarios. */
import { useEffect, useId, useState } from 'react'
import { abrirProyecto, proyectoAqui, subirProyecto } from '../videos'
import { useCompartido } from '../compartido'
import { locale } from '../i18n/lang'
import { Pencil, Trash2, Users, X } from '../icons'
import { codigoDe, type Documento } from '../model/nube'
import { cambiarTarjeta, comentar, comentariosDe, guardarEn, moverTarjeta, quitarTarjeta, type Carpeta, type Estado, type Tarjeta } from '../model/tablero'
import { tocar, useNube } from '../nube'
import { useStore } from '../store'
import { Retrato } from './Compartir'
import { ParaCliente } from './ParaCliente'

const hora = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

/** Un texto que se cambia en su sitio: Enter o salir lo guarda, Esc lo deja como estaba. */
export function EnSuSitio({ valor, onCambio, etiqueta, className, fijo }: { valor: string; onCambio: (texto: string) => void; etiqueta: string; className?: string; fijo: boolean }) {
  const [texto, setTexto] = useState(valor)
  useEffect(() => setTexto(valor), [valor])
  const guardar = () => {
    const limpio = texto.trim()
    if (limpio && limpio !== valor) onCambio(limpio)
    else setTexto(valor)
  }
  return (
    <input
      className={className}
      value={texto}
      readOnly={fijo}
      aria-label={etiqueta}
      onChange={(e) => setTexto(e.target.value)}
      onBlur={guardar}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.currentTarget.blur()
        if (e.key === 'Escape') {
          e.preventDefault()
          e.stopPropagation()
          setTexto(valor)
        }
      }}
    />
  )
}

const CAMPOS = [
  ['cliente', 'Cliente', 'text'],
  ['contacto', 'Contacto', 'text'],
  ['persona', 'Responsable', 'text'],
  ['fecha', 'Fecha', 'date'],
] as const

/** Un dato del video: se guarda al salir de él, no letra a letra. */
function Campo({ nombre, valor, tipo, fijo, sugeridos, onCambio }: { nombre: string; valor: string; tipo: 'text' | 'date' | 'nota'; fijo: boolean; sugeridos?: string[]; onCambio: (texto: string) => void }) {
  const lista = useId()
  const [texto, setTexto] = useState(valor)
  useEffect(() => setTexto(valor), [valor])
  const guardar = () => texto.trim() !== valor && onCambio(texto.trim())
  return (
    <label className="field">
      <span>{nombre}</span>
      {tipo === 'nota' ? (
        <textarea rows={4} value={texto} readOnly={fijo} onChange={(e) => setTexto(e.target.value)} onBlur={guardar} />
      ) : (
        <input type={tipo} value={texto} readOnly={fijo} list={sugeridos?.length ? lista : undefined} onChange={(e) => (tipo === 'date' ? onCambio(e.target.value) : setTexto(e.target.value))} onBlur={() => tipo === 'text' && guardar()} />
      )}
      {sugeridos && sugeridos.length > 0 && (
        <datalist id={lista}>
          {sugeridos.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
      )}
    </label>
  )
}

export function Detalle({ id, doc, estados, carpetas, tarjeta, personas, fija, onCerrar }: { id: string; doc: Documento; estados: Estado[]; carpetas: Carpeta[]; tarjeta: Tarjeta; personas: string[]; fija: boolean; onCerrar: () => void }) {
  const proyectos = useStore((s) => s.projects)
  const vinculos = useCompartido((s) => s.vinculos)
  const compartida = useNube((s) => Boolean(s.tableros[id]?.enlace))
  const [dicho, setDicho] = useState('')
  // Se abre solo si ya hay algo escrito: para empezar basta con el nombre.
  const [conDatos] = useState(() => Boolean(tarjeta.nota || CAMPOS.some(([campo]) => tarjeta[campo])))
  const comentarios = comentariosDe(doc, tarjeta.id)
  const cambiar = (campos: Parameters<typeof cambiarTarjeta>[2]) => tocar(id, (d, quien, en) => cambiarTarjeta(d, tarjeta.id, campos, quien, en))
  const decir = () => {
    if (!dicho.trim()) return
    tocar(id, (d, quien, en) => comentar(d, tarjeta.id, dicho.trim(), quien, en))
    setDicho('')
  }
  const enlazar = (proyecto: string) => {
    const p = proyectos.find((x) => x.id === proyecto)
    const v = vinculos[proyecto]
    cambiar({ proyecto: p ? { id: p.id, nombre: p.name, ...(v ? { codigo: codigoDe(v.enlace.carpeta, v.enlace.archivo) } : {}) } : null })
  }
  const aqui = proyectoAqui(tarjeta.proyecto, proyectos, vinculos)
  return (
    <aside className="tablero-lado" aria-label="Video">
      <header>
        <EnSuSitio className="tarjeta-titulo" valor={tarjeta.titulo} etiqueta="Nombre del video" fijo={fija} onCambio={(titulo) => cambiar({ titulo })} />
        <button className="icon" onClick={onCerrar} aria-label="Cerrar" title="Cerrar">
          <X size={15} />
        </button>
      </header>
      <div className="tablero-lado-cuerpo">
        {(tarjeta.proyecto || !fija) && (
          <button type="button" className="primary" onClick={() => void abrirProyecto(id, tarjeta)}>
            <Pencil size={15} aria-hidden /> {tarjeta.proyecto ? 'Abrir en el editor' : 'Empezar a editar'}
          </button>
        )}
        {compartida && !fija && aqui && !vinculos[aqui.id] && (
          <button type="button" className="secondary" data-sin-ia onClick={() => void subirProyecto(id, aqui)}>
            <Users size={15} aria-hidden /> Compartir video
          </button>
        )}
        {!tarjeta.proyecto && !fija && proyectos.length > 0 && (
          <label className="field">
            <span>O usa uno que ya tienes</span>
            <select value="" onChange={(e) => enlazar(e.target.value)}>
              <option value="">Elegir</option>
              {proyectos.map((p) => (
                <option key={p.id} value={p.id} translate="no">
                  {p.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className="field">
          <span>Estado</span>
          <select value={tarjeta.estado} disabled={fija} onChange={(e) => tocar(id, (d, quien, en) => moverTarjeta(d, tarjeta.id, e.target.value, null, quien, en))}>
            {estados.map((e) => (
              <option key={e.id} value={e.id} translate="no">
                {e.nombre}
              </option>
            ))}
          </select>
        </label>
        {carpetas.length > 0 && (
          <label className="field">
            <span>Carpeta</span>
            <select value={tarjeta.carpeta} disabled={fija} onChange={(e) => tocar(id, (d, quien, en) => guardarEn(d, tarjeta.id, e.target.value, quien, en))}>
              <option value="">Ninguna</option>
              {carpetas.map((c) => (
                <option key={c.id} value={c.id} translate="no">
                  {c.nombre}
                </option>
              ))}
            </select>
          </label>
        )}
        <ParaCliente destino={{ tablero: id, tarjeta }} fijo={fija} />
        <details className="tarjeta-datos" open={conDatos}>
          <summary>Cliente, fecha y notas</summary>
          {CAMPOS.map(([campo, nombre, tipo]) => (
            <Campo key={`${tarjeta.id}-${campo}`} nombre={nombre} tipo={tipo} valor={tarjeta[campo]} fijo={fija} sugeridos={campo === 'persona' ? personas : undefined} onCambio={(texto) => cambiar({ [campo]: texto })} />
          ))}
          <Campo key={`${tarjeta.id}-nota`} nombre="Notas" tipo="nota" valor={tarjeta.nota} fijo={fija} onCambio={(nota) => cambiar({ nota })} />
        </details>
        <h3>Comentarios</h3>
        <ul className="comentarios">
          {comentarios.map((c) => (
            <li key={c.id}>
              <Retrato nombre={c.nombre} size={24} />
              <div>
                <p>
                  <strong>{c.nombre}</strong> <time>{hora.format(c.en)}</time>
                </p>
                <p className="comentario-texto">{c.texto}</p>
              </div>
            </li>
          ))}
        </ul>
        {!fija && (
          <form
            className="comentar"
            onSubmit={(e) => {
              e.preventDefault()
              decir()
            }}
          >
            <input value={dicho} onChange={(e) => setDicho(e.target.value)} placeholder="Escribe un comentario" aria-label="Escribe un comentario" />
            <button className="secondary" disabled={!dicho.trim()}>
              Comentar
            </button>
          </form>
        )}
      </div>
      {!fija && (
        <footer>
          <button
            className="link"
            onClick={() => {
              tocar(id, (d, quien, en) => quitarTarjeta(d, tarjeta.id, quien, en))
              onCerrar()
            }}
          >
            <Trash2 size={14} aria-hidden /> Quitar del proyecto
          </button>
        </footer>
      )}
    </aside>
  )
}
