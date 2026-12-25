/** Enlazar una capa con otra: seguirla o usarla como recorte. */
import { commands } from '../commands'
import { ADJUSTMENT } from '../model/fx'
import { byLink, wouldLoop } from '../model/links'
import type { Item } from '../model/connected'
import { shapeName } from '../model/shapes'
import { graphicKind } from '../model/graphics'
import { validFor } from '../model/cutout'
import { useStore } from '../store'

/** Cómo se llama una capa en una lista. */
function nameOf(item: Item, media: ReturnType<typeof useStore.getState>['media']): string {
  const t = item.title
  const own = item.name ?? (t?.graphic ? graphicKind(t.graphic.kind).name : t?.shape ? shapeName(t.shape.kind) : (t?.text.replace(/\s+/g, ' ') ?? media[item.mediaId]?.info.name))
  return `${(own || 'Capa').slice(0, 34)} · ${item.at.toFixed(1)} s`
}

export function LinkControls({ id }: { id: number }) {
  const items = useStore((s) => s.items)
  const media = useStore((s) => s.media)
  const clips = useStore((s) => s.clips)
  const item = items.find((i) => i.id === id)
  if (!item || item.lane <= 0 || item.mediaId === ADJUSTMENT) return null
  const links = byLink(items)
  const others = items.filter((i) => i.id !== id && i.lane > 0 && i.mediaId !== ADJUSTMENT && !i.hidden)
  const following = item.follow && links.get(item.follow.link)
  const cutter = item.matte && links.get(item.matte.link)
  const drawn = others.filter((i) => i.title)
  // Detrás de la persona: solo hay a quién si algún video de abajo tiene su fondo analizado.
  const cutters = items.filter((i) => i.id !== id && i.lane > 0 && !i.title && validFor(i.cutout, i.mediaId))
  const anyCutout = clips.some((c) => validFor(c.cutout, c.mediaId)) || cutters.length > 0 || Boolean(item.behind)
  const behind = item.behind ? (item.behind.link === undefined ? 'all' : String(links.get(item.behind.link)?.id ?? 'all')) : ''

  return (
    <div className="link-controls">
      <label className="row switch">
        <span>Seguir a</span>
        <select value={following?.id ?? ''} onChange={(e) => commands.setFollow(id, e.target.value ? Number(e.target.value) : null)}>
          <option value="">Nada</option>
          {others
            .filter((i) => i.id === following?.id || !wouldLoop(item, i, links))
            .map((i) => (
              <option key={i.id} value={i.id}>
                {nameOf(i, media)}
              </option>
            ))}
        </select>
      </label>
      {item.title && (
        <>
          <label className="row switch">
            <span>Recortar con</span>
            <select value={cutter?.id ?? ''} onChange={(e) => commands.setMatte(id, e.target.value ? Number(e.target.value) : null, item.matte?.invert, { mode: item.matte?.mode, luma: item.matte?.luma })}>
              <option value="">Nada</option>
              {drawn.map((i) => (
                <option key={i.id} value={i.id}>
                  {nameOf(i, media)}
                </option>
              ))}
            </select>
          </label>
          {cutter && (
            <>
              <label className="row switch">
                <span>Cómo</span>
                <select
                  value={item.matte?.mode ?? (item.matte?.invert ? 'fuera' : 'dentro')}
                  title="Como «Unir trazados»: recortar dentro o fuera de ella, sumar su silueta o dejar solo lo que no coincide"
                  onChange={(e) => {
                    const how = e.target.value
                    const mode = how === 'unir' || how === 'excluir' ? how : undefined
                    commands.setMatte(id, cutter.id, how === 'fuera', { mode, luma: item.matte?.luma })
                  }}
                >
                  <option value="dentro">Dentro de ella</option>
                  <option value="fuera">Fuera de ella</option>
                  <option value="unir">Unir</option>
                  <option value="excluir">Excluir</option>
                </select>
              </label>
              <label className="row switch" title="Lo claro de la otra capa deja ver esta; lo oscuro la tapa (un degradado la funde)">
                <span>Por luminosidad</span>
                <input type="checkbox" role="switch" checked={Boolean(item.matte?.luma)} onChange={(e) => commands.setMatte(id, cutter.id, item.matte?.invert, { mode: item.matte?.mode, luma: e.target.checked })} />
              </label>
            </>
          )}
        </>
      )}
      {!item.cam && (
        <>
          <label className="row switch">
            <span>Detrás de</span>
            <select
              value={behind}
              disabled={!anyCutout}
              title={anyCutout ? undefined : 'Primero quita el fondo a la persona: clic derecho sobre su video, «Quitar fondo…».'}
              onChange={(e) => commands.setBehind(id, e.target.value === '' ? null : e.target.value === 'all' ? 'all' : Number(e.target.value))}
            >
              <option value="">Nada</option>
              <option value="all">La persona de abajo</option>
              {cutters.map((i) => (
                <option key={i.id} value={i.id}>
                  {nameOf(i, media)}
                </option>
              ))}
            </select>
          </label>
          {!anyCutout && <p className="note">Para pasar por detrás de una persona, primero quítale el fondo a su video (clic derecho, «Quitar fondo…»).</p>}
          {item.behind && <p className="note">Esta capa se ve por detrás de la persona recortada: el texto pasa detrás de ella.</p>}
        </>
      )}
      {(following || cutter) && (
        <p className="note">
          {following && 'Se mueve, crece y gira con la capa que sigue. '}
          {cutter && 'La capa de recorte deja de verse sola: solo marca dónde se ve esta.'}
        </p>
      )}
    </div>
  )
}
