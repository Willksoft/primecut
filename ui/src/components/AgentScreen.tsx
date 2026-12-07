/**
 * La pantalla «Agente»: se abre encima del editor y se le pide un video en palabras. Como un gestor
 * de agentes: a la izquierda los proyectos y sus conversaciones (AgentSidebar); en el centro la
 * conversación, con la bitácora de lo que hace y lo que se le escribe; a la derecha lo último que
 * miró y el proyecto que va montando en un timeline pequeño (solo para mirar). Lo que hace entra en
 * el editor de siempre: un video nuevo se abre como proyecto y los cambios sobre un proyecto se
 * deshacen con Ctrl+Z.
 * Todo es `data-sin-ia`: una IA que maneja la aplicación no puede lanzar al agente ni tocar su clave.
 */
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import {
  abrirEnEditor,
  aplicar,
  cerrarAgente,
  descartar,
  deshacerAgente,
  elegirDestino,
  elegirMaterial,
  enviar,
  guardarAjustes,
  lineasDe,
  parar,
  quedarmeConLoMio,
  quitarAdjunto,
  useAgente,
  useVista,
  type Turno,
} from '../agente'
import { Agent, ArrowUp, Plus, X } from '../icons'
import { filas, frase, reloj, ultimasImagenes, type Fila, type Linea } from '../model/agente'
import { hosted } from '../platform'
import { projectData, useStore } from '../store'
import { AgentSidebar, estadoDe } from './AgentSidebar'
import { Dropdown } from './Dropdown'

const COLORES: Record<Fila['nombre'], string> = { Textos: '#6d46b8', Elementos: '#2f6f8f', Video: '#5b5b66', Sonido: '#2f7d4f' }

const nombreDeArchivo = (ruta: string) => ruta.split(/[\\/]/).pop() ?? ruta

