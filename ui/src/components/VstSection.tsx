import { useEffect, useState } from 'react'
import { ArrowUp, FolderPlus, RefreshCw, SlidersHorizontal, X } from '../icons'
import type { Clip } from '../model/timeline'
import { MAX_SLOTS, sameChain, type VstParam, type VstSlot } from '../model/vst'
import { platform, type VstList } from '../platform'
import { applyVst, dismiss, notify } from '../store'
import { Slider } from './Slider'

const failed = (e: unknown) => notify((e as Error).message, { kind: 'error' })

/** Los ajustes que ofrece un plugin, como deslizadores. El texto del valor lo escribe el propio plugin. */
function Params({ slot, onChange }: { slot: VstSlot; onChange: (id: number, value: number) => void }) {
  const [params, setParams] = useState<VstParam[] | null>(null)
  const [moving, setMoving] = useState<{ id: number; value: number } | null>(null)
  const key = JSON.stringify(slot)
  useEffect(() => {
    let alive = true
    platform.vstParams(JSON.parse(key) as VstSlot).then((found) => alive && setParams(found), failed)
    return () => {
      alive = false
    }
  }, [key])
  if (!params) return <p className="note">Leyendo los ajustes del plugin…</p>
  if (!params.length) return <p className="note">Este plugin no ofrece ajustes aquí: usa su ventana.</p>
  const release = () => {
    if (moving) onChange(moving.id, moving.value)
    setMoving(null)
  }
  return (
    <div className="vst-params">
      {params.map((p) => {
        const value = moving?.id === p.id ? moving.value : (slot.params?.[p.id] ?? p.value)
        if (p.steps === 1)
          return (
            <label className="row switch" key={p.id}>
              <span translate="no">{p.title}</span>
              <input type="checkbox" role="switch" checked={value > 0.5} onChange={(e) => onChange(p.id, e.target.checked ? 1 : 0)} />
            </label>
          )
        return (
          <div className="volume" key={p.id}>
            <label htmlFor={`vst-${p.id}`} translate="no">
              {p.title} <span>{moving?.id === p.id ? `${Math.round(value * 100)} %` : `${p.text} ${p.units}`.trim()}</span>
            </label>
            <Slider
              id={`vst-${p.id}`}
              min={0}
              max={1}
              step={p.steps > 1 ? 1 / p.steps : 0.005}
              value={value}
              onChange={(e) => setMoving({ id: p.id, value: Number(e.target.value) })}
              onPointerUp={release}
              onKeyUp={release}
              onBlur={release}
            />
          </div>
        )
      })}
    </div>
  )
}

