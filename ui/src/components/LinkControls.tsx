/** Enlazar una capa con otra: seguirla o usarla como recorte. */
import { commands } from '../commands'
import { ADJUSTMENT } from '../model/fx'
import { byLink, wouldLoop } from '../model/links'
import type { Item } from '../model/connected'
import { shapeName } from '../model/shapes'
import { graphicKind } from '../model/graphics'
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
  const item = items.find((i) => i.id === id)
  if (!item || item.lane <= 0 || item.mediaId === ADJUSTMENT) return null
  const links = byLink(items)
  const others = items.filter((i) => i.id !== id && i.lane > 0 && i.mediaId !== ADJUSTMENT && !i.hidden)
  const following = item.follow && links.get(item.follow.link)
  const cutter = item.matte && links.get(item.matte.link)
  const drawn = others.filter((i) => i.title)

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
            <select value={cutter?.id ?? ''} onChange={(e) => commands.setMatte(id, e.target.value ? Number(e.target.value) : null, item.matte?.invert)}>
              <option value="">Nada</option>
              {drawn.map((i) => (
                <option key={i.id} value={i.id}>
                  {nameOf(i, media)}
                </option>
              ))}
            </select>
          </label>
          {cutter && (
            <label className="row switch">
              <span>Ver fuera de ella</span>
              <input type="checkbox" checked={Boolean(item.matte?.invert)} onChange={(e) => commands.setMatte(id, cutter.id, e.target.checked)} />
            </label>
          )}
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
