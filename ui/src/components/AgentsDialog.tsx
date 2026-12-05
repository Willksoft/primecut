/**
 * La ventana «Agentes»: conectar programas de IA, copiar la configuración MCP y pegarle las
 * guías y skills. Todo lo de aquí es `data-sin-ia`: lo toca la persona, no la IA.
 */
import { User, X } from '../icons'
import { useEffect, useRef, useState, type RefObject } from 'react'
import { hosted, platform, type AiEditorConfig } from '../platform'
import { usePrefs } from '../preferences'
import { notify } from '../store'
import { AiSetup } from './AiSetup'
import { Dropdown, type Choice } from './Dropdown'

const SECTIONS = [
  ['connect', 'Conectar'],
  ['mcp', 'MCP (copiar y pegar)'],
  ['skills', 'Skills e instrucciones'],
] as const

type AgentSection = (typeof SECTIONS)[number][0]

const EDITORS: Choice[] = [
  { id: 'claude-code', label: 'Claude Code' },
  { id: 'claude-desktop', label: 'Claude (escritorio)' },
  { id: 'codex', label: 'Codex' },
  { id: 'gemini', label: 'Gemini CLI' },
  { id: 'antigravity', label: 'Antigravity' },
  { id: 'cursor', label: 'Cursor' },
  { id: 'vscode', label: 'VS Code' },
  { id: 'windsurf', label: 'Windsurf' },
  { id: 'opencode', label: 'OpenCode' },
  { id: 'otro', label: 'Otro (cualquier cliente MCP)' },
]

const GUIDES = [
  ['instrucciones', 'Instrucciones de arranque'],
  ['primecut', 'Skill «primecut»'],
  ['estandares', 'Estándares de calidad'],
  ['lecciones', 'Lecciones'],
  ['promo-primecut', 'Skill «promo-primecut»'],
] as const

/** Sin la aplicación delante, las instrucciones de arranque se pueden copiar igualmente. */
const FALLBACK_INSTRUCTIONS = [
  'Eres un agente que ayuda con Prime Cut Pro, un editor de video para Windows. Montas proyectos .primecut, miras cómo quedan y, solo si te lo piden, exportas el video.',
  'Para trabajar usa el servidor MCP «primecut» o la consola (node agent/cli.ts). La consola empieza por «ayuda»: node agent/cli.ts ayuda.',
  'Antes de empezar, lee primecut_guia y llama a primecut_diagnostico para comprobar Node, FFmpeg y la aplicación. tools/list trae lo imprescindible y primecut_mas, la puerta que lista, detalla o ejecuta cualquier otra orden. Con la aplicación abierta, usa «abierto» como proyecto; si no, trabaja sobre el archivo.',
  'No exportes ni borres proyectos sin que la persona te lo pida. Lo que hagas se puede deshacer con Ctrl+Z.',
].join('\n\n')

async function copyText(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text)
    notify('Copiado', { kind: 'success' })
  } catch (e) {
    notify(`No se pudo copiar: ${(e as Error).message}`, { kind: 'error' })
  }
}

function McpConfig({ editor, onEditor }: { editor: string; onEditor: (id: string) => void }) {
  const [config, setConfig] = useState<AiEditorConfig | null>(null)
  const [error, setError] = useState('')
  const [reading, setReading] = useState(true)

  useEffect(() => {
    let alive = true
    setConfig(null)
    setError('')
    setReading(true)
    platform.aiConfig(editor).then(
      (data) => {
        if (alive) setConfig(data)
      },
      (e: unknown) => {
        if (alive) setError((e as Error).message)
      },
    ).finally(() => alive && setReading(false))
    return () => {
      alive = false
    }
  }, [editor])

  return (
    <div className="agent-config">
      <p className="note">Elige tu programa: aquí está el archivo, el bloque exacto que hay que pegar y la orden de terminal si la tiene.</p>
      <Dropdown label="Programa" options={EDITORS} value={editor} onPick={onEditor} />
      {reading && <p className="note">Leyendo la configuración…</p>}
      {error && <p className={hosted ? 'warning' : 'note'}>{error}</p>}
      {config && (
        <>
          <h3>En qué archivo va</h3>
          <p className="agent-path">{config.archivo}</p>
          <h3>El bloque ({config.formato === 'toml' ? 'TOML' : 'JSON'})</h3>
          <div className="agent-code">
            <pre>{config.bloque}</pre>
            <button className="secondary" onClick={() => void copyText(config.bloque)}>
              Copiar
            </button>
          </div>
          {config.orden && (
            <>
              <h3>Orden de terminal</h3>
              <div className="agent-code">
                <pre>{config.orden}</pre>
                <button className="secondary" onClick={() => void copyText(config.orden)}>
                  Copiar
                </button>
              </div>
            </>
          )}
          <h3>Pasos</h3>
          <ol className="agent-steps">
            <li>Abre el archivo de arriba.</li>
            <li>Pega el bloque (o ejecuta la orden).</li>
            <li>Cierra y vuelve a abrir el programa.</li>
          </ol>
          {config.nota && <p className="note">{config.nota}</p>}
        </>
      )}
    </div>
  )
}

