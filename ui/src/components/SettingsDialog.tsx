import { Bot, CircleHelp, Download, FolderOpen, HalfCircle, Keyboard, Library, Monitor, Moon, RotateCcw, Save, Scissors, SlidersHorizontal, Settings2, Sun, X } from '../icons'
import { lazy, Suspense, useState, type KeyboardEvent, type ReactNode, type RefObject } from 'react'
import { chosenLanguage, setLanguage, type Language } from '../i18n/lang'
import { PRESETS } from '../model/export'
import { combo, keyName, keysOf } from '../model/keys'
import { AUTOSAVE_CHOICES, PHOTO_CHOICES, TEXT_CHOICES } from '../model/preferences'
import { hosted, platform } from '../platform'
import { dropDiscarded, leaveProject } from '../projectFiles'
import { resetPrefs, setPref, usePrefs } from '../preferences'
import { rebind, resetKey, resetKeys, shortcuts, useKeys } from '../shortcuts'
import { ask, notify, setExportPreset, setPreference, useStore } from '../store'
import { SCALES, setScale, setTheme, useScale, useTheme, type Theme } from '../theme'
import { saveDiagnostic } from '../diagnostic'
import { checkForUpdates, setUpdates } from '../updates'
import { activarMascota, useMascotaActiva } from '../mascota.ts'
import { AiSetup } from './AiSetup'
import { MyLibraryTools } from './MyLibraryTools'
import { ProjectSettings } from './ProjectDialog'
import { ResetButton } from './ResetButton'

const Help = lazy(() => import('./Help').then((m) => ({ default: m.Help })))

const GROUPS = ['Reproducir', 'Cortar', 'Organizar', 'Vista y archivo'] as const
const THEMES: [Theme, string, typeof Moon][] = [
  ['dark', 'Oscuro', Moon],
  ['light', 'Claro', Sun],
  ['system', 'Sistema', Monitor],
]

const SECTIONS = [
  ['project', 'Video', SlidersHorizontal],
  ['library', 'Mi biblioteca', Library],
  ['general', 'General', Settings2],
  ['look', 'Apariencia', HalfCircle],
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
        // El nombre de un idioma se escribe en ese idioma.
        <button key={id} type="button" aria-pressed={value === id} translate={id === 'es' || id === 'en' ? 'no' : undefined} onClick={() => onChange(id)}>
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
  const updates = usePrefs((s) => s.updateChecks)
  const auto = usePrefs((s) => s.autoUpdate)
  const [looking, setLooking] = useState(false)
  const lookNow = async () => {
    setLooking(true)
    try {
      await checkForUpdates(true)
    } finally {
      setLooking(false)
    }
  }
  // El idioma se aplica volviendo a abrir la ventana: antes se guarda el proyecto (o se pregunta).
  const changeLanguage = async (value: Language | 'system') => {
    if (value === chosenLanguage()) return
    if (useStore.getState().progress !== null) {
      notify('Espera a que termine la exportación para cambiar de idioma.', { kind: 'info' })
      return
    }
    if (!(await leaveProject())) return
    await dropDiscarded()
    setLanguage(value)
  }
  const reset = async () => {
    const yes = await ask({ title: '¿Restablecer los ajustes?', text: 'Vuelven a como venían. Tus videos y atajos no se tocan.', action: 'Restablecer' })
    if (!yes) return
    resetPrefs()
    setTheme('dark')
    setScale(0.85)
    for (const key of ['magnet', 'snapping', 'elementSounds'] as const) setPreference(key, true)
    setExportPreset(usePrefs.getState().exportPreset)
  }
  return (
    <>
      <Row title="Idioma" hint="La ventana se vuelve a abrir. Los textos de tus videos no cambian.">
        <Choice label="Idioma" value={chosenLanguage()} onChange={(v) => void changeLanguage(v)} options={[['system', 'Sistema'], ['es', 'Español'], ['en', 'English']]} />
      </Row>
      <Row title="Al abrir la aplicación" hint="Qué se ve al empezar.">
        <Choice label="Al abrir la aplicación" value={startup} onChange={(v) => setPref('startup', v)} options={[['home', 'Inicio'], ['last', 'Último video']]} />
      </Row>
      <Row title="Carpeta de tus videos" hint="Documentos\Prime Cut Pro">
        <button className="secondary" disabled={!hosted} onClick={() => platform.openFolder('projects')}>
          <FolderOpen size={14} /> Abrir carpeta de videos
        </button>
      </Row>
      <Row title="Carpeta de sonidos" hint="Una subcarpeta por categoría: lo que dejes ahí aparece en Audio.">
        <button className="secondary" disabled={!hosted} onClick={() => platform.openFolder('sounds')}>
          <FolderOpen size={14} /> Abrir carpeta de sonidos
        </button>
      </Row>
      <Row title="Avisar de versiones nuevas" hint="Mira una vez al día al abrir. La de la Microsoft Store se actualiza sola desde la Store.">
        <Switch label="Avisar de versiones nuevas" checked={updates} onChange={(v) => setUpdates('updateChecks', v)} />
      </Row>
      {updates && (
        <Row title="Actualizar sola" hint="Baja la versión nueva mientras trabajas y la instala al cerrar.">
          <Switch label="Actualizar sola" checked={auto} onChange={(v) => setUpdates('autoUpdate', v)} />
        </Row>
      )}
      <Row title="Actualizaciones" hint={looking ? 'Buscando…' : 'Tus videos no se tocan al actualizar.'}>
        <button className="secondary" disabled={!hosted || looking} onClick={() => void lookNow()}>
          <Download size={14} /> Buscar ahora
        </button>
      </Row>
      <Row title="Si algo falla" hint="Guarda un informe de tu equipo y de los últimos errores. No lleva tus videos.">
        <button className="secondary" disabled={!hosted} onClick={() => void saveDiagnostic()}>
          <Save size={14} /> Guardar informe
        </button>
      </Row>
      <Row title="Volver a como venía">
        <ResetButton label="Restablecer ajustes" onClick={() => void reset()} />
      </Row>
    </>
  )
}

