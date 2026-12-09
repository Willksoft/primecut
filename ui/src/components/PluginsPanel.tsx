/**
 * Módulo «Plugins»: herramientas automatizadas (ver model/plugins.ts). En la lista, cada plugin en marcha; al abrir
 * uno, su vista previa grande, sus ajustes y «Aplicar», como los paneles de los paquetes de After Effects. Cualquiera
 * puede crear los suyos (PluginBuilder) e instalar los de otros (PluginInstall): arrastrando el .pcp (o .json) al módulo,
 * eligiéndolo o copiándolo en la carpeta «Plugins». Los propios van delante.
 */
import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, Copy, FileDown, Pencil, Plus, Trash2, Upload } from '../icons'
import { paintPlugin } from '../media/pluginpreview'
import { PLUGINS, valuesOf, visibleControls, type PluginDef, type PluginValue, type PluginValues } from '../model/plugins'
import { search as searchCatalog } from '../model/search'
import { removeMine, useMyLibrary } from '../myLibrary'
import { exportPlugin, installFiles, pluginJson, reportInstalled, syncPluginFolder } from '../plugin-files'
import { applyPlugin, needs, removePlugin } from '../plugins-apply'
import { notify, useStore } from '../store'
import { ALL, Catalog, filterChoices, groupNames } from './Catalog'
import { ModuleHeader } from './ModuleHeader'
import { PluginBuilder } from './PluginBuilder'
import { Control, Preview, usePhotos } from './PluginControls'
import { PluginInstall } from './PluginInstall'
import { Tile } from './Tile'
import { searchable } from '../i18n/lang'

const SAVED = 'plugin-values'

/** Los ajustes que dejó la persona en cada plugin, para que al volver estén igual. */
function savedValues(plugin: PluginDef): PluginValues {
  try {
    const all = JSON.parse(localStorage.getItem(SAVED) ?? '{}') as unknown
    const mine = typeof all === 'object' && all !== null ? (all as Record<string, unknown>)[plugin.id] : undefined
    return valuesOf(plugin, typeof mine === 'object' && mine !== null ? (mine as Record<string, unknown>) : {})
  } catch {
    // Un almacén estropeado no impide usar el plugin: vuelve a los de partida.
    return valuesOf(plugin)
  }
}

function saveValues(plugin: PluginDef, values: PluginValues): void {
  try {
    const all = JSON.parse(localStorage.getItem(SAVED) ?? '{}') as Record<string, unknown>
    localStorage.setItem(SAVED, JSON.stringify({ ...all, [plugin.id]: values }))
  } catch {
    // Sin sitio en el almacén: los ajustes valen hasta cerrar.
  }
}

