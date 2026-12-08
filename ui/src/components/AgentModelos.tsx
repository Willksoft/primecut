/**
 * El modelo del agente y su clave, en la pantalla «Agente». Arriba, en una sola fila, el proveedor y la clave; al
 * pegarla (o con la guardada) se le pregunta al proveedor qué modelos tiene esa clave y salen en una lista con su
 * logo y su nombre sin guiones. Por dentro el modelo se pide con su id de siempre. La clave no vuelve a verse.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { guardarAjustes, verAjustes } from '../agente'
import { Check, ChevronDown, Search } from '../icons'
import { casaDe, casaDelProveedor, leerListaModelos, nombreBonito, type ListaModelosIA, type ModeloIA } from '../model/modelosIA'
import { hosted, platform, type AgentSettings } from '../platform'
import { usePrefs } from '../preferences'
import { cambiarControlIA } from './AiSetup'
import { Dropdown } from './Dropdown'
import { LogoModelo } from './LogoModelo'

/** Lo que se sabe de los modelos de un proveedor: aún preguntando, la lista o por qué no la hay. */
type Estado = { cargando: true } | { cargando: false; lista: ListaModelosIA | null; error?: string }

/** Pide la lista al proveedor (con la clave pegada o la guardada); la última petición es la que manda. */
function useModelos(proveedor: string, clave: string): Estado {
  const [estado, setEstado] = useState<Estado>({ cargando: true })
  const turno = useRef(0)
  const pegada = clave.trim().length >= 12 ? clave.trim() : ''
  useEffect(() => {
    if (!hosted) {
      setEstado({ cargando: false, lista: null, error: 'La lista de modelos sale en la aplicación de escritorio.' })
      return
    }
    const este = ++turno.current
    setEstado({ cargando: true })
    // Mientras se pega o se escribe, se espera un poco a que acabe.
    const espera = setTimeout(
      () =>
        void platform
          .agentModels(proveedor, pegada || undefined)
          .then((datos) => este === turno.current && setEstado({ cargando: false, lista: leerListaModelos(datos) }))
          .catch((e: unknown) => este === turno.current && setEstado({ cargando: false, lista: null, error: (e as Error).message })),
      pegada ? 450 : 0,
    )
    return () => clearTimeout(espera)
  }, [proveedor, pegada])
  return estado
}

const cerrar = () => verAjustes(false)

/** El nombre que se enseña del modelo elegido: el guardado o, si no, sacado de su id. */
export const nombreDelModelo = (ajustes: AgentSettings) => nombreBonito(ajustes.modelo, ajustes.nombreModelo)

/** El botón de abajo, en la caja de escribir: el logo y el nombre del modelo, sin guiones. */
export function ModeloEnLaCaja({ ajustes }: { ajustes: AgentSettings }) {
  const casa = casaDe(ajustes.modelo, ajustes.proveedor)
  return (
    <>
      {casa && <LogoModelo casa={casa} size={14} />}
      <span>{nombreDelModelo(ajustes)}</span>
    </>
  )
}

/**
 * El permiso para las IA de fuera (antes, el punto verde junto a «Agente» en el editor), explicado: qué son, qué pueden
 * hacer y qué quiere decir el punto. Se enciende aquí mismo; «Conectar» abre la ventana con cada programa.
 */
export function OtrasIA({ onOtros }: { onOtros: () => void }) {
  const on = usePrefs((s) => s.aiControl)
  return (
    <div className="agente-otras" data-sin-ia>
      <span className="ai-dot" data-on={on || undefined} aria-hidden />
      <div className="agente-otras-texto">
        <strong>Otras IA de tu equipo · {on ? 'con permiso' : 'sin permiso'}</strong>
        <p>
          Además de este agente, Claude Code, Codex, Cursor u otra IA que tengas instalada pueden manejar Prime Cut por MCP: abrir proyectos, montar capas y mirar
          cómo queda. Con el punto verde tienen permiso para usar esta ventana; apagado, solo trabajan en archivos. Lo que hagan se deshace con Ctrl+Z.
        </p>
      </div>
      <input type="checkbox" role="switch" aria-label="Permitir que otras IA usen esta ventana" checked={on} onChange={(e) => void cambiarControlIA(e.target.checked)} />
      <button className="secondary" onClick={onOtros} title="Conectar Claude Code, Codex, Cursor y otros programas">
        Conectar
      </button>
    </div>
  )
}

