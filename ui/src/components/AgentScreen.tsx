/**
 * La pantalla «Agente»: se abre encima del editor y se le pide un video en palabras. Como un gestor
 * de agentes: arriba la barra con atrás, adelante y buscar (AgentTopBar); a la izquierda los
 * proyectos y sus conversaciones (AgentSidebar); en el centro, una conversación nueva da la
 * bienvenida con la caja de escribir abajo y, en cuanto hay encargos, la conversación (lo tuyo a la
 * derecha, lo del agente a la izquierda) a un lado y, al otro, el proyecto que va montando: se reproduce
 * (AgentVisor) y se ve en el timeline del editor (solo para mirar). Lo que hace entra en el editor de siempre: un video nuevo se abre como proyecto y los
 * cambios sobre un proyecto se deshacen con Ctrl+Z.
 * Todo es `data-sin-ia`: una IA que maneja la aplicación no puede lanzar al agente ni tocar su clave.
 */
import { useEffect, useMemo, useRef, useState, type DragEvent, type KeyboardEvent } from 'react'
import {
  abrirEnEditor,
  aplicar,
  cerrarAgente,
  descartar,
  deshacerAgente,
  elegirDestino,
  elegirMaterial,
  enviar,
  lineasDe,
  parar,
  quedarmeConLoMio,
  quitarAdjunto,
  soltarMaterial,
  useAgente,
  useVista,
  verAjustes,
  type Turno,
} from '../agente'
import { denunciarIA } from '../denunciar'
import { Agent, ArrowUp, ChevronDown, Film, Folder, ImagePlus, Music, Plus, X } from '../icons'
import { frase, reloj, ultimasImagenes, type Linea } from '../model/agente'
import { hosted, platform } from '../platform'
import { useStore } from '../store'
import { AjustesDelModelo, ModeloEnLaCaja } from './AgentModelos'
import { AgentSidebar, estadoDe } from './AgentSidebar'
import { AgentTimeline } from './AgentTimeline'
import { AgentTopBar, useAhora } from './AgentTopBar'
import { AgentVisor } from './AgentVisor'
import { useMontajeDelAgente } from './useMontajeDelAgente'
import { Dropdown } from './Dropdown'
import { Logo } from './Logo'
import { Rebote } from './Rebote'

const nombreDeArchivo = (ruta: string) => ruta.split(/[\\/]/).pop() ?? ruta

