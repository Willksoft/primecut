/**
 * «Crear plugin»: cualquiera hace el suyo sin escribir código. Se elige qué hace (animar una capa o un texto, poner
 * una pieza o una transición), con qué (una o varias: con varias, quien lo use elige en fichas) y qué ajustes verá.
 * Arriba se ve en marcha tal como saldrá. Para lo que el creador no cubre, la pestaña «JSON» edita el plugin entero
 * (ver model/plugins.ts); los de serie se abren aquí como copia para hacer uno propio a partir de ellos.
 */
import { useMemo, useRef, useState } from 'react'
import { ArrowLeft, X } from '../icons'
import { paintPlugin } from '../media/pluginpreview'
import { buildPlugin, choicesOf, colorable, draftOf, MOST_CHOSEN, newDraft, newRecipe, RECIPE_KINDS, textable, UNIT_CHOICES, WHEN_CHOICES, type Choice, type Draft, type Recipe, type RecipeKind } from '../model/plugin-builder'
import { problemsOf } from '../model/plugin-check'
import { PLUGINS, tidyPlugin, valuesOf, versionOf, visibleControls, type PluginDef, type PluginValue } from '../model/plugins'
import { search as searchCatalog } from '../model/search'
import { addToLibrary, removeMine, useMyLibrary } from '../myLibrary'
import { pluginJson } from '../plugin-files'
import { notify } from '../store'
import { Catalog } from './Catalog'
import { Control, Preview, usePhotos } from './PluginControls'
import { Slider } from './Slider'
import { Tile } from './Tile'
import { searchable } from '../i18n/lang'

const WHAT: Record<RecipeKind, string> = { clip: 'animaciones', texto: 'animaciones de texto', pieza: 'piezas', transicion: 'transiciones' }

/** Un plugin de muestra para cada ficha del catálogo del creador (se guarda: las fichas se pintan muchas veces). */
function useSample(recipe: Recipe) {
  const made = useRef(new Map<string, PluginDef>())
  const key = `${recipe.tipo}|${recipe.cuando}|${recipe.color}|${recipe.por}`
  return (id: string): PluginDef => {
    const at = `${key}|${id}`
    let plugin = made.current.get(at)
    if (!plugin) {
      plugin = buildPlugin({ nombre: 'Muestra', grupo: '', descripcion: '', autor: '', version: '', receta: { ...recipe, elegidos: [id], cuando: recipe.cuando === 'out' ? 'out' : 'in', verDuracion: false } })
      made.current.set(at, plugin)
    }
    return plugin
  }
}

/** Un ajuste que el creador deja ver (o no) a quien use el plugin. */
function Exposed({ label, shown, onShown, children }: { label: string; shown?: boolean; onShown?: (shown: boolean) => void; children: React.ReactNode }) {
  return (
    <div className="plugin-control">
      <span className="plugin-label">
        {label}
        {onShown && (
          <label className="plugin-check" title="Si está marcado, quien use el plugin lo puede cambiar">
            <input type="checkbox" checked={shown} onChange={(e) => onShown(e.target.checked)} />
            Que lo cambie
          </label>
        )}
      </span>
      {children}
    </div>
  )
}

/** El plugin a medio hacer en marcha, con los ajustes que verá quien lo use (para probarlos ya). */
function Trial({ plugin }: { plugin: PluginDef }) {
  const photos = usePhotos()
  const signature = JSON.stringify(plugin)
  const [state, setState] = useState({ signature, values: valuesOf(plugin) })
  // Si cambia el plugin, sus ajustes vuelven a los de partida.
  const values = state.signature === signature ? state.values : valuesOf(plugin)
  const set = (id: string, value: PluginValue) => setState({ signature, values: valuesOf(plugin, { ...values, [id]: value }) })
  const controls = visibleControls(plugin, values)
  return (
    <>
      <Preview plugin={plugin} values={values} photos={photos} />
      {controls.length > 0 && (
        <details className="plugin-trial">
          <summary>Probar sus ajustes ({controls.length})</summary>
          <div className="plugin-controls">
            {controls.map((c) => (
              <Control key={c.id} plugin={plugin} control={c} values={values} set={set} photos={photos} />
            ))}
          </div>
        </details>
      )}
    </>
  )
}