/** El reloj del encargo en marcha. */
function useAhora(activo: boolean): number {
  const [ahora, setAhora] = useState(() => Date.now())
  useEffect(() => {
    if (!activo) return
    const id = window.setInterval(() => setAhora(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [activo])
  return ahora
}

function Paso({ linea, onVer }: { linea: Linea; onVer: (url: string) => void }) {
  return (
    <li className="agente-paso" data-tipo={linea.tipo}>
      <time>{linea.tipo === 'tu' ? '—' : reloj(linea.en)}</time>
      <i aria-hidden />
      <div>
        <span>
          {linea.texto}
          {linea.veces && linea.veces > 1 ? <small> · {linea.veces} veces</small> : null}
        </span>
        {linea.imagenes && linea.imagenes.length > 0 && (
          <div className="agente-tira">
            {linea.imagenes.slice(0, 3).map((url, i) => (
              <button key={`${i}-${url}`} onClick={() => onVer(url)} aria-label="Ver en grande">
                <img src={url} alt="" />
              </button>
            ))}
          </div>
        )}
      </div>
    </li>
  )
}

function Encargo({ turno, ultimo, trabajando, onVer }: { turno: Turno; ultimo: boolean; trabajando: boolean; onVer: (url: string) => void }) {
  const lineas = lineasDe(turno, ultimo, trabajando)
  const r = turno.resumen
  return (
    <article className="agente-encargo">
      <p className="agente-dicho">{turno.encargo}</p>
      <ol className="agente-riel">
        {lineas.map((l, i) => (
          <Paso key={i} linea={l} onVer={onVer} />
        ))}
      </ol>
      {r?.resumenDelModelo && <p className="agente-resumen">{r.resumenDelModelo}</p>}
      {r && <p className="agente-cuenta">{reloj(r.segundos * 1000)}</p>}
    </article>
  )
}

/** Los botones de lo que acaba de entregar. */
function Decision() {
  const { modo, resultado, trabajando, conflicto, turnos, puedeDeshacer, proyectoId } = useVista()
  const abierto = useStore((s) => s.projectId)
  const ultimo = turnos.at(-1)?.resumen
  if (trabajando || !ultimo) return null
  if (conflicto)
    return (
      <div className="agente-decide">
        <p>{ultimo.estado === 'terminado' ? 'Cambiaste el proyecto mientras el agente trabajaba.' : 'No terminó del todo. Puedes poner lo que hizo o dejarlo.'}</p>
        <div>
          <button className="primary" onClick={() => void aplicar()}>
            Poner lo del agente
          </button>
          <button className="secondary" onClick={quedarmeConLoMio}>
            Dejar el mío
          </button>
        </div>
      </div>
    )
  if (modo === 'nuevo' && resultado)
    return (
      <div className="agente-decide">
        <div>
          <button className="primary" onClick={() => void abrirEnEditor()}>
            Abrir en el editor
          </button>
          <button className="secondary" onClick={descartar}>
            Descartar
          </button>
        </div>
      </div>
    )
  if (modo === 'proyecto' && (puedeDeshacer || proyectoId !== abierto))
    return (
      <div className="agente-decide">
        <div>
          {proyectoId !== abierto && (
            <button className="primary" onClick={() => void abrirEnEditor()}>
              Abrir en el editor
            </button>
          )}
          {puedeDeshacer && (
            <button className="secondary" onClick={() => void deshacerAgente()}>
              Deshacer lo del agente
            </button>
          )}
        </div>
      </div>
    )
  return null
}

/** El modelo y su clave: la clave se escribe aquí y no vuelve a verse. */
function Ajustes({ onCerrar }: { onCerrar: () => void }) {
  const ajustes = useAgente((s) => s.ajustes)
  const [proveedor, setProveedor] = useState(ajustes?.proveedor ?? '')
  const [modelo, setModelo] = useState(ajustes?.modelo ?? '')
  const [clave, setClave] = useState('')
  if (!ajustes) return null
  const elegido = ajustes.proveedores.find((p) => p.id === proveedor)
  const ayuda = elegido?.guardada ? 'Hay una clave guardada: escribe otra para cambiarla.' : elegido?.entorno ? `Se usa la de Windows (${elegido.variable}).` : 'Pega la clave de este proveedor.'
  const guardar = async () => {
    if (await guardarAjustes(proveedor, modelo, clave.trim() ? clave : undefined)) onCerrar()
  }
  return (
    <div className="agente-ajustes" role="group" aria-label="Modelo del agente">
      <Dropdown label="Proveedor" options={ajustes.proveedores.map((p) => ({ id: p.id, label: p.nombre }))} value={proveedor} onPick={setProveedor} />
      <label>
        <span>Modelo</span>
        <input value={modelo} onChange={(e) => setModelo(e.target.value)} spellCheck={false} />
      </label>
      <label>
        <span>Clave</span>
        <input type="password" value={clave} onChange={(e) => setClave(e.target.value)} placeholder={elegido?.guardada ? '••••••••' : ''} autoComplete="off" />
      </label>
      <p className="note">{ayuda} Se guarda cifrada en este equipo.</p>
      <div className="agente-ajustes-botones">
        {elegido?.guardada && (
          <button className="secondary" onClick={() => void guardarAjustes(proveedor, modelo, '').then((ok) => ok && onCerrar())}>
            Borrar clave
          </button>
        )}
        <button className="secondary" onClick={onCerrar}>
          Cancelar
        </button>
        <button className="primary" onClick={() => void guardar()} disabled={!modelo.trim()}>
          Guardar
        </button>
      </div>
    </div>
  )
}

function Escribir() {
  const { trabajando, ocupado, turnos, modo } = useVista()
  const referencia = useAgente((s) => s.referencia)
  const archivos = useAgente((s) => s.archivos)
  const ajustes = useAgente((s) => s.ajustes)
  const [texto, setTexto] = useState('')
  const [menu, setMenu] = useState(false)
  const [ajustando, setAjustando] = useState(false)
  const campo = useRef<HTMLTextAreaElement>(null)
  const otra = ocupado && !trabajando
  const mandar = async () => {
    if (await enviar(texto)) setTexto('')
  }
  const tecla = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      void mandar()
    }
  }
  const hueco = otra
    ? 'Otra conversación está trabajando…'
    : trabajando
      ? 'Corrígelo mientras trabaja…'
      : turnos.length
        ? 'Pide un cambio…'
        : modo === 'proyecto'
          ? 'Qué cambio en este proyecto…'
          : 'Describe el video…'
  const adjuntos = [...(referencia ? [referencia] : []), ...archivos]
  useEffect(() => campo.current?.focus(), [trabajando])
  return (
    <div className="agente-abajo">
      {ajustando && <Ajustes onCerrar={() => setAjustando(false)} />}
      {adjuntos.length > 0 && (
        <ul className="agente-adjuntos">
          {adjuntos.map((a) => (
            <li key={a}>
              {a === referencia ? 'Referencia: ' : ''}
              {nombreDeArchivo(a)}
              <button className="icon" onClick={() => quitarAdjunto(a)} aria-label={`Quitar ${nombreDeArchivo(a)}`}>
                <X size={12} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="agente-entrada">
        <textarea ref={campo} rows={2} value={texto} onChange={(e) => setTexto(e.target.value)} onKeyDown={tecla} placeholder={hueco} aria-label="Mensaje para el agente" disabled={otra} />
        <div className="agente-barra">
          <div className="agente-mas">
            <button className="icon" onClick={() => setMenu((m) => !m)} disabled={ocupado} aria-label="Añadir material" aria-expanded={menu} title="Añadir material">
              <Plus size={16} />
            </button>
            {menu && (
              <div className="agente-menu" role="menu">
                <button role="menuitem" onClick={() => void elegirMaterial('referencia').then(() => setMenu(false))}>
                  Video de referencia
                </button>
                <button role="menuitem" onClick={() => void elegirMaterial('material').then(() => setMenu(false))}>
                  Logo, fotos o música
                </button>
              </div>
            )}
          </div>
          <button className="agente-modelo" onClick={() => setAjustando((a) => !a)} disabled={!ajustes} aria-expanded={ajustando} title="Modelo y clave">
            {ajustes ? ajustes.modelo : hosted ? '…' : 'Solo en la aplicación'} ▾
          </button>
          {trabajando ? (
            <div className="agente-fin">
              {texto.trim() && (
                <button className="secondary" onClick={() => void mandar()}>
                  Decírselo
                </button>
              )}
              <button className="agente-redondo" onClick={() => void parar()} aria-label="Parar" title="Parar (entrega lo hecho)">
                <span className="agente-parar" aria-hidden />
              </button>
            </div>
          ) : (
            <button className="agente-redondo agente-fin" onClick={() => void mandar()} disabled={!texto.trim() || otra} aria-label="Enviar">
              <ArrowUp size={16} />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

/** Una conversación nueva: sobre qué proyecto y qué se puede añadir. */
function Empezar() {
  const destino = useAgente((s) => s.destino)
  const proyectos = useStore((s) => s.projects)
  const nombre = proyectos.find((p) => p.id === destino)?.name
  const opciones = [{ id: '', label: 'Proyecto nuevo', hint: 'Un video desde cero' }, ...[...proyectos].sort((a, b) => b.modified - a.modified).map((p) => ({ id: p.id, label: p.name, section: 'Tus proyectos' }))]
  return (
    <div className="agente-vacio">
      <h3>{destino ? '¿Qué cambiamos?' : '¿Qué video hacemos?'}</h3>
      <p>
        {destino
          ? `Trabaja sobre una copia de «${nombre ?? 'tu proyecto'}» y lo suyo entra al terminar: se deshace con Ctrl+Z. Si no está abierto, se abre.`
          : 'Se monta en un proyecto nuevo. El que tienes abierto no se toca.'}
      </p>
      <Dropdown label="Sobre" options={opciones} value={destino ?? ''} onPick={(id) => elegirDestino(id || null)} wide={260} />
      <div className="agente-ideas">
        <button className="secondary" onClick={() => void elegirMaterial('referencia')}>
          <Plus size={14} /> Video de referencia
        </button>
        <button className="secondary" onClick={() => void elegirMaterial('material')}>
          <Plus size={14} /> Logo, fotos o música
        </button>
      </div>
    </div>
  )
}

/** El proyecto que va montando, por filas; solo para mirar. */
function TimelinePequeno() {
  const { datos: suyos, proyectoId, conversacion } = useVista()
  const abierto = useStore((s) => s.projectId)
  const items = useStore((s) => s.items)
  // Antes de que entregue nada, el proyecto sobre el que va a trabajar, si es el abierto.
  const datos = useMemo(() => {
    void items // se vuelve a leer cuando cambia el proyecto abierto
    return suyos ?? (proyectoId && proyectoId === abierto && !conversacion?.turnos.length ? projectData() : null)
  }, [suyos, proyectoId, abierto, conversacion, items])
  const hecho = useMemo(() => (datos ? filas(datos) : null), [datos])
  const total = hecho?.total ?? 10
  const marcas = Array.from({ length: 6 }, (_, i) => (total * i) / 5)
  return (
    <section className="agente-tarjeta agente-tl" aria-label="El proyecto del agente">
      <div className="agente-regla">
        {marcas.map((s) => (
          <span key={s} style={{ left: `${(s / total) * 100}%` }}>
            {reloj(s * 1000)}
          </span>
        ))}
      </div>
      {(hecho?.filas ?? (['Textos', 'Elementos', 'Video', 'Sonido'] as const).map((nombre) => ({ nombre, cajas: [] }))).map((f) => {
        // Lo que se pisa en la misma fila se reparte en dos o tres alturas.
        const alturas: number[] = []
        const puestas = f.cajas.map((c) => {
          let h = alturas.findIndex((fin) => fin <= c.de + 0.01)
          if (h < 0) h = alturas.length < 3 ? alturas.length : alturas.indexOf(Math.min(...alturas))
          alturas[h] = c.a
          return { ...c, h }
        })
        const n = Math.max(1, alturas.length)
        return (
          <div className="agente-fila" key={f.nombre}>
            <b>{f.nombre}</b>
            <div className="agente-carril">
              {puestas.map((c, i) => (
                <span
                  key={i}
                  title={c.nombre}
                  style={{ left: `${(c.de / total) * 100}%`, width: `${((c.a - c.de) / total) * 100}%`, top: `${(c.h / n) * 100}%`, height: `${100 / n}%`, background: COLORES[f.nombre] }}
                >
                  {n === 1 ? c.nombre : ''}
                </span>
              ))}
            </div>
          </div>
        )
      })}
    </section>
  )
}

export function AgentScreen({ onOtros }: { onOtros: () => void }) {
  const abierta = useAgente((s) => s.abierta)
  const { conversacion, trabajando, turnos, modo, resultado, proyectoId } = useVista()
  const proyectos = useStore((s) => s.projects)
  const [grande, setGrande] = useState<string | null>(null)
  const ahora = useAhora(abierta && trabajando)
  const ultimo = turnos.at(-1)
  const imagenes = useMemo(() => ultimasImagenes(turnos.flatMap((t) => t.registros)), [turnos])
  const visto = grande && imagenes.includes(grande) ? grande : (imagenes[0] ?? null)
  const lista = useRef<HTMLDivElement>(null)

  // La bitácora baja sola mientras llegan cosas.
  useEffect(() => {
    const el = lista.current
    if (el) el.scrollTop = el.scrollHeight
  }, [turnos])

  useEffect(() => {
    if (!abierta) return
    const tecla = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented && !document.querySelector('dialog[open]')) cerrarAgente()
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [abierta])

  if (!abierta) return null
  const proyecto = proyectos.find((p) => p.id === proyectoId)?.name
  const estado = trabajando
    ? `trabajando · ${reloj(ahora - (ultimo?.inicio ?? ahora))}`
    : ultimo?.resumen
      ? `${ultimo.resumen.estado === 'terminado' ? 'terminado' : 'parado'} · ${reloj(ultimo.resumen.segundos * 1000)}`
      : ''
  const etiqueta = trabajando ? 'Lo último que miró' : resultado ? 'Resultado' : modo === 'proyecto' ? 'Tu proyecto' : 'Vista previa'

  return (
    <div className="agente" role="dialog" aria-label="Agente" data-sin-ia>
      <AgentSidebar onOtros={onOtros} onVolver={cerrarAgente} />
      <section className="agente-tarjeta agente-izq" aria-label="Conversación">
        <header className="agente-titulo">
          <strong>{conversacion ? frase(conversacion.titulo, 70) : 'Conversación nueva'}</strong>
          <span className="agente-chip">{modo === 'proyecto' ? (proyecto ?? 'Proyecto') : 'Proyecto nuevo'}</span>
          {estado && <small>{estado}</small>}
        </header>
        <div className="agente-lista" ref={lista}>
          {turnos.length === 0 ? <Empezar /> : turnos.map((t, i) => <Encargo key={t.inicio} turno={t} ultimo={i === turnos.length - 1} trabajando={trabajando} onVer={setGrande} />)}
          <Decision />
        </div>
        {!hosted && <p className="note agente-nota">El agente solo trabaja en la aplicación de escritorio.</p>}
        <Escribir />
      </section>
      <div className="agente-der">
        <section className="agente-tarjeta agente-visor" aria-label={etiqueta}>
          <span className="agente-etiqueta">{etiqueta}</span>
          {visto ? <img src={visto} alt={etiqueta} /> : <div className="agente-hoja">{trabajando ? 'En cuanto mire cómo queda, lo verás aquí' : 'Aquí verás el video mientras se monta'}</div>}
        </section>
        <TimelinePequeno />
      </div>
    </div>
  )
}

/** El botón de arriba: abre la pantalla; el punto dice si está trabajando o tiene algo que enseñar. */
export function AgentButton({ onOpen }: { onOpen: () => void }) {
  const trabajando = useAgente((s) => s.enMarcha !== null)
  const pendiente = useAgente((s) => s.conversaciones.some((c) => estadoDe(c, s.enMarcha) === 'decidir'))
  return (
    <button className="agente-boton" data-sin-ia onClick={onOpen} title="Pide un video o un cambio al agente">
      <Agent size={15} aria-hidden /> Agente {(trabajando || pendiente) && <span className="agente-punto" data-estado={trabajando ? 'trabajando' : 'listo'} aria-hidden />}
    </button>
  )
}