function Paso({ linea, onVer }: { linea: Linea; onVer: (url: string) => void }) {
  const vivo = linea.tipo === 'ahora'
  return (
    <li className="agente-paso" data-tipo={linea.tipo}>
      <time>{linea.tipo === 'tu' ? '—' : reloj(linea.en)}</time>
      <i aria-hidden />
      <div>
        {vivo ? (
          // Lo que hace ahora: la frase con el degradado que la recorre, sin el punto final, y los puntos que rebotan.
          <span className="agente-ahora" role="status">
            <span className="agente-vivo">{linea.texto.replace(/[.…]+$/, '')}</span>
            <Rebote />
          </span>
        ) : (
          <span>
            {linea.texto}
            {linea.veces && linea.veces > 1 ? <small> · {linea.veces} veces</small> : null}
          </span>
        )}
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

/** Lo que la persona mandó con un encargo, debajo de su burbuja: las imágenes con su miniatura; lo demás, con su nombre. */
function Adjuntos({ turno, onVer }: { turno: Turno; onVer: (url: string) => void }) {
  const rutas = useMemo(() => [...(turno.referencia ? [turno.referencia] : []), ...(turno.adjuntos ?? [])], [turno.referencia, turno.adjuntos])
  const [miniaturas, setMiniaturas] = useState<(string | null)[]>([])
  useEffect(() => {
    if (!rutas.length) return
    let vigente = true
    platform
      .agentThumbs(rutas)
      .then((urls) => vigente && setMiniaturas(urls))
      .catch((e: unknown) => console.warn('Sin miniaturas del material del agente', e))
    return () => {
      vigente = false
    }
  }, [rutas])
  if (!rutas.length) return null
  return (
    <div className="agente-adjuntos" aria-label="Lo que mandaste">
      {rutas.map((ruta, i) => {
        const url = miniaturas[i]
        const nombre = nombreDeArchivo(ruta)
        if (url)
          return (
            <button key={ruta} className="agente-adjunto-foto" onClick={() => onVer(url)} title={nombre} aria-label={`Ver ${nombre}`}>
              <img src={url} alt="" />
            </button>
          )
        const Dibujo = ruta === turno.referencia ? Film : /\.(mp3|wav|m4a|aac|flac|ogg)$/i.test(ruta) ? Music : ImagePlus
        return (
          <span key={ruta} className="agente-adjunto-ficha" title={ruta}>
            <Dibujo size={14} aria-hidden />
            <span>{ruta === turno.referencia ? `Referencia · ${nombre}` : nombre}</span>
          </span>
        )
      })}
    </div>
  )
}

/**
 * Lo que dice la persona va a la derecha y lo que hace el agente, a la izquierda: las correcciones que se
 * le mandan mientras trabaja parten su riel en dos, como en un chat.
 */
function enGrupos(lineas: Linea[]): { tuyo?: string; suyas?: { linea: Linea; n: number }[] }[] {
  const grupos: { tuyo?: string; suyas?: { linea: Linea; n: number }[] }[] = []
  lineas.forEach((linea, n) => {
    if (linea.tipo === 'tu') grupos.push({ tuyo: linea.texto.replace(/^Tú:\s*/, '') })
    else if (grupos.at(-1)?.suyas) grupos.at(-1)!.suyas!.push({ linea, n })
    else grupos.push({ suyas: [{ linea, n }] })
  })
  return grupos
}

function Encargo({ turno, ultimo, trabajando, onVer }: { turno: Turno; ultimo: boolean; trabajando: boolean; onVer: (url: string) => void }) {
  const lineas = lineasDe(turno, ultimo, trabajando)
  const r = turno.resumen
  // Lo que propone el agente cuando pregunta: un toque y se le contesta con eso.
  const sugerencias = ultimo && !trabajando ? (r?.sugerencias ?? []) : []
  return (
    <article className="agente-encargo" data-pregunta={r?.estado === 'pregunta' || undefined}>
      <p className="agente-dicho">{turno.encargo}</p>
      <Adjuntos turno={turno} onVer={onVer} />
      {enGrupos(lineas).map((g, i) =>
        g.tuyo !== undefined ? (
          <p key={`tu-${i}`} className="agente-dicho">
            {g.tuyo}
          </p>
        ) : (
          <ol key={`riel-${i}`} className="agente-riel">
            {g.suyas!.map(({ linea, n }) => (
              <Paso key={n} linea={linea} onVer={onVer} />
            ))}
          </ol>
        ),
      )}
      {r?.resumenDelModelo && <p className="agente-resumen">{r.resumenDelModelo}</p>}
      {sugerencias.length > 0 && (
        <div className="agente-sugerencias" role="group" aria-label="Respuestas que propone el agente">
          {sugerencias.map((s, i) => (
            <button key={s} style={{ animationDelay: `${120 + i * 70}ms` }} onClick={() => void enviar(s)}>
              {s}
            </button>
          ))}
        </div>
      )}
      {r && (
        <p className="agente-cuenta">
          {r.estado !== 'pregunta' && <span>{reloj(r.segundos * 1000)}</span>}
          <button onClick={denunciarIA} title="Avisar de contenido inapropiado creado por la IA">
            Denunciar contenido
          </button>
        </p>
      )}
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

const cerrarAjustes = () => verAjustes(false)

/** El modelo y su clave (aún sin leer, lo dice), y el permiso para otras IA del equipo. */
function Ajustes({ onOtros }: { onOtros: () => void }) {
  const ajustes = useAgente((s) => s.ajustes)
  if (ajustes) return <AjustesDelModelo ajustes={ajustes} onOtros={onOtros} />
  return (
    <div className="agente-ajustes" role="group" aria-label="Modelo del agente">
      <p className="note">{hosted ? 'Leyendo los ajustes del agente…' : 'El modelo y su clave se eligen en la aplicación de escritorio.'}</p>
      <div className="agente-ajustes-botones">
        <button className="secondary" onClick={cerrarAjustes}>
          Cerrar
        </button>
      </div>
    </div>
  )
}

/** Sobre qué trabaja: en una conversación nueva se elige; empezada, solo se enseña. */
function Destino() {
  const { conversacion, proyectoId } = useVista()
  const proyectos = useStore((s) => s.projects)
  const nombre = proyectos.find((p) => p.id === proyectoId)?.name
  const etiqueta = proyectoId ? (nombre ?? 'Tu proyecto') : 'Proyecto nuevo'
  if (conversacion)
    return (
      <span className="agente-selector agente-selector-fijo" title={proyectoId ? `Esta conversación trabaja sobre «${etiqueta}»` : 'Esta conversación monta un video nuevo'}>
        <Folder size={14} aria-hidden />
        <span>{etiqueta}</span>
      </span>
    )
  const opciones = [
    { id: '', label: 'Proyecto nuevo', hint: 'Un video desde cero' },
    ...[...proyectos].sort((a, b) => b.modified - a.modified).map((p) => ({ id: p.id, label: p.name, section: 'Tus proyectos' })),
  ]
  return (
    <Dropdown
      label="Sobre"
      className="agente-selector"
      options={opciones}
      value={proyectoId ?? ''}
      onPick={(id) => elegirDestino(id || null)}
      wide={280}
      title="Sobre qué trabaja el agente"
      icon={
        <>
          <Folder size={14} aria-hidden />
          <span>{etiqueta}</span>
          <ChevronDown size={12} aria-hidden />
        </>
      }
    />
  )
}

/** La caja de escribir: sobre qué y con qué material arriba, el encargo y, abajo, añadir, el modelo y enviar. */
function Escribir({ onOtros }: { onOtros: () => void }) {
  const { trabajando, ocupado, turnos, modo } = useVista()
  const referencia = useAgente((s) => s.referencia)
  const archivos = useAgente((s) => s.archivos)
  const ajustes = useAgente((s) => s.ajustes)
  const ajustando = useAgente((s) => s.ajustando)
  const [texto, setTexto] = useState('')
  const [menu, setMenu] = useState(false)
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
          ? 'Qué cambio en este proyecto, o + para añadir material'
          : 'Describe el video que quieres, o + para añadir material'
  const adjuntos = [...(referencia ? [referencia] : []), ...archivos]
  useEffect(() => campo.current?.focus(), [trabajando])
  return (
    <div className="agente-abajo">
      {ajustando && <Ajustes onOtros={onOtros} />}
      <div className="agente-entrada borde-holo">
        <div className="agente-selectores">
          <Destino />
          {adjuntos.map((a) => {
            const Dibujo = a === referencia ? Film : ImagePlus
            return (
              <span key={a} className="agente-selector agente-adjunto" title={a === referencia ? `Video de referencia: ${a}` : a}>
                <Dibujo size={14} aria-hidden />
                <span>{nombreDeArchivo(a)}</span>
                <button className="icon" onClick={() => quitarAdjunto(a)} aria-label={`Quitar ${nombreDeArchivo(a)}`}>
                  <X size={11} />
                </button>
              </span>
            )
          })}
        </div>
        <textarea ref={campo} rows={1} value={texto} onChange={(e) => setTexto(e.target.value)} onKeyDown={tecla} placeholder={hueco} aria-label="Mensaje para el agente" disabled={otra} />
        <div className="agente-barra">
          <div className="agente-mas">
            <button className="icon" onClick={() => setMenu((m) => !m)} disabled={ocupado} aria-label="Añadir material" aria-expanded={menu} aria-haspopup="menu" title="Añadir material">
              <Plus size={16} />
            </button>
            {menu && (
              <div className="agente-menu" role="menu">
                <button role="menuitem" onClick={() => void elegirMaterial('referencia').then(() => setMenu(false))}>
                  <Film size={14} aria-hidden /> Video de referencia
                </button>
                <button role="menuitem" onClick={() => void elegirMaterial('material').then(() => setMenu(false))}>
                  <ImagePlus size={14} aria-hidden /> Logo, fotos o música
                </button>
              </div>
            )}
          </div>
          <button className="agente-modelo" onClick={() => verAjustes()} aria-expanded={ajustando} title="Modelo y clave">
            {ajustes ? <ModeloEnLaCaja ajustes={ajustes} /> : <span>{hosted ? '…' : 'Solo en la aplicación'}</span>}
            <ChevronDown size={12} aria-hidden />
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

/** Una conversación nueva: el logo y el saludo en medio, y abajo la caja de escribir. */
function Bienvenida() {
  const { proyectoId } = useVista()
  const proyectos = useStore((s) => s.projects)
  const otraVez = useAgente((s) => s.conversaciones.length > 0)
  const nombre = proyectos.find((p) => p.id === proyectoId)?.name
  return (
    <div className="agente-bienvenida">
      <Logo size={168} className="agente-marca-fondo" />
      <h1>{otraVez ? 'Hola de nuevo. ¿Por dónde seguimos?' : 'Hola. ¿Qué video hacemos?'}</h1>
      <p>
        {proyectoId
          ? `Trabaja sobre una copia de «${nombre ?? 'tu proyecto'}» y lo suyo entra al terminar: se deshace con Ctrl+Z.`
          : 'Se monta en un proyecto nuevo: el que tienes abierto no se toca.'}
      </p>
    </div>
  )
}

export function AgentScreen({ onOtros }: { onOtros: () => void }) {
  const abierta = useAgente((s) => s.abierta)
  const { conversacion, trabajando, turnos, modo, resultado, proyectoId } = useVista()
  const proyectos = useStore((s) => s.projects)
  const [grande, setGrande] = useState<string | null>(null)
  const [lado, setLado] = useState(true)
  const [arrastre, setArrastre] = useState<{ video: boolean } | null>(null)
  const ahora = useAhora(abierta && trabajando)
  const ultimo = turnos.at(-1)
  const imagenes = useMemo(() => ultimasImagenes(turnos.flatMap((t) => t.registros)), [turnos])
  const hecho = useMontajeDelAgente()
  // Se reproduce el proyecto; una imagen de las que miró solo si se elige en la bitácora o si aún no hay proyecto.
  const visto = grande ?? (hecho ? null : (imagenes[0] ?? null))
  // Al cambiar de conversación, lo elegido de la otra se suelta.
  useEffect(() => setGrande(null), [conversacion?.id])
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
  const vacia = turnos.length === 0
  // Arrastrar archivos encima: se quedan en el agente (no se importan al editor de detrás).
  const conArchivos = (e: DragEvent) => [...e.dataTransfer.types].includes('Files')
  const encima = (e: DragEvent) => {
    if (!conArchivos(e)) return
    e.preventDefault()
    e.stopPropagation()
    e.dataTransfer.dropEffect = 'copy'
    const video = [...e.dataTransfer.items].some((i) => i.kind === 'file' && i.type.startsWith('video/'))
    if (!arrastre || arrastre.video !== video) setArrastre({ video })
  }
  const fuera = (e: DragEvent) => {
    // Solo al salir de la pantalla entera, no al pasar de un hijo a otro.
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setArrastre(null)
  }
  const soltar = (kind: 'referencia' | 'material') => (e: DragEvent) => {
    if (!conArchivos(e)) return
    e.preventDefault()
    e.stopPropagation()
    setArrastre(null)
    void soltarMaterial(e.dataTransfer.files, kind)
  }
  const nota = !hosted && <p className="note agente-nota">El agente solo trabaja en la aplicación de escritorio.</p>
  const proyecto = proyectos.find((p) => p.id === proyectoId)?.name
  const estado = trabajando
    ? `trabajando · ${reloj(ahora - (ultimo?.inicio ?? ahora))}`
    : ultimo?.resumen
      ? ultimo.resumen.estado === 'pregunta'
        ? 'te pregunta antes de montar'
        : `${ultimo.resumen.estado === 'terminado' ? 'terminado' : 'parado'} · ${reloj(ultimo.resumen.segundos * 1000)}`
      : ''
  const etiqueta = trabajando ? 'Lo que va montando' : resultado ? 'Resultado' : modo === 'proyecto' ? 'Tu proyecto' : 'Vista previa'

  return (
    <div
      className="agente"
      role="dialog"
      aria-label="Agente"
      data-sin-ia
      data-sin-lado={!lado || undefined}
      onDragEnter={encima}
      onDragOver={encima}
      onDragLeave={fuera}
      onDrop={soltar('material')}
    >
      {arrastre && (
        <div className="agente-soltar" aria-hidden>
          <div onDragOver={encima} onDrop={soltar('material')}>
            <ImagePlus size={26} />
            <strong>Suelta para añadirlo</strong>
            <span>Logo, fotos o música para el próximo encargo</span>
          </div>
          {arrastre.video && (
            <div onDragOver={encima} onDrop={soltar('referencia')}>
              <Film size={26} />
              <strong>Como video de referencia</strong>
              <span>Lo recrea con sus textos, letras y ritmo</span>
            </div>
          )}
        </div>
      )}
      <AgentTopBar lado={lado} onLado={() => setLado((l) => !l)} onOtros={onOtros} />
      {lado && <AgentSidebar onOtros={onOtros} />}
      <section className="agente-centro" data-vacia={vacia || undefined} aria-label="Conversación">
        {vacia ? (
          <>
            <Bienvenida />
            <div className="agente-pie-centro">
              {nota}
              <Escribir onOtros={onOtros} />
            </div>
          </>
        ) : (
          <>
            <div className="agente-conversacion">
              <header className="agente-titulo">
                <strong>{conversacion ? frase(conversacion.titulo, 70) : 'Conversación nueva'}</strong>
                <span className="agente-chip">{modo === 'proyecto' ? (proyecto ?? 'Proyecto') : 'Proyecto nuevo'}</span>
                {estado && <small>{estado}</small>}
              </header>
              <div className="agente-lista" ref={lista}>
                {turnos.map((t, i) => (
                  <Encargo key={t.inicio} turno={t} ultimo={i === turnos.length - 1} trabajando={trabajando} onVer={setGrande} />
                ))}
                <Decision />
              </div>
              {nota}
              <Escribir onOtros={onOtros} />
            </div>
            <div className="agente-der">
              <AgentVisor
                hecho={hecho}
                etiqueta={etiqueta}
                vacio={trabajando ? 'En cuanto monte algo, lo podrás reproducir aquí' : 'Aquí verás el video mientras se monta'}
                imagen={visto}
                onSoltarImagen={() => setGrande(null)}
              />
              <AgentTimeline />
            </div>
          </>
        )}
      </section>
    </div>
  )
}

/** El botón de arriba: abre la pantalla; el punto dice si está trabajando o tiene algo que enseñar. */
export function AgentButton({ onOpen }: { onOpen: () => void }) {
  const trabajando = useAgente((s) => s.enMarcha !== null)
  const pendiente = useAgente((s) =>
    s.conversaciones.some((c) => {
      const e = estadoDe(c, s.enMarcha)
      return e === 'decidir' || e === 'pregunta'
    }),
  )
  return (
    <button className="agente-boton borde-holo" data-sin-ia onClick={onOpen} title="Pide un video o un cambio al agente">
      <Agent size={15} aria-hidden /> Agente {trabajando ? <Rebote /> : pendiente && <span className="agente-punto" data-estado="listo" aria-hidden />}
    </button>
  )
}