function Look() {
  const theme = useTheme((s) => s.theme)
  const scale = useScale((s) => s.scale)
  const mascota = useMascotaActiva()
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
      <Row title="Mostrar mascota" hint="La cara del agente en su botón, en la isla y al exportar.">
        <Switch label="Mostrar mascota" checked={mascota} onChange={activarMascota} />
      </Row>
    </>
  )
}

function Saving() {
  const mode = usePrefs((s) => s.saveMode)
  const every = usePrefs((s) => s.autosaveSeconds)
  return (
    <>
      <Row title="Cómo se guarda" hint={mode === 'auto' ? 'Cada cambio se guarda solo. No hay que acordarse.' : 'Al cerrar o cambiar de video se pregunta si guardar. Ctrl+S guarda cuando quieras.'}>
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
          ? 'Si la aplicación se cierra de golpe, al reabrir el video se ofrece recuperar los cambios.'
          : 'Para tener una copia aparte, usa «Guardar una copia» (Ctrl+S).'}
      </p>
    </>
  )
}

function Editing() {
  const magnet = useStore((s) => s.magnet)
  const snapping = useStore((s) => s.snapping)
  const sounds = useStore((s) => s.elementSounds)
  const { entrances, photoSeconds, textSeconds, proxies } = usePrefs()
  return (
    <>
      {hosted && (
        <Row title="Copias ligeras (proxies)" hint="Para editar fluido con videos grandes. Al exportar se usa el original.">
          <Choice
            label="Copias ligeras (proxies)"
            value={proxies}
            options={[['auto', 'Más de 1080p'], ['all', 'Siempre'], ['off', 'Nunca']]}
            onChange={(v) => setPref('proxies', v)}
          />
        </Row>
      )}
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
      <Row title="Carpeta donde exportar" hint={folder || 'La del primer archivo del video.'}>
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
        <ResetButton label="Restablecer atajos" disabled={!Object.keys(overrides).length} onClick={() => (resetKeys(), setNote(''))} />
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

/** Configuración → Agentes usa el mismo componente que la ventana «Agentes». */
function Ai() {
  return <AiSetup />
}

const PAGES: Record<SectionId, () => ReactNode> = { project: ProjectSettings, library: MyLibraryTools, general: General, look: Look, saving: Saving, editing: Editing, export: Exporting, keys: Keys, ai: Ai, help: () => <Help /> }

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
          <Suspense fallback={null}>
            <Page />
          </Suspense>
        </div>
      </div>
    </dialog>
  )
}
