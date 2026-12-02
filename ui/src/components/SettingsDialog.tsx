import { Bot, CircleHelp, Download, FolderOpen, Keyboard, Library, Monitor, Moon, Palette, RotateCcw, Save, Scissors, SlidersHorizontal, Settings2, Sun, X } from 'lucide-react'
import { useEffect, useState, type KeyboardEvent, type ReactNode, type RefObject } from 'react'
import { PRESETS } from '../model/export'
import { combo, keyName, keysOf } from '../model/keys'
import { AUTOSAVE_CHOICES, PHOTO_CHOICES, TEXT_CHOICES } from '../model/preferences'
import { hosted, platform, type AiStatus } from '../platform'
import { resetPrefs, setPref, usePrefs } from '../preferences'
import { rebind, resetKey, resetKeys, shortcuts, useKeys } from '../shortcuts'
import { ask, notify, setExportPreset, setPreference, useStore } from '../store'
import { SCALES, setScale, setTheme, useScale, useTheme, type Theme } from '../theme'
import { Help } from './Help'
import { MyLibraryTools } from './MyLibraryTools'
import { ProjectSettings } from './ProjectDialog'

const GROUPS = ['Reproducir', 'Cortar', 'Organizar', 'Vista y archivo'] as const
const THEMES: [Theme, string, typeof Moon][] = [
  ['dark', 'Oscuro', Moon],
  ['light', 'Claro', Sun],
  ['system', 'Sistema', Monitor],
]

const SECTIONS = [
  ['project', 'Proyecto', SlidersHorizontal],
  ['library', 'Mi biblioteca', Library],
  ['general', 'General', Settings2],
  ['look', 'Apariencia', Palette],
  ['saving', 'Guardado', Save],
  ['editing', 'Edición', Scissors],
  ['export', 'Exportación', Download],
  ['keys', 'Atajos', Keyboard],
  ['ai', 'Agentes', Bot],
  ['help', 'Ayuda', CircleHelp],
] as const

export type SectionId = (typeof SECTIONS)[number][0]

/** Una opción: su nombre y una línea que la explica, con el control a la derecha. */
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

function Choice<T extends string | number>({ label, value, options, onChange }: { label: string; value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map(([id, name]) => (
        <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)}>
          {name}
        </button>
      ))}
    </div>
  )
}