/** Plugins VST3 del clip: se arma la cadena, se ajusta y se aplica de una vez sobre una copia del sonido. */
export function VstSection({ clip }: { clip: Clip }) {
  const applied = clip.vst?.chain ?? []
  const [draft, setDraft] = useState<VstSlot[]>(applied)
  const [list, setList] = useState<VstList | null>(null)
  const [open, setOpen] = useState<number | null>(null)
  const [busy, setBusy] = useState<'' | 'apply' | 'window' | 'search'>('')

  useEffect(() => {
    let alive = true
    platform.vstList().then((found) => alive && setList(found), failed)
    return () => {
      alive = false
    }
  }, [])

  const change = (at: number, slot: VstSlot) => setDraft((chain) => chain.map((s, i) => (i === at ? slot : s)))
  const during = async (what: 'apply' | 'window' | 'search', work: () => Promise<void>) => {
    setBusy(what)
    try {
      await work()
    } catch (e) {
      failed(e)
    } finally {
      setBusy('')
    }
  }
  const window = (at: number) =>
    during('window', async () => {
      notify('Se abre la ventana del plugin. Al cerrarla se guardan sus ajustes.', { kind: 'busy', key: 'vst-window' })
      try {
        const result = await platform.vstEdit(draft[at])
        if (!result.window) return notify('Este plugin no tiene ventana propia: usa sus ajustes de aquí.')
        const { state: _, params: __, ...slot } = draft[at]
        change(at, { ...slot, ...(result.state ? { state: result.state } : {}), ...(Object.keys(result.changed).length ? { params: result.changed } : {}) })
      } finally {
        dismiss('vst-window')
      }
    })

  if (!list) return <p className="note">Buscando plugins en este equipo…</p>
  if (!list.available) return <p className="note">Los plugins VST solo funcionan en la aplicación de Windows.</p>

  return (
    <div className="section-body vst">
      {draft.map((slot, at) => (
        <div className="vst-slot" key={`${at}-${slot.id}`}>
          <div className="vst-head">
            <span translate="no" title={slot.path}>
              {slot.name}
            </span>
            <button aria-pressed={open === at} onClick={() => setOpen(open === at ? null : at)} title="Ajustes" aria-label={`Ajustes de ${slot.name}`}>
              <SlidersHorizontal size={13} />
            </button>
            {at > 0 && (
              <button
                onClick={() => {
                  setDraft((chain) => chain.map((s, i) => (i === at - 1 ? chain[at] : i === at ? chain[at - 1] : s)))
                  setOpen(null)
                }}
                title="Antes en la cadena"
                aria-label={`Subir ${slot.name}`}
              >
                <ArrowUp size={13} />
              </button>
            )}
            <button
              onClick={() => {
                setDraft((chain) => chain.filter((_, i) => i !== at))
                setOpen(null)
              }}
              title="Quitar de la cadena"
              aria-label={`Quitar ${slot.name}`}
            >
              <X size={13} />
            </button>
          </div>
          {open === at && (
            <>
              <button className="toggle" disabled={busy !== ''} onClick={() => void window(at)}>
                {busy === 'window' ? 'Esperando a que la cierres…' : 'Abrir su ventana'}
              </button>
              <Params slot={slot} onChange={(id, value) => change(at, { ...slot, params: { ...slot.params, [id]: value } })} />
            </>
          )}
        </div>
      ))}

      {draft.length < MAX_SLOTS && list.plugins.length > 0 && (
        <select
          value=""
          aria-label="Añadir plugin"
          onChange={(e) => {
            const plugin = list.plugins.find((p) => `${p.path}|${p.id}` === e.target.value)
            if (plugin) setDraft((chain) => [...chain, { path: plugin.path, id: plugin.id, name: plugin.name }])
          }}
        >
          <option value="" disabled>
            Añadir plugin…
          </option>
          {list.plugins.map((p) => (
            <option key={`${p.path}|${p.id}`} value={`${p.path}|${p.id}`} translate="no">
              {p.vendor ? `${p.name} · ${p.vendor}` : p.name}
            </option>
          ))}
        </select>
      )}
      {!list.plugins.length && <p className="note">No hay efectos VST3 en este equipo. Instala alguno o añade la carpeta donde los tengas.</p>}

      {(draft.length > 0 || clip.vst) && (
        <button
          className="secondary"
          disabled={busy !== '' || sameChain(draft, applied)}
          onClick={() => void during('apply', async () => void (await applyVst(draft)))}
        >
          {busy === 'apply' ? 'Aplicando…' : 'Aplicar'}
        </button>
      )}
      {clip.vst && (
        <button className="link" onClick={() => void during('apply', async () => void (await applyVst([])))}>
          Quitar los plugins
        </button>
      )}
      {!clip.vst && draft.length > 0 && <p className="note">Pulsa Aplicar para oírlo. Se crea una copia; el original no se toca.</p>}

      <div className="card-pair">
        <button className="toggle" disabled={busy !== ''} onClick={() => void during('search', async () => setList(await platform.vstFolder()))}>
          <FolderPlus size={13} aria-hidden /> Carpeta
        </button>
        <button className="toggle" disabled={busy !== ''} onClick={() => void during('search', async () => setList(await platform.vstList(true)))}>
          <RefreshCw size={13} aria-hidden /> {busy === 'search' ? 'Buscando…' : 'Buscar'}
        </button>
      </div>
      {list.folders.map((folder) => (
        <div className="vst-head folder" key={folder}>
          <span translate="no" title={folder}>
            {folder}
          </span>
          <button onClick={() => void during('search', async () => setList(await platform.vstFolder(folder)))} title="Dejar de buscar aquí" aria-label={`Quitar la carpeta ${folder}`}>
            <X size={13} />
          </button>
        </div>
      ))}
      {list.failed.length > 0 && <p className="note">{`No se pudieron abrir: ${list.failed.join(', ')}.`}</p>}
    </div>
  )
}
