import { commands } from '../commands'
import { FILTERS } from '../model/fx'

/** El remate del LUT puesto: cálido, mate, luces doradas… */
export function LutFinish({ id }: { id: string }) {
  const base = id.split('+')[0]
  const options = FILTERS.filter((f) => f.id.startsWith(`${base}+`))
  if (!options.length) return null
  return (
    <label className="row switch">
      <span>Remate</span>
      <select value={id} onChange={(e) => commands.setFilter(e.target.value)}>
        <option value={base}>Sin remate</option>
        {options.map((f) => (
          <option key={f.id} value={f.id}>
            {f.name.split(' · ')[1]}
          </option>
        ))}
      </select>
    </label>
  )
}