/** Un plugin abierto: vista previa, ajustes, quitar y aplicar; compartirlo, copiarlo o editarlo. */
function PluginDetail({ plugin, own, onBack, onEdit }: { plugin: PluginDef; own: boolean; onBack: () => void; onEdit: () => void }) {
  const [values, setValues] = useState(() => savedValues(plugin))
  const photos = usePhotos()
  const selected = useStore((s) => s.selection.length)
  const [busy, setBusy] = useState(false)
  const set = (id: string, value: PluginValue) =>
    setValues((now) => {
      const next = valuesOf(plugin, { ...now, [id]: value })
      saveValues(plugin, next)
      return next
    })
  const need = needs(plugin, values)
  const where =
    need === 'capa'
      ? selected
        ? `Se aplica a ${selected === 1 ? 'la capa elegida' : `las ${selected} capas elegidas`}.`
        : 'Elige una capa en el timeline para aplicarlo.'
      : need === 'corte'
        ? 'Se pone en el corte del clip elegido (o en el más cercano al cursor).'
        : 'Se aplica a lo elegido o se pone en el cursor.'
  const apply = async () => {
    setBusy(true)
    try {
      if (await applyPlugin(plugin, values)) notify(`«${plugin.nombre}» aplicado.`, { kind: 'success' })
    } finally {
      setBusy(false)
    }
  }
  const copy = () => {
    void navigator.clipboard.writeText(pluginJson(plugin)).then(
      () => notify('Copiado como JSON: quien lo pegue en «Instalar» lo tendrá igual.', { kind: 'success' }),
      () => notify('No se pudo copiar al portapapeles.', { kind: 'error' }),
    )
  }
  const share = async () => {
    try {
      const name = await exportPlugin(plugin)
      if (name) notify(`Guardado ${name}: pásalo y se instala con doble clic (o desde «Plugins» → «Instalar»).`, { kind: 'success' })
    } catch (error) {
      notify(`No se pudo guardar el plugin: ${error instanceof Error ? error.message : String(error)}`, { kind: 'error' })
    }
  }
  return (
    <div className="plugin-detail">
      <div className="plugin-head">
        <button className="plugin-back" onClick={onBack} aria-label="Volver a los plugins" title="Volver">
          <ArrowLeft size={16} />
        </button>
        <div className="plugin-title">
          <h3>{plugin.nombre}</h3>
          <span>{[plugin.grupo, plugin.autor && `de ${plugin.autor}`, plugin.version && `v${plugin.version}`].filter(Boolean).join(' · ')}</span>
        </div>
      </div>
      <div className="plugin-tools">
        <button onClick={onEdit} title={own ? 'Editar este plugin' : 'Crear uno tuyo a partir de este'}>
          <Pencil size={13} /> {own ? 'Editar' : 'Copiar y editar'}
        </button>
        <button onClick={() => void share()} title="Lo guarda como .pcp: quien lo reciba lo instala con doble clic">
          <FileDown size={13} /> Exportar
        </button>
        <button onClick={copy} title="Copia su JSON para pegarlo en un chat o en «Instalar»" aria-label={`Copiar ${plugin.nombre} como JSON`}>
          <Copy size={13} />
        </button>
        {own && (
          <button
            onClick={() => {
              removeMine('plugins', plugin.id)
              notify(`«${plugin.nombre}» desinstalado.`)
              onBack()
            }}
            title="Desinstalar"
            aria-label={`Desinstalar ${plugin.nombre}`}
          >
            <Trash2 size={13} />
          </button>
        )}
      </div>
      <Preview plugin={plugin} values={values} photos={photos} />
      {plugin.descripcion && <p className="plugin-about">{plugin.descripcion}</p>}
      <div className="plugin-controls">
        {visibleControls(plugin, values).map((c) => (
          <Control key={c.id} plugin={plugin} control={c} values={values} set={set} photos={photos} />
        ))}
      </div>
      <div className="plugin-foot">
        <p>{where}</p>
        <div>
          <button onClick={() => removePlugin(plugin, values)} disabled={need === 'nada'} title={need === 'nada' ? 'Lo que pone queda como una capa: bórrala en el timeline' : 'Quita de lo elegido lo que pone este plugin'}>
            Quitar
          </button>
          <button className="primary" onClick={() => void apply()} disabled={busy || (need === 'capa' && !selected)}>
            Aplicar
          </button>
        </div>
      </div>
    </div>
  )
}

interface Entry {
  id: string
  name: string
  group: string
  plugin: PluginDef
  own: boolean
}

type View = { kind: 'list' } | { kind: 'open'; id: string } | { kind: 'create'; from?: PluginDef; own?: boolean } | { kind: 'install' }

/** Mientras se arrastra un .pcp o un .json sobre el módulo. */
const carriesFiles = (e: React.DragEvent) => e.dataTransfer.types.includes('Files')

