/** La ayuda: temas por categorías, con buscador y los atajos a mano. */
import { Search } from '../icons'
import { useState } from 'react'
import { HELP } from '../model/help'
import { searchable } from '../i18n/lang'

const plain = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
const ALL = 'Todas'

export function Help() {
  const [search, setSearch] = useState('')
  const [chosen, setChosen] = useState(ALL)
  const words = plain(search).split(/\s+/).filter(Boolean)
  // Buscando se mira en todas las categorías.
  const category = words.length ? ALL : chosen
  const groups = HELP.filter((group) => category === ALL || group.name === category)
    .map((group) => ({
      ...group,
      topics: group.topics.filter((t) => {
        const text = plain(searchable(group.name, t.title, t.about, ...t.steps, ...(t.tips ?? [])))
        return words.every((w) => text.includes(w))
      }),
    }))
    .filter((group) => group.topics.length)

  return (
    <div className="help-topics">
      <label className="help-search">
        <Search size={14} aria-hidden />
        <input type="search" placeholder="Buscar en la ayuda" aria-label="Buscar en la ayuda" value={search} onChange={(e) => setSearch(e.target.value)} />
      </label>
      <div className="help-categories" role="group" aria-label="Categorías">
        {[ALL, ...HELP.map((g) => g.name)].map((name) => (
          <button
            key={name}
            className="chip"
            aria-pressed={category === name}
            onClick={() => {
              setChosen(name)
              setSearch('')
            }}
          >
            {name}
          </button>
        ))}
      </div>
      {!groups.length && <p className="note">No hay ningún tema con esas palabras. Prueba con otra.</p>}
      {groups.map((group) => (
        <section key={group.name}>
          <h3>{group.name}</h3>
          {group.topics.map((topic) => (
            <details key={`${topic.title}-${words.length > 0}`} open={words.length > 0}>
              <summary>{topic.title}</summary>
              {topic.about && <p>{topic.about}</p>}
              <ol>
                {topic.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
              {topic.tips && (
                <ul>
                  {topic.tips.map((tip) => (
                    <li key={tip}>{tip}</li>
                  ))}
                </ul>
              )}
            </details>
          ))}
        </section>
      ))}
    </div>
  )
}