export function AjustesDelModelo({ ajustes, onOtros }: { ajustes: AgentSettings; onOtros: () => void }) {
  const [proveedor, setProveedor] = useState(ajustes.proveedor)
  const [modelo, setModelo] = useState(ajustes.modelo)
  const [clave, setClave] = useState('')
  const [busca, setBusca] = useState('')
  const estado = useModelos(proveedor, clave)
  const elegido = ajustes.proveedores.find((p) => p.id === proveedor)
  const lista = !estado.cargando ? estado.lista : null
  const modelos: ModeloIA[] = useMemo(() => lista?.modelos ?? [], [lista])
  const filtro = busca.trim().toLowerCase()
  const vistos = useMemo(
    () => (filtro ? modelos.filter((m) => m.id.toLowerCase().includes(filtro) || nombreBonito(m.id, m.nombre).toLowerCase().includes(filtro)) : modelos),
    [modelos, filtro],
  )
  // El elegido, aunque el proveedor no lo liste (escrito a mano o de antes), sale el primero.
  const fuera = modelo && !modelos.some((m) => m.id === modelo) && (!filtro || modelo.toLowerCase().includes(filtro))
  const aMano = filtro && !modelos.some((m) => m.id.toLowerCase() === filtro) && busca.trim() !== modelo
  const nombreDe = (id: string) => nombreBonito(id, modelos.find((m) => m.id === id)?.nombre ?? (id === ajustes.modelo ? ajustes.nombreModelo : undefined))

  const cambiarProveedor = (id: string) => {
    setProveedor(id)
    setClave('')
    setBusca('')
    if (id !== ajustes.proveedor) setModelo('')
    else setModelo(ajustes.modelo)
  }
  const guardar = async () => {
    if (await guardarAjustes(proveedor, modelo, clave.trim() ? clave : undefined, nombreDe(modelo))) cerrar()
  }

  const conClave = clave.trim().length > 0 || elegido?.guardada || elegido?.entorno
  const nota = estado.cargando
    ? clave.trim()
      ? 'Comprobando la clave y buscando sus modelos…'
      : 'Buscando los modelos…'
    : estado.error
      ? estado.error
      : (lista?.aviso ??
        (lista?.enVivo
          ? `${modelos.length} modelos de tu clave.`
          : `${modelos.length} modelos que conoce Prime Cut${conClave ? '' : ': pega la clave para ver los tuyos'}.`))

  return (
    <div className="agente-ajustes" role="group" aria-label="Modelo del agente">
      <div className="agente-ajustes-fila">
        <Dropdown
          label="Proveedor"
          className="agente-selector agente-proveedor"
          options={ajustes.proveedores.map((p) => ({ id: p.id, label: p.nombre, art: <LogoModelo casa={casaDelProveedor(p.id)} size={14} /> }))}
          value={proveedor}
          onPick={cambiarProveedor}
          wide={220}
          title="Proveedor del modelo"
          icon={
            <>
              <LogoModelo casa={casaDelProveedor(proveedor)} size={14} />
              <span>{elegido?.nombre ?? proveedor}</span>
              <ChevronDown size={12} aria-hidden />
            </>
          }
        />
        {elegido?.variable ? (
          <input
            className="agente-clave"
            type="password"
            value={clave}
            onChange={(e) => setClave(e.target.value)}
            placeholder={elegido.guardada ? 'Clave guardada · pega otra para cambiarla' : elegido.entorno ? `Se usa la de Windows (${elegido.variable})` : 'Pega aquí la clave'}
            aria-label={`Clave de ${elegido.nombre}`}
            autoComplete="off"
            spellCheck={false}
          />
        ) : (
          <span className="agente-clave agente-clave-sin">Sin clave</span>
        )}
      </div>

      <label className="agente-busca-modelo">
        <Search size={13} aria-hidden />
        <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar un modelo o escribir su id" aria-label="Buscar un modelo" spellCheck={false} />
      </label>

      <div className="agente-modelos" role="listbox" aria-label="Modelos" aria-busy={estado.cargando}>
        {estado.cargando && !modelos.length
          ? [0, 1, 2, 3].map((i) => <div key={i} className="agente-modelo-fila agente-modelo-cargando" aria-hidden />)
          : null}
        {fuera && <Fila m={{ id: modelo }} nombre={nombreDe(modelo)} proveedor={proveedor} elegido onPick={setModelo} />}
        {vistos.map((m) => (
          <Fila key={m.id} m={m} nombre={nombreBonito(m.id, m.nombre)} proveedor={proveedor} elegido={m.id === modelo} onPick={setModelo} />
        ))}
        {aMano && <Fila m={{ id: busca.trim() }} nombre={`Usar «${busca.trim()}»`} proveedor={proveedor} elegido={false} onPick={setModelo} />}
        {!estado.cargando && !vistos.length && !fuera && !aMano && <p className="agente-modelos-vacio">Ningún modelo se llama así.</p>}
      </div>

      <p className="note agente-ajustes-nota" data-aviso={(!estado.cargando && (estado.error || lista?.aviso)) || undefined}>
        {nota} La clave se guarda cifrada en este equipo.
      </p>
      <OtrasIA onOtros={onOtros} />
      <div className="agente-ajustes-botones">
        {elegido?.guardada && (
          <button className="secondary agente-borrar-clave" onClick={() => void guardarAjustes(proveedor, modelo || ajustes.modelo, '', nombreDe(modelo || ajustes.modelo)).then((ok) => ok && cerrar())}>
            Borrar clave
          </button>
        )}
        <button className="secondary" onClick={cerrar}>
          Cancelar
        </button>
        <button className="primary" onClick={() => void guardar()} disabled={!modelo.trim()}>
          Guardar
        </button>
      </div>
    </div>
  )
}

function Fila({ m, nombre, proveedor, elegido, onPick }: { m: ModeloIA; nombre: string; proveedor: string; elegido: boolean; onPick: (id: string) => void }) {
  return (
    <button className="agente-modelo-fila" role="option" aria-selected={elegido} onClick={() => onPick(m.id)} title={m.id}>
      <LogoModelo casa={casaDe(m.id, proveedor)} size={16} />
      <span className="agente-modelo-nombre">{nombre}</span>
      {m.imagenes && <small>ve imágenes</small>}
      {elegido && <Check size={13} aria-hidden />}
    </button>
  )
}