function Easy({ draft, setDraft }: { draft: Draft; setDraft: React.Dispatch<React.SetStateAction<Draft>> }) {
  const r = draft.receta
  const [find, setFind] = useState('')
  const photos = usePhotos()
  const sample = useSample(r)
  const choices = choicesOf(r.tipo)
  const found = useMemo(() => searchCatalog(choices, find, (c) => searchable(c.name, c.group, c.id)).items, [choices, find])
  // Siempre sobre lo último (dos clics seguidos no se pisan).
  const recipe = (change: Partial<Recipe>) => setDraft((d) => ({ ...d, receta: { ...d.receta, ...change } }))
  const toggle = (id: string) => {
    if (!r.elegidos.includes(id) && r.elegidos.length >= MOST_CHOSEN) return notify(`Como mucho ${MOST_CHOSEN} en un plugin.`)
    setDraft((d) => {
      const chosen = d.receta.elegidos
      return { ...d, receta: { ...d.receta, elegidos: chosen.includes(id) ? chosen.filter((x) => x !== id) : [...chosen, id].slice(0, MOST_CHOSEN) } }
    })
  }
  const name = (id: string) => choices.find((c) => c.id === id)?.name ?? id
  return (
    <>
      <label className="plugin-control">
        <span className="plugin-label">Nombre</span>
        <input className="plugin-input" value={draft.nombre} maxLength={40} placeholder="Mi plugin" onChange={(e) => setDraft((d) => ({ ...d, nombre: e.target.value }))} />
      </label>
      <div className="plugin-pair">
        <label className="plugin-control">
          <span className="plugin-label">Grupo</span>
          <input className="plugin-input" value={draft.grupo} maxLength={30} onChange={(e) => setDraft((d) => ({ ...d, grupo: e.target.value }))} />
        </label>
        <label className="plugin-control">
          <span className="plugin-label">Descripción</span>
          <input className="plugin-input" value={draft.descripcion} maxLength={300} placeholder="Qué hace (opcional)" onChange={(e) => setDraft((d) => ({ ...d, descripcion: e.target.value }))} />
        </label>
        <label className="plugin-control">
          <span className="plugin-label">Autor</span>
          <input className="plugin-input" value={draft.autor} maxLength={40} placeholder="Tu nombre (opcional)" onChange={(e) => setDraft((d) => ({ ...d, autor: e.target.value }))} />
        </label>
        <label className="plugin-control" title="Al compartir una versión nueva (1.1, 2.0…), quien lo tenga verá que es una actualización">
          <span className="plugin-label">Versión</span>
          <input className="plugin-input" value={draft.version} maxLength={14} placeholder="1.0" onChange={(e) => setDraft((d) => ({ ...d, version: e.target.value }))} />
        </label>
      </div>

      <div className="plugin-control">
        <span className="plugin-label">Qué hace</span>
        <div className="plugin-kinds" role="radiogroup" aria-label="Qué hace el plugin">
          {RECIPE_KINDS.map((k) => (
            <button
              key={k.id}
              role="radio"
              aria-checked={r.tipo === k.id}
              aria-pressed={r.tipo === k.id}
              onClick={() => {
                if (k.id === r.tipo) return
                setFind('')
                setDraft((d) => ({ ...d, receta: newRecipe(k.id) }))
              }}
            >
              <strong>{k.name}</strong>
              <span>{k.hint}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="plugin-control">
        <span className="plugin-label">
          Elige {WHAT[r.tipo]}
          <output>{r.elegidos.length ? `${r.elegidos.length} elegidas` : 'una o varias'}</output>
        </span>
        {r.elegidos.length > 0 && (
          <div className="plugin-chips">
            {r.elegidos.map((id) => (
              <button key={id} onClick={() => toggle(id)} title="Quitar">
                {name(id)} <X size={11} />
              </button>
            ))}
          </div>
        )}
        <input className="plugin-input" type="search" value={find} placeholder={`Buscar entre ${choices.length}`} onChange={(e) => setFind(e.target.value)} />
        <div className="plugin-pick">
          <Catalog<Choice>
            kind={`plugin-${r.tipo}`}
            entries={found}
            resetKey={`${r.tipo}|${find}`}
            render={(c) => (
              <Tile key={c.id} name={c.name} loop pressed={r.elegidos.includes(c.id)} onClick={() => toggle(c.id)} paint={(g, seconds) => paintPlugin(g, g.canvas.width, g.canvas.height, seconds, sample(c.id), valuesOf(sample(c.id)), photos)} />
            )}
          />
        </div>
      </div>

      <h4 className="plugin-subhead">Lo que verá quien lo use</h4>
      {(r.tipo === 'clip' || r.tipo === 'texto') && (
        <Exposed label="Cuándo">
          <div className="segmented plugin-choices" role="radiogroup" aria-label="Cuándo">
            {WHEN_CHOICES.map((w) => (
              <button key={w.id} role="radio" aria-checked={r.cuando === w.id} aria-pressed={r.cuando === w.id} onClick={() => recipe({ cuando: w.id })}>
                {w.name}
              </button>
            ))}
          </div>
        </Exposed>
      )}
      {r.tipo === 'texto' && (
        <Exposed label="Por" shown={r.verPor} onShown={(verPor) => recipe({ verPor })}>
          <div className="segmented plugin-choices" role="radiogroup" aria-label="Por">
            {UNIT_CHOICES.map((u) => (
              <button key={u.id} role="radio" aria-checked={r.por === u.id} aria-pressed={r.por === u.id} onClick={() => recipe({ por: u.id })}>
                {u.name}
              </button>
            ))}
          </div>
        </Exposed>
      )}
      {r.tipo !== 'pieza' && (
        <Exposed label={`Duración · ${r.duracion.toFixed(2).replace('.', ',')} s`} shown={r.verDuracion} onShown={(verDuracion) => recipe({ verDuracion })}>
          <Slider min={0.1} max={3} step={0.05} value={r.duracion} onChange={(e) => recipe({ duracion: Number(e.target.value) })} />
        </Exposed>
      )}
      {colorable(r) && (
        <Exposed label="Color" shown={r.verColor} onShown={(verColor) => recipe({ verColor })}>
          <span className="plugin-color">
            <input type="color" value={r.color} onChange={(e) => recipe({ color: e.target.value })} />
            <code>{r.color.toUpperCase()}</code>
          </span>
        </Exposed>
      )}
      {textable(r) && (
        <Exposed label="Texto" shown={r.verTexto} onShown={(verTexto) => recipe({ verTexto })}>
          <input className="plugin-input" value={r.texto} maxLength={200} placeholder="El de la pieza" onChange={(e) => recipe({ texto: e.target.value })} />
        </Exposed>
      )}
      {r.elegidos.length > 1 && <p className="plugin-about">Con varias {WHAT[r.tipo]}, quien lo use elige una en fichas con su vista previa.</p>}
    </>
  )
}

/** Un plugin escrito o pegado como JSON: el plugin si vale y lo que le falta. */
function readJson(text: string): { plugin: PluginDef | null; problems: string[] } {
  try {
    const plugin = tidyPlugin(JSON.parse(text) as unknown)
    if (!plugin) return { plugin: null, problems: ['Le falta «nombre» o alguna acción («capa», «nuevaCapa» o «corte»).'] }
    return { plugin, problems: problemsOf(plugin) }
  } catch (error) {
    return { plugin: null, problems: [`No es JSON: ${error instanceof Error ? error.message : String(error)}`] }
  }
}

/** Una copia de un plugin de serie, con otro id y nombre, para hacer uno propio a partir de él. */
function copyOf(plugin: PluginDef): PluginDef {
  const { deSerie: _, ...rest } = plugin
  return { ...rest, id: `${plugin.id}-mio`, nombre: `${plugin.nombre} (mío)`.slice(0, 40), grupo: 'Mis plugins' }
}

export function PluginBuilder({ from, own, onBack, onSaved }: { from?: PluginDef; own: boolean; onBack: () => void; onSaved: (id: string) => void }) {
  const mine = useMyLibrary((s) => s.plugins)
  const startDraft = from && own ? draftOf(from) : null
  const [mode, setMode] = useState<'easy' | 'json'>(from && !startDraft ? 'json' : 'easy')
  const [draft, setDraft] = useState<Draft>(startDraft ?? newDraft())
  const [text, setText] = useState(() => (from ? pluginJson(own ? from : copyOf(from)) : ''))
  const built = useMemo(() => buildPlugin(draft), [draft])
  const json = useMemo(() => readJson(text), [text])
  const plugin = mode === 'easy' ? built : json.plugin
  const easyProblems = !draft.nombre.trim()
    ? ['Ponle un nombre.']
    : draft.version.trim() && !versionOf(draft.version)
      ? ['La versión va en números con puntos: 1.0, 1.2 o 2.0.1.']
      : !draft.receta.elegidos.length ? [`Elige al menos una de las ${WHAT[draft.receta.tipo]}.`] : problemsOf(built)
  const problems = mode === 'easy' ? easyProblems : json.problems
  const switchTo = (next: 'easy' | 'json') => {
    if (next === mode) return
    if (next === 'json') {
      setText(pluginJson(built))
      return setMode('json')
    }
    const back = json.plugin ? draftOf(json.plugin) : null
    if (!back) return notify('Este plugin está escrito a mano: se edita en «JSON». El creador solo abre los que se hicieron con él.')
    setDraft(back)
    setMode('easy')
  }
  const save = () => {
    if (!plugin || problems.length) return
    // Un id que ya usa otro plugin tuyo (que no es este) se numera; uno de serie lo renombra la biblioteca («mi-…»).
    const editing = own ? from?.id : undefined
    let id = plugin.id
    for (let n = 2; mine.some((p) => p.id === id && p.id !== editing); n++) id = `${plugin.id}-${n}`
    if (editing && editing !== id) removeMine('plugins', editing)
    addToLibrary({ plugins: [{ ...plugin, id }] })
    const final = PLUGINS.some((p) => p.id === id) ? `mi-${id}` : id
    notify(`«${plugin.nombre}» guardado en tus plugins.`, { kind: 'success' })
    onSaved(final)
  }
  return (
    <div className="plugin-detail plugin-builder">
      <div className="plugin-head">
        <button className="plugin-back" onClick={onBack} aria-label="Volver a los plugins" title="Volver">
          <ArrowLeft size={16} />
        </button>
        <div className="plugin-title">
          <h3>{from && own ? `Editar «${from.nombre}»` : from ? 'Crear a partir de otro' : 'Crear plugin'}</h3>
          <span>{mode === 'easy' ? 'Sin escribir código' : 'El plugin entero, como JSON'}</span>
        </div>
      </div>
      <div className="segmented plugin-choices plugin-tabs" role="tablist" aria-label="Cómo crearlo">
        <button role="tab" aria-selected={mode === 'easy'} aria-pressed={mode === 'easy'} onClick={() => switchTo('easy')}>
          Fácil
        </button>
        <button role="tab" aria-selected={mode === 'json'} aria-pressed={mode === 'json'} onClick={() => switchTo('json')}>
          JSON
        </button>
      </div>
      {plugin && (mode === 'json' || draft.receta.elegidos.length > 0) ? <Trial plugin={plugin} /> : <div className="plugin-preview plugin-empty">Elige abajo qué hace y verás aquí cómo queda.</div>}
      {mode === 'easy' ? (
        <Easy draft={draft} setDraft={setDraft} />
      ) : (
        <>
          <textarea className="plugin-input plugin-code" rows={16} value={text} spellCheck={false} onChange={(e) => setText(e.target.value)} aria-label="El plugin en JSON" />
          <p className="plugin-about">
            Ajustes: <code>direccion</code>, <code>opciones</code>, <code>fichas</code>, <code>deslizador</code>, <code>color</code>, <code>interruptor</code>, <code>numero</code> y <code>texto</code>. Acciones: <code>capa</code>, <code>nuevaCapa</code> y <code>corte</code>; <code>{'{id}'}</code> pone el valor de un ajuste.
          </p>
        </>
      )}
      <div className="plugin-foot">
        {problems.length ? (
          <ul className="plugin-problems">
            {problems.slice(0, 3).map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        ) : (
          <p>Se guarda en «Mis plugins». Desde su ficha lo puedes exportar y compartir.</p>
        )}
        <div>
          <button onClick={onBack}>Cancelar</button>
          <button className="primary" onClick={save} disabled={!plugin || problems.length > 0}>
            Guardar
          </button>
        </div>
      </div>
    </div>
  )
}
