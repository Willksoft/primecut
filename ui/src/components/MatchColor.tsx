/** Igualar el color de lo elegido al de otro clip del timeline. */
import { matchColorTo, useStore } from '../store'

export function MatchColor({ ids }: { ids: Set<number> }) {
  const clips = useStore((s) => s.clips)
  const items = useStore((s) => s.items)
  const media = useStore((s) => s.media)
  const others = [...clips, ...items].filter((c) => !ids.has(c.id) && !c.title && media[c.mediaId]?.asset && !media[c.mediaId].info.audioOnly && !media[c.mediaId].info.name.startsWith('Base '))
  if (!others.length) return null
  return (
    <label className="row switch">
      <span>Igualar color con</span>
      <select value="" onChange={(e) => void matchColorTo(ids, Number(e.target.value))}>
        <option value="" disabled>
          Elegir clip…
        </option>
        {others.map((c, i) => (
          <option key={c.id} value={c.id}>
            {i + 1}. {media[c.mediaId].info.name}
          </option>
        ))}
      </select>
    </label>
  )
}
