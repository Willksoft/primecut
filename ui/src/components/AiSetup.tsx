/**
 * Conectar una IA con la aplicación: el interruptor de permiso, Node/FFmpeg y los programas
 * que hay en el equipo. Lo usan la ventana «Agentes» y Configuración → Agentes.
 */
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { hosted, platform, type AiStatus, type ServedApp } from '../platform'
import { setPref, usePrefs } from '../preferences'
import { ask, notify } from '../store'

function Row({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <div className="setting">
      <div>
        <strong>{title}</strong>
        {hint && <span>{hint}</span>}
      </div>
      <div className="setting-control">{children}</div>
    </div>
  )
}

/**
 * Enciende o apaga el permiso para que una IA de fuera maneje la ventana. Al encender, se ofrece conectar de una vez
 * las que se ven en el equipo y aún no lo están.
 */
export async function cambiarControlIA(value: boolean, onConnected?: () => void): Promise<void> {
  setPref('aiControl', value)
  if (!value) return
  const found = await platform.aiStatus().catch(() => null)
  const todo = found?.node ? (found.editors ?? []).filter((e) => e.instalado && !e.conectado) : []
  if (!todo.length) return
  const names = todo.map((e) => e.nombre).join(', ')
  if (!(await ask({ title: '¿Conectar tus programas de IA?', text: `He encontrado ${names}. Escribo su configuración para que vean Prime Cut Pro; dejo una copia de la anterior y tendrás que cerrarlos y abrirlos de nuevo.`, action: 'Conectar' }))) return
  for (const editor of todo) await platform.aiConnect(editor.id).catch((e) => notify(`${editor.nombre}: ${(e as Error).message}`, { kind: 'error' }))
  notify('Listo: tus programas de IA ya conocen Prime Cut Pro. Ciérralos y ábrelos de nuevo.', { kind: 'success' })
  onConnected?.()
}

/** El permiso para que una IA maneje la ventana, con el ofrecimiento de conectar lo que se vea. */
export function AiControl({ onConnected }: { onConnected?: () => void }) {
  const on = usePrefs((s) => s.aiControl)
  const turn = (value: boolean) => cambiarControlIA(value, onConnected)
  return (
    <>
      <Row title="Permitir que una IA use esta aplicación" hint="Claude Code, Codex, Gemini u otra de tu equipo podrá ver la ventana, hacer clic, arrastrar y cambiar el proyecto abierto.">
        <input type="checkbox" role="switch" aria-label="Permitir que una IA use esta aplicación" checked={on} onChange={(e) => void turn(e.target.checked)} />
      </Row>
      <p className="note">
        {on
          ? 'Encendido: en la pantalla «Agente» → Ajustes, el punto de «Otras IA» está verde; desde ahí se conectan o se apaga cuando quieras. Lo que cambie se deshace con Ctrl+Z.'
          : 'Apagado: la IA solo puede trabajar en archivos, no en tu ventana. Funciona dentro de tu usuario de Windows y no abre nada a la red.'}
      </p>
    </>
  )
}

/**
 * Node, FFmpeg y cada programa con su estado. `onConfigure` lleva a «MCP (copiar y pegar)»
 * con ese programa elegido; sin él, solo se conectan.
 */
