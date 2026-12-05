import { useEffect, useState } from 'react'
import { replaceFontEverywhere } from '../commands'
import { missingSystemFonts, similarSystemFont, systemFonts, type InstalledFont } from '../media/systemfonts'
import { notify, projectData, useStore } from '../store'
import { FontPicker } from './FontPicker'
import { Sheet } from './Sheet'

/**
 * Un proyecto puede traer una letra instalada en otro equipo. Se avisa con su nombre y aquí se
 * elige otra para todas las capas que la usan; si no se cambia, el proyecto conserva su nombre.
 */
export function MissingFontsDialog() {
  const [installed, setInstalled] = useState<InstalledFont[]>([])
  const [picks, setPicks] = useState<Record<string, string>>({})
  const close = () => useStore.setState({ dialog: null })

  useEffect(() => {
    let gone = false
    void systemFonts().then((list) => {
      if (gone) return
      setInstalled(list)
      const suggested = Object.fromEntries(
        missingSystemFonts(projectData(), list).map((name) => {
          const near = similarSystemFont(name, list)[0] ?? list.find((f) => f.weights.includes(400))?.name ?? list[0]?.name ?? ''
          return [name, near ? `sys:${near}` : '']
        }),
      )
      setPicks(suggested)
    })
    return () => {
      gone = true
    }
  }, [])

  const missing = missingSystemFonts(projectData(), installed)
  const chosen = (name: string) => picks[name] || (similarSystemFont(name, installed)[0] ? `sys:${similarSystemFont(name, installed)[0]}` : '')
  const ready = missing.length > 0 && missing.every((name) => chosen(name).replace(/^sys:/, '').trim().length > 0)

  return (
    <Sheet
      title="Letras que faltan"
      action="Cambiar"
      disabled={!ready}
      onSubmit={() => {
        let layers = 0
        for (const name of missing) layers += replaceFontEverywhere(`sys:${name}`, chosen(name))
        notify(
          missing.length
            ? `Letra cambiada en ${layers} ${layers === 1 ? 'capa' : 'capas'}. Si el proyecto estaba guardado, el nombre original se conserva hasta que lo guardes.`
            : 'Este equipo ya tiene todas las letras del proyecto.',
          { kind: 'success' },
        )
        close()
      }}
    >
      {missing.length ? (
        <>
          <p className="note">
            Estas letras instaladas en el equipo original no están aquí. Elige con cuál se ven; se cambian en todas las capas que
            las usan. Si no cambias nada, el proyecto conserva sus nombres.
          </p>
          <div className="fields">
            {missing.map((name) => (
              <div key={name}>
                <label>{name}</label>
                <FontPicker value={chosen(name)} onPick={(font) => setPicks((all) => ({ ...all, [name]: font }))} />
              </div>
            ))}
          </div>
        </>
      ) : (
        <p className="note">Este equipo ya tiene todas las letras del proyecto.</p>
      )}
    </Sheet>
  )
}