export function PluginsPanel({ filter = '', onFilter }: { filter?: string; onFilter?: (value: string) => void }) {
  const mine = useMyLibrary((s) => s.plugins)
  const [view, setView] = useState<View>({ kind: 'list' })
  const [group, setGroup] = useState(ALL)
  const [dropping, setDropping] = useState(false)
  const photos = usePhotos()
  const entries: Entry[] = useMemo(
    () => [
      ...mine.map((plugin) => ({ id: plugin.id, name: plugin.nombre, group: plugin.grupo, plugin, own: true })),
      ...PLUGINS.map((plugin) => ({ id: plugin.id, name: plugin.nombre, group: plugin.grupo, plugin, own: false })),
    ],
    [mine],
  )
  // Al abrir el módulo se instalan los .pcp y .json nuevos de la carpeta «Plugins».
  useEffect(() => {
    void syncPluginFolder().then((done) => reportInstalled(done, ' desde la carpeta Plugins'))
  }, [])
  const drop = {
    onDragOver: (e: React.DragEvent) => {
      if (!carriesFiles(e)) return
      e.preventDefault()
      e.dataTransfer.dropEffect = 'copy'
      setDropping(true)
    },
    onDragLeave: (e: React.DragEvent) => {
      if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDropping(false)
    },
    onDrop: (e: React.DragEvent) => {
      if (!carriesFiles(e)) return
      e.preventDefault()
      e.stopPropagation()
      setDropping(false)
      void installFiles(Array.from(e.dataTransfer.files)).then((done) => reportInstalled(done))
    },
  }
  const back = () => setView({ kind: 'list' })
  const opened = view.kind === 'open' ? entries.find((e) => e.id === view.id) : undefined
  let body: React.ReactNode
  if (view.kind === 'create') {
    body = <PluginBuilder key={view.from?.id ?? 'nuevo'} from={view.from} own={view.own ?? false} onBack={back} onSaved={(id) => setView({ kind: 'open', id })} />
  } else if (view.kind === 'install') {
    body = <PluginInstall onBack={back} onOpen={(id) => setView({ kind: 'open', id })} />
  } else if (opened) {
    body = <PluginDetail key={opened.id} plugin={opened.plugin} own={opened.own} onBack={back} onEdit={() => setView({ kind: 'create', from: opened.plugin, own: opened.own })} />
  } else {
    const found = searchCatalog(entries, filter, (e) => searchable(e.name, e.group, e.plugin.descripcion)).items
    body = (
      <>
        <ModuleHeader
          title="Plugins"
          count={found.length}
          search={filter}
          onSearch={(value) => onFilter?.(value)}
          searchPlaceholder={`Buscar entre ${entries.length} plugins`}
          filterOptions={filterChoices(groupNames(entries))}
          filterValue={group}
          onFilter={setGroup}
          hint="Abre un plugin, cambia sus ajustes viendo la vista previa y pulsa «Aplicar». «Crear» hace uno tuyo sin escribir código; «Instalar» suma los que te pasen (un .pcp: doble clic o arrastrándolo aquí)."
        />
        <div className="plugin-cta">
          <button onClick={() => setView({ kind: 'create' })}>
            <Plus size={14} /> Crear
          </button>
          <button onClick={() => setView({ kind: 'install' })}>
            <Upload size={14} /> Instalar
          </button>
        </div>
        <Catalog
          kind="plugin"
          entries={found}
          chosen={group}
          onChosen={setGroup}
          resetKey={filter}
          render={(e) => (
            <Tile
              key={e.id}
              name={e.name}
              hint={e.plugin.descripcion}
              fav={['plugin', e.id]}
              loop
              onClick={() => setView({ kind: 'open', id: e.id })}
              paint={(g, seconds) => paintPlugin(g, g.canvas.width, g.canvas.height, seconds, e.plugin, valuesOf(e.plugin), photos)}
            />
          )}
        />
      </>
    )
  }
  return (
    <div className={`plugin-drop${dropping ? ' is-dropping' : ''}`} {...drop}>
      {body}
      {dropping && (
        <div className="plugin-drop-hint" aria-hidden>
          <Upload size={22} />
          Suelta el .pcp para instalar el plugin
        </div>
      )}
    </div>
  )
}
