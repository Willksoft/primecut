/** Crear un motion graphics completo sin saber de capas: escenas, textos y listo. */
import { ArrowDown, ArrowUp, Copy, Plus, X } from 'lucide-react'
import { useState } from 'react'
import { drawGraphic } from '../media/graphics'
import { graphicClock, graphicTitle } from '../model/graphics'
import { kitKind, KIT_GROUPS } from '../model/kit'
import { buildBoard, naturalSeconds, SCENE_KINDS, sceneOf, STARTS, THEMES, TRANSITION_CHOICES, type Backdrop, type Board, type Scene } from '../model/storyboard'
import { applyMotion, libraryPhotos } from '../store'
import { Sheet } from './Sheet'
import { Tile } from './Tile'

const SIDE = 128
const BACKS: [Backdrop, string][] = [['claro', 'Claro con manchas'], ['noche', 'Noche con resplandor'], ['matriz', 'Matriz de puntos'], ['color', 'De color'], ['ninguno', 'Sin fondo (sobre tu video)']]
const KEY = 'motion-board'

function saved(): Board | null {
  try {
    const board = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Board | null
    return board && Array.isArray(board.scenes) ? { ...board, scenes: board.scenes.filter((s) => kitKind(s.kind)) } : null
  } catch {
    return null
  }
}

/** Cómo se ve una escena, en movimiento. */
function Preview({ scene, theme, onClick, name }: { scene: Scene; theme: string; onClick: () => void; name: string }) {
  const style = THEMES.find((t) => t.id === theme) ?? THEMES[0]
  const light = scene.backdrop === 'claro'
  return (
    <Tile
      key={`${scene.kind}-${theme}-${scene.backdrop}`}
      name={name}
      loop
      onClick={onClick}
      paint={(g, time) => {
        g.fillStyle = light ? '#f4f5f0' : '#101216'
        g.fillRect(0, 0, SIDE, SIDE)
        const base = graphicTitle(scene.kind)
        const title = {
          ...base,
          text: scene.text,
          x: 0.5,
          y: 0.5,
          graphic: {
            ...base.graphic!,
            colors: [light ? style.deep : style.accent, light && scene.kind.startsWith('tx-') ? style.ink : '#ffffff', '#111312'],
            ...(scene.second !== undefined ? { second: scene.second } : {}),
            ...(scene.value !== undefined ? { value: scene.value } : {}),
            size: scene.kind.startsWith('sc-') ? 1 : (kitKind(scene.kind)?.zoom ?? 0.8),
          },
        }
        drawGraphic(g, title, { width: SIDE, height: SIDE }, graphicClock(title, time % (naturalSeconds(scene) + 0.4)))
      }}
    />
  )
}