export function AiPrograms({ onConfigure }: { onConfigure?: (id: string) => void }) {
  const [status, setStatus] = useState<AiStatus | null>(null)
  const [busy, setBusy] = useState('')
  const failed = useCallback((e: unknown) => notify((e as Error).message, { kind: 'error' }), [])
  const read = useCallback(() => platform.aiStatus().then(setStatus, failed), [failed])
  useEffect(() => void read(), [read])

  if (!status) return <p className="note">{hosted ? 'Mirando qué hay en tu equipo…' : 'Esto solo funciona en la aplicación.'}</p>
  if (!status.available) return <p className="note">Esta instalación no trae la parte para IA.</p>
  if (!hosted && !status.node) return <p className="note">Esto solo funciona en la aplicación. En el navegador de vista previa no hay programas que conectar.</p>

  const download = () => {
    setBusy('node')
    platform
      .aiNodeDownload()
      .then(setStatus, failed)
      .finally(() => setBusy(''))
  }
  const connect = (id: string) => {
    setBusy(id)
    platform
      .aiConnect(id)
      .then(() => notify('Conectada. Cierra y vuelve a abrir tu IA para que vea Prime Cut Pro.', { kind: 'success' }), failed)
      .then(read)
      .finally(() => setBusy(''))
  }
  const editors = status.editors ?? []

  return (
    <>
      <h3 className="ai-step">1. Lo que hace falta</h3>
      <Row
        title="Node"
        hint={
          status.node
            ? `Listo (${status.node.version})${status.node.included ? ': viene incluido con Prime Cut Pro y se actualiza con él.' : '.'}`
            : `Falta. Se descarga de nodejs.org la versión oficial ${status.nodeVersion}, se comprueba y queda dentro de Prime Cut Pro: no instala nada más en el equipo.`
        }
      >
        {status.node ? (
          <span className="ai-ok">Listo</span>
        ) : (
          <button className="primary" disabled={busy !== ''} onClick={download}>
            {busy === 'node' ? 'Descargando…' : `Descargar (${status.nodeMegabytes} MB)`}
          </button>
        )}
      </Row>
      <Row title="FFmpeg" hint={status.ffmpeg ? 'Listo.' : 'No lo encuentro. Solo hace falta para que la IA analice videos de ejemplo.'}>
        <span className={status.ffmpeg ? 'ai-ok' : 'ai-missing'}>{status.ffmpeg ? 'Listo' : 'Falta'}</span>
      </Row>

      <h3 className="ai-step">2. Conecta tu IA</h3>
      {!status.node && <p className="note">Cuando Node esté listo, aquí aparecen tus programas.</p>}
      {editors.length > 0 && (
        <div className="agent-cards">
          {editors.map((editor) => (
            <div className="agent-card" key={editor.id}>
              <div className="agent-card-title">
                <strong>{editor.nombre}</strong>
                <span className={editor.conectado ? 'agent-state connected' : editor.instalado ? 'agent-state found' : 'agent-state missing'}>
                  {editor.conectado ? 'Conectada' : editor.instalado ? 'Detectada' : 'No instalada'}
                </span>
              </div>
              <p className="note">
                {editor.conectado ? 'Conectada: ya puede montar videos en Prime Cut Pro.' : editor.instalado ? 'La veo en tu equipo.' : 'No la veo instalada, pero puedes dejarla conectada.'}
              </p>
              <div className="agent-card-actions">
                <button className={editor.conectado ? 'secondary' : 'primary'} disabled={busy !== ''} aria-label={`Conectar ${editor.nombre}`} onClick={() => connect(editor.id)}>
                  {busy === editor.id ? 'Conectando…' : editor.conectado ? 'Volver a conectar' : 'Conectar'}
                </button>
                {onConfigure && (
                  <button className="secondary" onClick={() => onConfigure(editor.id)}>
                    Ver configuración
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
      {status.node && <p className="note">Conectar escribe en la configuración de ese programa y deja una copia de como estaba.</p>}
    </>
  )
}

/**
 * Para una IA que maneja un navegador (Claude en Chrome, Playwright…): otra copia de la aplicación servida en
 * 127.0.0.1 con una clave. La IA abre la dirección y usa `window.primecut`; su guía está en `/agentes.md`.
 */
export function AiBrowser() {
  const [served, setServed] = useState<ServedApp | null>(null)
  const [busy, setBusy] = useState(false)
  const failed = useCallback((e: unknown) => notify((e as Error).message, { kind: 'error' }), [])
  useEffect(() => {
    if (hosted) platform.serverStatus().then(setServed, failed)
  }, [failed])
  if (!hosted) return null
  const start = () => {
    setBusy(true)
    platform
      .serverStart()
      .then(setServed, failed)
      .finally(() => setBusy(false))
  }
  const stop = () => {
    setBusy(true)
    platform
      .serverStop()
      .then(() => setServed(null), failed)
      .finally(() => setBusy(false))
  }
  const copy = (text: string) =>
    navigator.clipboard.writeText(text).then(() => notify('Dirección copiada: pégasela a tu IA.', { kind: 'success' }), failed)
  return (
    <>
      <h3 className="ai-step">3. Para una IA que usa un navegador</h3>
      <Row
        title="Servir al navegador"
        hint={
          served
            ? `En marcha en ${served.direccion.replace(/\?.*$/, '')}: la dirección lleva una clave; solo se abre en este equipo.`
            : 'Abre otra copia de Prime Cut Pro en una pestaña del navegador (solo en este equipo, con clave). La IA la maneja con window.primecut; su guía, en /agentes.md.'
        }
      >
        {served ? (
          <div className="agent-card-actions">
            <button className="primary" disabled={busy} onClick={() => void copy(served.direccion)}>
              Copiar
            </button>
            <button className="secondary" disabled={busy} onClick={() => platform.serverOpen().catch(failed)}>
              Abrir
            </button>
            <button className="secondary" disabled={busy} onClick={stop}>
              Parar
            </button>
          </div>
        ) : (
          <button className="primary" disabled={busy} onClick={start}>
            {busy ? 'Arrancando…' : 'Servir'}
          </button>
        )}
      </Row>
    </>
  )
}

/** Los dos apartados juntos: el permiso y los programas. `data-sin-ia` los deja solo en manos de la persona. */
export function AiSetup({ onConfigure }: { onConfigure?: (id: string) => void }) {
  const [again, setAgain] = useState(0)
  return (
    <div data-sin-ia>
      <AiControl onConnected={() => setAgain((n) => n + 1)} />
      <AiPrograms key={again} onConfigure={onConfigure} />
      <AiBrowser />
    </div>
  )
}