function Guides() {
  const [open, setOpen] = useState('')
  const [texts, setTexts] = useState<Record<string, string>>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState('')

  const load = async (id: string): Promise<string> => {
    const known = texts[id]
    if (known !== undefined) return known
    setLoading(id)
    try {
      const got = await platform.aiGuide(id)
      setTexts((all) => ({ ...all, [id]: got.texto }))
      return got.texto
    } catch (e) {
      if (id === 'instrucciones') {
        setTexts((all) => ({ ...all, [id]: FALLBACK_INSTRUCTIONS }))
        return FALLBACK_INSTRUCTIONS
      }
      setErrors((all) => ({ ...all, [id]: (e as Error).message }))
      return ''
    } finally {
      setLoading('')
    }
  }

  const ver = async (id: string) => {
    if (open === id) return setOpen('')
    await load(id)
    setOpen(id)
  }

  const copiar = async (id: string) => {
    const text = texts[id] ?? (await load(id))
    if (text) await copyText(text)
  }

  return (
    <div className="agent-guides">
      <p className="note">Lo que se le puede pegar al agente. «Instrucciones de arranque» vale para cualquier programa; las demás son la skill y las guías del proyecto.</p>
      {!hosted && <p className="note">En el navegador de vista previa no hay agente detrás: aquí solo se pueden leer y copiar las instrucciones de arranque. Las demás se leen en la aplicación.</p>}
      <ul>
        {GUIDES.map(([id, label]) => (
          <li key={id} className="agent-guide">
            <div className="agent-guide-head">
              <strong>{label}</strong>
              <div>
                <button className="secondary" aria-expanded={open === id} onClick={() => void ver(id)}>
                  {open === id ? 'Ocultar' : 'Ver'}
                </button>
                <button className="secondary" onClick={() => void copiar(id)}>
                  Copiar
                </button>
              </div>
            </div>
            {open === id && (
              <pre className="agent-guide-text">
                {texts[id] ?? (loading === id ? 'Cargando…' : errors[id] ?? 'No se pudo leer.')}
              </pre>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}

/** El botón de arriba: siempre está; el punto dice si una IA puede usar la aplicación. */
export function AgentsBadge({ onOpen }: { onOpen: () => void }) {
  const ai = usePrefs((s) => s.aiControl)
  return (
    <button
      className="ai-badge"
      data-sin-ia
      onClick={onOpen}
      title={ai ? 'Una IA puede usar la aplicación. Pulsa para conectar agentes o apagarlo.' : 'Conecta agentes de IA para que usen la aplicación.'}
      aria-label="Agentes"
    >
      <User size={15} aria-hidden /> Agentes <span className="ai-dot" data-on={ai || undefined} aria-hidden />
    </button>
  )
}

export function AgentsDialog({ dialog }: { dialog: RefObject<HTMLDialogElement | null> }) {
  const [section, setSection] = useState<AgentSection>('connect')
  const [editor, setEditor] = useState('claude-code')
  const close = () => dialog.current?.close()
  const configure = (id: string) => {
    setEditor(id)
    setSection('mcp')
  }
  // Al cerrar y volver a abrir, empieza otra vez por «Conectar».
  const lastOpen = useRef(false)
  useEffect(() => {
    const element = dialog.current
    if (!element) return
    const watch = () => {
      const open = element.open
      if (open && !lastOpen.current) setSection('connect')
      lastOpen.current = open
    }
    const observer = new MutationObserver(watch)
    observer.observe(element, { attributes: true, attributeFilter: ['open'] })
    return () => observer.disconnect()
  }, [dialog])

  return (
    <dialog ref={dialog} className="help glass agentes" aria-label="Agentes" data-sin-ia onClick={(e) => e.target === dialog.current && close()}>
      <div className="help-title">
        <h2>Agentes</h2>
        <button className="icon" onClick={close} aria-label="Cerrar">
          <X size={16} />
        </button>
      </div>
      <div className="agentes-body">
        <nav aria-label="Apartados">
          {SECTIONS.map(([id, name]) => (
            <button key={id} aria-current={section === id ? 'page' : undefined} onClick={() => setSection(id)}>
              {name}
            </button>
          ))}
        </nav>
        <div className="agentes-page" key={section}>
          {section === 'connect' && <AiSetup onConfigure={configure} />}
          {section === 'mcp' && <McpConfig editor={editor} onEditor={setEditor} />}
          {section === 'skills' && <Guides />}
        </div>
      </div>
    </dialog>
  )
}
