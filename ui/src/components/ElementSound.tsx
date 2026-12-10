/** El sonido de la pieza elegida: cambiarlo, quitarlo o escucharlo. */
import { Volume2 } from '../icons'
import { useEffect, useState } from 'react'
import { NOT_EFFECTS, soundFor } from '../model/elementsounds'
import { graphicKind } from '../model/graphics'
import { platform, type LibrarySound } from '../platform'
import { setElementSound, useStore } from '../store'

export function ElementSound({ id }: { id: number }) {
  const item = useStore((s) => s.items.find((i) => i.id === id))
  const attached = useStore((s) => (item?.link === undefined ? undefined : s.items.find((i) => i.sfxOf === item.link)))
  const media = useStore((s) => (attached ? s.media[attached.mediaId] : undefined))
  const [library, setLibrary] = useState<LibrarySound[]>([])
  useEffect(() => void platform.soundLibrary().then((found) => setLibrary(found.sounds.filter((s) => !NOT_EFFECTS.includes(s.group)))), [])
  const graphic = item?.title?.graphic
  if (!item || !graphic) return null
  const file = media?.info.name.replace(/\.[^.]+$/, '') ?? ''
  const current = library.find((s) => s.name === file)
  const usual = soundFor(graphic.kind, graphicKind(graphic.kind).group)
  const groups = [...new Set(library.map((s) => s.group))]

  return (
    <details className="perspective" open={Boolean(attached)}>
      <summary>Sonido</summary>
      <label className="row switch">
        <span>Suena</span>
        <select
          aria-label="Sonido de la pieza"
          value={attached ? (current ? `${current.group}/${current.name}` : 'otro') : ''}
          onChange={(e) => {
            const [group, ...name] = e.target.value.split('/')
            void setElementSound(id, e.target.value ? { group, name: name.join('/'), fallback: usual?.fallback ?? 'click' } : null)
          }}
        >
          <option value="">Sin sonido</option>
          {attached && !current && <option value="otro">{file || 'El de la pieza'}</option>}
          {groups.map((group) => (
            <optgroup key={group} label={group}>
              {library
                .filter((s) => s.group === group)
                .map((s) => (
                  <option key={s.path} value={`${s.group}/${s.name}`}>
                    {s.name}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
      </label>
      <div className="motion-buttons">
        {attached ? (
          <button className="secondary" disabled={!media?.info.previewUrl} onClick={() => void new Audio(media!.info.previewUrl!).play()}>
            <Volume2 size={14} /> Escuchar
          </button>
        ) : (
          usual && (
            <button className="secondary" onClick={() => void setElementSound(id, usual)}>
              <Volume2 size={14} /> Poner «{usual.name}»
            </button>
          )
        )}
        {attached && (
          <button className="secondary" onClick={() => void setElementSound(id, null)}>
            Quitar
          </button>
        )}
      </div>
    </details>
  )
}
