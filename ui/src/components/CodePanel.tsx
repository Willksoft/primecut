/**
 * Módulo «Código»: el editor de un video escrito en código (.mjs), con su vista previa en el visor. «Ver» lo monta con la
 * consola para agentes (la misma orden que `cli codigo`, ver agent/codigo.ts) y pone el proyecto que sale en la ventana.
 * La primera vez crea un proyecto nuevo para el código; después rehace ese mismo (se deshace con Ctrl+Z). Nunca toca otro
 * proyecto que esté abierto.
 */
import { useEffect, useState, type KeyboardEvent } from 'react'
import { FileDown, FolderOpen, Play } from '../icons'
import { EJEMPLO_CODIGO, nombreDeArchivo } from '../model/codigo'
import { platform } from '../platform'
import { createProject, notify, player, replaceProject, useStore } from '../store'
import { ModuleHeader } from './ModuleHeader'
import { locale } from '../i18n/lang'

const TEXTO = 'codigo-texto'
const RUTA = 'codigo-ruta'
const PROYECTO = 'codigo-proyecto'

function leer(clave: string): string | null {
  try {
    return localStorage.getItem(clave)
  } catch {
    return null // Sin almacén (modo privado): se empieza de cero.
  }
}

function apuntar(clave: string, valor: string | null): void {
  try {
    if (valor === null) localStorage.removeItem(clave)
    else localStorage.setItem(clave, valor)
  } catch {
    // Sin sitio en el almacén: vale hasta cerrar.
  }
}

/** El nombre del archivo, sin la carpeta. */
const soloNombre = (ruta: string) => ruta.split(/[\\/]/).pop() ?? ruta

interface Estado {
  ok: boolean
  /** Cada frase por separado: así se traduce cada una. */
  partes: string[]
}

export function CodePanel() {
  const [codigo, setCodigo] = useState(() => leer(TEXTO) ?? EJEMPLO_CODIGO)
  const [ruta, setRuta] = useState(() => leer(RUTA))
  const [ocupado, setOcupado] = useState(false)
  const [estado, setEstado] = useState<Estado | null>(null)

  // Lo escrito se queda aunque se cambie de módulo o se cierre la aplicación.
  useEffect(() => apuntar(TEXTO, codigo), [codigo])
  useEffect(() => apuntar(RUTA, ruta), [ruta])

  const abrir = async () => {
    try {
      const abierto = await platform.codigoAbrir()
      if (!abierto) return
      setCodigo(abierto.codigo)
      setRuta(abierto.ruta)
      setEstado(null)
    } catch (e) {
      setEstado({ ok: false, partes: [(e as Error).message] })
    }
  }

  const guardar = async () => {
    try {
      const guardado = await platform.codigoGuardar(codigo, ruta, ruta ? soloNombre(ruta) : nombreDeArchivo(codigo))
      if (!guardado) return
      setRuta(guardado)
      notify(`Guardado en ${soloNombre(guardado)}.`, { kind: 'success' })
    } catch (e) {
      setEstado({ ok: false, partes: [(e as Error).message] })
    }
  }

  const ver = async () => {
    if (ocupado) return
    setOcupado(true)
    setEstado(null)
    try {
      const hecho = await platform.codigoMontar(codigo, ruta)
      const ahora = useStore.getState()
      // Solo se rehace el proyecto que salió de aquí; si hay otro abierto, el código va a uno nuevo.
      const suyo = ahora.screen === 'editor' && ahora.projectId !== null && ahora.projectId === leer(PROYECTO)
      if (!suyo) {
        if (!(await createProject(hecho.nombre || 'Video en código'))) return
        apuntar(PROYECTO, useStore.getState().projectId)
      }
      await replaceProject(hecho.proyecto)
      if (!suyo) player.seek(0)
      const segundos = (Math.round(hecho.segundos * 10) / 10).toLocaleString(locale)
      const partes = [hecho.capas === 1 ? `1 capa · ${segundos} s.` : `${hecho.capas} capas · ${segundos} s.`]
      if (hecho.aviso) partes.push(hecho.aviso)
      if (suyo) partes.push('Ctrl+Z vuelve a lo de antes.')
      setEstado({ ok: true, partes })
    } catch (e) {
      setEstado({ ok: false, partes: [(e as Error).message] })
    } finally {
      setOcupado(false)
    }
  }

  const teclas = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    const mando = e.ctrlKey || e.metaKey
    if (mando && e.key === 'Enter') void ver()
    else if (mando && e.key.toLowerCase() === 's') void guardar()
    else if (e.key === 'Tab' && !e.shiftKey && !mando && !e.altKey) {
      // Tab sangra (dos espacios) en vez de saltar al botón siguiente; Esc y luego Tab sigue saliendo.
      const caja = e.currentTarget
      const { selectionStart: desde, selectionEnd: hasta } = caja
      const nuevo = `${codigo.slice(0, desde)}  ${codigo.slice(hasta)}`
      setCodigo(nuevo)
      requestAnimationFrame(() => caja.setSelectionRange(desde + 2, desde + 2))
    } else if (e.key === 'Escape') {
      e.currentTarget.blur()
      return
    } else return
    // Que no lo atiendan también los atajos del editor (Ctrl+S guardaría el proyecto).
    e.preventDefault()
    e.stopPropagation()
  }

  return (
    <div className="code-panel">
      <ModuleHeader
        title="Código"
        hint="Escribe el video como un módulo JavaScript (.mjs) y pulsa «Ver»: se monta y se ve en el visor como un proyecto normal, que luego se retoca y se exporta. La primera vez crea un proyecto nuevo; después rehace ese. Hace falta Node (Configuración → Agentes)."
      />
      <div className="code-file">
        <span className="code-file-name" title={ruta ?? 'Aún no está guardado en un archivo'}>
          {ruta ? soloNombre(ruta) : 'Sin guardar'}
        </span>
        <button type="button" className="button" onClick={() => void abrir()} title="Abrir un .mjs">
          <FolderOpen size={14} aria-hidden />
          Abrir
        </button>
        <button type="button" className="button" onClick={() => void guardar()} title={ruta ? `Guardar en ${soloNombre(ruta)} (Ctrl+S)` : 'Guardar como .mjs (Ctrl+S)'}>
          <FileDown size={14} aria-hidden />
          Guardar
        </button>
      </div>
      {/* «Ver» y lo que dice van encima del editor: en una ventana baja siguen a la vista, y el editor se encoge. */}
      <div className="code-actions">
        <span className="hint">{ruta ? 'Al ver, se guarda en su archivo.' : 'Las fotos y videos se buscan junto al .mjs: guárdalo antes.'}</span>
        <button type="button" className="button primary" onClick={() => void ver()} disabled={ocupado} title="Montarlo y verlo en el visor (Ctrl+Intro)">
          <Play size={14} aria-hidden />
          {ocupado ? 'Montando…' : 'Ver'}
        </button>
      </div>
      {estado && (
        <p className={estado.ok ? 'hint code-status' : 'hint error code-status'} role={estado.ok ? 'status' : 'alert'}>
          {estado.partes.map((parte, i) => (
            <span key={i}>{i > 0 && ' '}{parte}</span>
          ))}
        </p>
      )}
      <textarea
        className="code-editor"
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        wrap="off"
        value={codigo}
        aria-label="Código del video (.mjs)"
        onChange={(e) => {
          setCodigo(e.target.value)
          setEstado(null)
        }}
        onKeyDown={teclas}
      />
    </div>
  )
}