export function MotionBuilder() {
  const [board, setBoard] = useState<Board | null>(saved)
  const [open, setOpen] = useState(-1)
  const [adding, setAdding] = useState(false)
  const [group, setGroup] = useState('Pantallas')

  const change = (next: Board | null) => {
    setBoard(next)
    try {
      if (next) localStorage.setItem(KEY, JSON.stringify(next))
      else localStorage.removeItem(KEY)
    } catch {
      // Sin sitio para guardarlo: se pierde al cerrar la ventana, nada más.
    }
  }
  const scenes = board?.scenes ?? []
  const set = (part: Partial<Board>) => board && change({ ...board, ...part })
  const edit = (i: number, part: Partial<Scene>) => set({ scenes: scenes.map((s, n) => (n === i ? { ...s, ...part } : s)) })
  const move = (i: number, by: number) => {
    const list = [...scenes]
    const [one] = list.splice(i, 1)
    list.splice(i + by, 0, one)
    set({ scenes: list })
    setOpen(open === i ? i + by : -1)
  }
  const total = scenes.reduce((sum, s) => sum + (s.seconds || naturalSeconds(s) * ({ rapido: 0.8, normal: 1, calmado: 1.25 })[board!.pace]), 0)

  const pick = (label: string, value: string, options: [string, string][], apply: (v: string) => void) => (
    <label className="row switch">
      <span>{label}</span>
      <select value={value} onChange={(e) => apply(e.target.value)}>
        {options.map(([id, name]) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </select>
    </label>
  )

  return (
    <Sheet
      title="Crear un motion graphics"
      action="Crear video"
      wide
      disabled={!scenes.length}
      aside={board && scenes.length ? `${scenes.length} escenas · unos ${Math.round(total)} s` : undefined}
      onSubmit={() => {
        if (!board) return
        const plan = buildBoard(board, libraryPhotos())
        document.querySelector('dialog')?.close()
        void applyMotion(plan)
      }}
    >
      {!board ? (
        <>
          <p className="note">¿Qué quieres hacer? Después cambias los textos, el orden y los colores.</p>
          <div className="motion-starts">
            {STARTS.map((s) => (
              <button key={s.id} type="button" className="motion-start" onClick={() => change(s.board())}>
                <strong>{s.name}</strong>
                <span>{s.note}</span>
              </button>
            ))}
          </div>
        </>
      ) : (
        <div className="builder">
          <div className="builder-look">
            {pick('Formato', board.ratio, [['16:9', 'Horizontal 16:9'], ['9:16', 'Vertical 9:16']], (v) => set({ ratio: v as Board['ratio'] }))}
            {pick('Colores', board.theme, THEMES.map((t) => [t.id, t.name]), (v) => set({ theme: v }))}
            {pick('Ritmo', board.pace, [['rapido', 'Rápido'], ['normal', 'Normal'], ['calmado', 'Calmado']], (v) => set({ pace: v as Board['pace'] }))}
            {pick('Cambio de escena', board.change, TRANSITION_CHOICES, (v) => set({ change: v }))}
            {pick('Música', board.music, [['', 'Sin música'], ['ad', 'De anuncio'], ['agent', 'Tranquila'], ['words', 'De palabras']], (v) => set({ music: v as Board['music'] }))}
            <label className="row switch">
              <span>Sonidos en cada movimiento</span>
              <input type="checkbox" role="switch" checked={board.sounds} onChange={() => set({ sounds: !board.sounds })} />
            </label>
            <p className="note">Las escenas con fotos usan las de tu biblioteca, en su orden.</p>
            <button type="button" className="secondary" onClick={() => (change(null), setOpen(-1))}>
              Empezar otro
            </button>
          </div>

          <div className="builder-scenes">
            {scenes.map((scene, i) => {
              const kit = kitKind(scene.kind)!
              return (
                <div key={i} className="scene" data-open={open === i || undefined}>
                  <div className="scene-head">
                    <Preview scene={scene} theme={board.theme} name="" onClick={() => setOpen(open === i ? -1 : i)} />
                    <button type="button" className="scene-name" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}>
                      <strong>
                        {i + 1}. {kit.name}
                      </strong>
                      <span>{[scene.text.split('\n')[0], `${(scene.seconds || naturalSeconds(scene)).toFixed(1)} s`].filter(Boolean).join(' · ')}</span>
                    </button>
                    <button type="button" className="icon" aria-label="Subir" disabled={i === 0} onClick={() => move(i, -1)}>
                      <ArrowUp size={14} />
                    </button>
                    <button type="button" className="icon" aria-label="Bajar" disabled={i === scenes.length - 1} onClick={() => move(i, 1)}>
                      <ArrowDown size={14} />
                    </button>
                    <button type="button" className="icon" aria-label="Duplicar" onClick={() => set({ scenes: [...scenes.slice(0, i + 1), { ...scene }, ...scenes.slice(i + 1)] })}>
                      <Copy size={14} />
                    </button>
                    <button type="button" className="icon" aria-label="Quitar" onClick={() => (set({ scenes: scenes.filter((_, n) => n !== i) }), setOpen(-1))}>
                      <X size={14} />
                    </button>
                  </div>
                  {open === i && (
                    <div className="scene-edit">
                      {(kit.text !== '' || scene.kind === 'sc-app' || scene.kind === 'mf-shapes') && (
                        <textarea rows={Math.min(6, Math.max(2, scene.text.split('\n').length))} value={scene.text} aria-label="Textos de la escena" onChange={(e) => edit(i, { text: e.target.value })} />
                      )}
                      {kit.hint && (
                        <>
                          <span className="label">{kit.hint}</span>
                          <textarea rows={Math.min(6, Math.max(2, (scene.second ?? '').split('\n').length))} value={scene.second ?? ''} aria-label={kit.hint} onChange={(e) => edit(i, { second: e.target.value })} />
                        </>
                      )}
                      {kit.value !== undefined && (
                        <label className="row switch">
                          <span>{kit.valueName ?? 'Número'}</span>
                          <input type="number" value={scene.value ?? 0} onChange={(e) => edit(i, { value: Number(e.target.value) })} />
                        </label>
                      )}
                      {pick('Fondo', scene.backdrop, BACKS, (v) => edit(i, { backdrop: v as Backdrop }))}
                      <label className="row switch">
                        <span>Segundos (0 = los suyos)</span>
                        <input type="number" min={0} max={30} step={0.5} value={scene.seconds} onChange={(e) => edit(i, { seconds: Math.max(0, Number(e.target.value)) })} />
                      </label>
                    </div>
                  )}
                </div>
              )
            })}
            <button type="button" className="secondary" onClick={() => setAdding(!adding)} aria-expanded={adding}>
              <Plus size={14} /> {adding ? 'Cerrar la lista' : 'Añadir escena'}
            </button>
            {adding && (
              <>
                <div className="chips tight" role="group" aria-label="Tipo de escena">
                  {KIT_GROUPS.filter((g) => SCENE_KINDS.some((k) => k.group === g)).map((g) => (
                    <button type="button" key={g} className="chip" aria-pressed={group === g} onClick={() => setGroup(g)}>
                      {g}
                    </button>
                  ))}
                </div>
                <div className="fx-grid">
                  {SCENE_KINDS.filter((k) => k.group === group).map((k) => (
                    <Preview
                      key={k.kind}
                      scene={sceneOf(k.kind)}
                      theme={board.theme}
                      name={k.name}
                      onClick={() => {
                        set({ scenes: [...scenes, sceneOf(k.kind)] })
                        setOpen(scenes.length)
                        setAdding(false)
                      }}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </Sheet>
  )
}