function Switch({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return <input type="checkbox" role="switch" aria-label={label} checked={checked} onChange={(e) => onChange(e.target.checked)} />
}

function General() {
  const startup = usePrefs((s) => s.startup)
  const reset = async () => {
    const yes = await ask({ title: '¿Restablecer los ajustes?', text: 'Vuelven a como venían. Tus proyectos y atajos no se tocan.', action: 'Restablecer' })
    if (!yes) return
    resetPrefs()
    setTheme('dark')
    setScale(0.85)
    for (const key of ['magnet', 'snapping', 'elementSounds'] as const) setPreference(key, true)
    setExportPreset(usePrefs.getState().exportPreset)
  }
  return (
    <>
      <Row title="Al abrir la aplicación" hint="Qué se ve al empezar.">
        <Choice label="Al abrir la aplicación" value={startup} onChange={(v) => setPref('startup', v)} options={[['home', 'Inicio'], ['last', 'Último proyecto']]} />
      </Row>
      <Row title="Carpeta de proyectos" hint="Documentos\Prime Cut Pro">
        <button className="secondary" disabled={!hosted} onClick={() => platform.openFolder('projects')}>
          <FolderOpen size={14} /> Abrir carpeta de proyectos
        </button>
      </Row>
      <Row title="Carpeta de sonidos" hint="Una subcarpeta por categoría: lo que dejes ahí aparece en Audio.">
        <button className="secondary" disabled={!hosted} onClick={() => platform.openFolder('sounds')}>
          <FolderOpen size={14} /> Abrir carpeta de sonidos
        </button>
      </Row>
      <Row title="Volver a como venía">
        <button className="secondary" onClick={() => void reset()}>
          <RotateCcw size={14} /> Restablecer ajustes
        </button>
      </Row>
    </>
  )
}

function Look() {
  const theme = useTheme((s) => s.theme)
  const scale = useScale((s) => s.scale)
  return (
    <>
      <Row title="Tema">
        <div className="segmented" role="group" aria-label="Tema">
          {THEMES.map(([id, name, Icon]) => (
            <button key={id} aria-pressed={theme === id} onClick={() => setTheme(id)}>
              <Icon size={13} aria-hidden />
              {name}
            </button>
          ))}
        </div>
      </Row>
      <Row title="Tamaño de la interfaz" hint="Letras y botones.">
        <Choice label="Tamaño" value={scale} onChange={setScale} options={SCALES.map((v) => [v, `${Math.round(v * 100)} %`])} />
      </Row>
    </>
  )
}

function Saving() {
  const mode = usePrefs((s) => s.saveMode)
  const every = usePrefs((s) => s.autosaveSeconds)
  return (
    <>
      <Row title="Cómo se guarda" hint={mode === 'auto' ? 'Cada cambio se guarda solo. No hay que acordarse.' : 'Al cerrar o cambiar de proyecto se pregunta si guardar. Ctrl+S guarda cuando quieras.'}>
        <Choice label="Cómo se guarda" value={mode} onChange={(v) => setPref('saveMode', v)} options={[['auto', 'Solo'], ['ask', 'Preguntarme']]} />
      </Row>
      {mode === 'auto' && (
        <Row title="Guardar solo" hint={every === 0 ? 'En cuanto dejas de tocar (medio segundo después).' : `Cada ${every < 60 ? `${every} segundos` : every === 60 ? 'minuto' : `${every / 60} minutos`}, si hubo cambios. Si la aplicación se cierra de golpe, se puede perder lo de ese rato.`}>
          <Choice
            label="Guardar solo"
            value={every}
            onChange={(v) => setPref('autosaveSeconds', v)}
            options={AUTOSAVE_CHOICES.map((v) => [v, v === 0 ? 'Al momento' : v < 60 ? `${v} s` : `${v / 60} min`])}
          />
        </Row>
      )}
      <p className="note">
        {mode === 'ask'
          ? 'Si la aplicación se cierra de golpe, al reabrir el proyecto se ofrece recuperar los cambios.'
          : 'Para tener una copia aparte, usa «Guardar una copia» (Ctrl+S).'}
      </p>
    </>
  )
}

function Editing() {
  const magnet = useStore((s) => s.magnet)
  const snapping = useStore((s) => s.snapping)
  const sounds = useStore((s) => s.elementSounds)
  const { entrances, photoSeconds, textSeconds } = usePrefs()
  return (
    <>
      <Row title="Imán de pista" hint="Al borrar se cierra el hueco (tecla P).">
        <Switch label="Imán de pista" checked={magnet} onChange={(v) => setPreference('magnet', v)} />
      </Row>
      <Row title="Ajuste a los cortes" hint="Lo que arrastras se pega a los cortes (tecla N).">
        <Switch label="Ajuste a los cortes" checked={snapping} onChange={(v) => setPreference('snapping', v)} />
      </Row>
      <Row title="Piezas con sonido" hint="Al añadir una pieza entra también su efecto.">
        <Switch label="Piezas con sonido" checked={sounds} onChange={(v) => setPreference('elementSounds', v)} />
      </Row>
      <Row title="Piezas con entrada y salida" hint="Las recién puestas ya entran y salen animadas.">
        <Switch label="Piezas con entrada y salida" checked={entrances} onChange={(v) => setPref('entrances', v)} />
      </Row>
      <Row title="Duración de una foto nueva">
        <Choice label="Duración de una foto nueva" value={photoSeconds} onChange={(v) => setPref('photoSeconds', v)} options={PHOTO_CHOICES.map((v) => [v, `${v} s`])} />
      </Row>
      <Row title="Duración de un texto nuevo">
        <Choice label="Duración de un texto nuevo" value={textSeconds} onChange={(v) => setPref('textSeconds', v)} options={TEXT_CHOICES.map((v) => [v, `${v} s`])} />
      </Row>
    </>
  )
}

function Exporting() {
  const preset = usePrefs((s) => s.exportPreset)
  const folder = usePrefs((s) => s.exportFolder)
  return (
    <>
      <Row title="Preajuste de siempre" hint={PRESETS.find((p) => p.id === preset)?.hint}>
        <select
          aria-label="Preajuste de siempre"
          value={preset}
          onChange={(e) => {
            setPref('exportPreset', e.target.value)
            setExportPreset(e.target.value)
          }}
        >
          {PRESETS.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </Row>
      <Row title="Carpeta donde exportar" hint={folder || 'La del primer video del proyecto.'}>
        <button className="secondary" disabled={!hosted} onClick={() => void platform.chooseFolder(folder).then((chosen) => chosen && setPref('exportFolder', chosen))}>
          Elegir…
        </button>
        {folder && (
          <button className="secondary" onClick={() => setPref('exportFolder', '')}>
            Quitar
          </button>
        )}
      </Row>
    </>
  )
}

/** Cada tecla se cambia pulsándola. */
function Keys() {
  const overrides = useKeys((s) => s.overrides)
  const [capturing, setCapturing] = useState<string | null>(null)
  const [note, setNote] = useState('')

  const capture = (e: KeyboardEvent, label: string) => {
    if (capturing !== label || e.key === 'Tab') return
    // La tecla es para el atajo: ni cierra el diálogo ni pulsa el botón.
    e.preventDefault()
    e.stopPropagation()
    if (e.key === 'Escape') return setCapturing(null)
    const pressed = combo(e)
    if (!pressed) return
    const taken = rebind(label, pressed)
    setCapturing(null)
    setNote(taken.length ? `${keyName(pressed)} ya no sirve para: ${taken.join(', ')}.` : '')
  }

  return (
    <>
      <div className="appearance">
        <p className="keys-note" aria-live="polite">
          {capturing ? 'Pulsa la tecla nueva (Esc para dejarlo como está).' : note || 'Pulsa una tecla de la lista para cambiarla.'}
        </p>
        <button className="secondary" disabled={!Object.keys(overrides).length} onClick={() => (resetKeys(), setNote(''))}>
          Restablecer atajos
        </button>
      </div>
      <div className="columns">
        {GROUPS.map((group) => (
          <section key={group}>
            <h3>{group}</h3>
            <dl>
              {shortcuts
                // Las cámaras 2 a 6 ya las explica la primera línea.
                .filter((s) => s.group === group && !/^Cámara \d$/.test(s.label))
                .map((s) => {
                  const keys = keysOf(s, overrides)
                  return (
                    <div key={s.label}>
                      <dt>{s.label}</dt>
                      <dd>
                        {overrides[s.label] && (
                          <button className="icon" onClick={() => resetKey(s.label)} aria-label={`Restablecer: ${s.label}`} title="Restablecer">
                            <RotateCcw size={12} />
                          </button>
                        )}
                        <button
                          className="key"
                          aria-label={`Cambiar la tecla de: ${s.label}`}
                          data-capturing={capturing === s.label || undefined}
                          onClick={() => setCapturing(s.label)}
                          onKeyDown={(e) => capture(e, s.label)}
                          onBlur={() => capturing === s.label && setCapturing(null)}
                        >
                          <kbd>{capturing === s.label ? '…' : keys[0] ? keyName(keys[0]) : 'sin tecla'}</kbd>
                        </button>
                      </dd>
                    </div>
                  )
                })}
            </dl>
          </section>
        ))}
      </div>
    </>
  )
}

/** Node y los editores: se preparan con botones, sin abrir una terminal. */
function AiSetup() {
  const [status, setStatus] = useState<AiStatus | null>(null)
  const [busy, setBusy] = useState('')
  const [all, setAll] = useState(false)
  const failed = (e: unknown) => notify((e as Error).message, { kind: 'error' })
  const read = () => platform.aiStatus().then(setStatus, failed)
  useEffect(() => void read(), [])

  if (!status) return <p className="note">{hosted ? 'Mirando qué hay en tu equipo…' : 'Esto solo funciona en la aplicación.'}</p>
  if (!status.available) return <p className="note">Esta instalación no trae la parte para IA.</p>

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
  // Las que se ven en el equipo; las demás, si se piden.
  const editors = status.editors ?? []
  const seen = editors.filter((e) => e.instalado || e.conectado)
  const shown = all || !seen.length ? editors : seen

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
      {shown.map((editor) => (
        <Row
          key={editor.id}
          title={editor.nombre}
          hint={editor.conectado ? 'Conectada: ya puede montar videos en Prime Cut Pro.' : editor.instalado ? 'La veo en tu equipo.' : 'No la veo instalada.'}
        >
          <button className={editor.conectado ? 'secondary' : 'primary'} disabled={busy !== ''} aria-label={`Conectar ${editor.nombre}`} onClick={() => connect(editor.id)}>
            {busy === editor.id ? 'Conectando…' : editor.conectado ? 'Volver a conectar' : 'Conectar'}
          </button>
        </Row>
      ))}
      {seen.length > 0 && seen.length < editors.length && (
        <button className="secondary ai-more" onClick={() => setAll(!all)}>
          {all ? 'Ver solo las de mi equipo' : `Ver las ${editors.length}`}
        </button>
      )}
      {status.node && <p className="note">Conectar escribe en la configuración de ese programa y deja una copia de como estaba.</p>}
    </>
  )
}

/** `data-sin-ia`: lo de aquí lo toca la persona; la IA que maneja la aplicación no puede. */
function Ai() {
  const on = usePrefs((s) => s.aiControl)
  const [again, setAgain] = useState(0)
  /** Al encender, se ofrece conectar de una vez las que se ven en el equipo y aún no lo están. */
  const turn = async (value: boolean) => {
    setPref('aiControl', value)
    if (!value) return
    const found = await platform.aiStatus().catch(() => null)
    const todo = found?.node ? (found.editors ?? []).filter((e) => e.instalado && !e.conectado) : []
    if (!todo.length) return
    const names = todo.map((e) => e.nombre).join(', ')
    if (!(await ask({ title: '¿Conectar tus programas de IA?', text: `He encontrado ${names}. Escribo su configuración para que vean Prime Cut Pro; dejo una copia de la anterior y tendrás que cerrarlos y abrirlos de nuevo.`, action: 'Conectar' }))) return
    for (const editor of todo) await platform.aiConnect(editor.id).catch((e) => notify(`${editor.nombre}: ${(e as Error).message}`, { kind: 'error' }))
    notify('Listo: tus programas de IA ya conocen Prime Cut Pro. Ciérralos y ábrelos de nuevo.', { kind: 'success' })
    setAgain((n) => n + 1)
  }
  return (
    <div data-sin-ia>
      <Row title="Permitir que una IA use esta aplicación" hint="Claude Code, Codex, Gemini u otra de tu equipo podrá ver la ventana, hacer clic, arrastrar y cambiar el proyecto abierto.">
        <Switch label="Permitir que una IA use esta aplicación" checked={on} onChange={(v) => void turn(v)} />
      </Row>
      <p className="note">
        {on
          ? 'Encendido. Arriba aparece «Agentes»: púlsalo para apagarlo cuando quieras. Lo que cambie se deshace con Ctrl+Z.'
          : 'Apagado: la IA solo puede trabajar en archivos, no en tu ventana. Funciona dentro de tu usuario de Windows y no abre nada a la red.'}
      </p>
      <AiSetup key={again} />
    </div>
  )
}

const PAGES: Record<SectionId, () => ReactNode> = { project: ProjectSettings, library: MyLibraryTools, general: General, look: Look, saving: Saving, editing: Editing, export: Exporting, keys: Keys, ai: Ai, help: Help }

/** Los ajustes de la aplicación, por apartados. */
export function SettingsDialog({ dialog, section, onSection }: { dialog: RefObject<HTMLDialogElement | null>; section: SectionId; onSection: (id: SectionId) => void }) {
  const setSection = onSection
  const Page = PAGES[section]
  const close = () => dialog.current?.close()

  return (
    <dialog ref={dialog} className="help glass" aria-label="Configuración" onClick={(e) => e.target === dialog.current && close()}>
      <div className="help-title">
        <h2>Configuración</h2>
        <button className="icon" onClick={close} aria-label="Cerrar">
          <X size={16} />
        </button>
      </div>
      <div className="settings">
        <nav aria-label="Apartados">
          {SECTIONS.map(([id, name, Icon]) => (
            <button key={id} aria-current={section === id ? 'page' : undefined} onClick={() => setSection(id)}>
              <Icon size={15} aria-hidden />
              {name}
            </button>
          ))}
        </nav>
        <div className="settings-page" key={section}>
          <Page />
        </div>
      </div>
    </dialog>
  )
}
