/**
 * La entrada, la salida y el bucle de un texto (o de una forma o pieza, que los hacen como un bloque):
 * se eligen aquí mismo, se cambia por qué trozos van y en qué orden, y se pueden decir con números
 * (animadores) para cambiar cada uno.
 */
import { Pencil, X } from 'lucide-react'
import { commands } from '../commands'
import { expressLoop, expressMotion } from '../model/animexpress'
import { ANIMATION_TIME, KINDS, LOOPS, loopOf, motionId, motionOf, ORDERS, ordersOf, UNITS, type Order, type Unit } from '../model/anim'
import type { Clip } from '../model/timeline'
import { beginChange, useStore } from '../store'
import { Slider } from './Slider'

type Kind = 'animIn' | 'animOut' | 'animLoop'
const KINDS_OF_TIME: [Kind, string][] = [
  ['animIn', 'Entrada'],
  ['animOut', 'Salida'],
  ['animLoop', 'Bucle'],
]

const groups = [...new Set(KINDS.map((k) => k.group))]
const loopGroups = (block: boolean) => LOOPS.filter((l) => !block || l.unit === 'all')

/** Una de las tres: elegirla, cambiar sus trozos y su orden, quitarla o pasarla a animadores. */
function Pick({ clip, kind, label, block }: { clip: Clip; kind: Kind; label: string; block: boolean }) {
  const title = clip.title!
  const id = title[kind]
  const motion = kind === 'animLoop' ? undefined : motionOf(id)
  const loop = kind === 'animLoop' ? loopOf(id) : undefined
  const [effect, unit, order] = motion ? (motion.id.split('|') as [string, Unit, Order]) : ['', 'char' as Unit, 'forward' as Order]
  // En una forma o una pieza solo hay bloque: no hay letras, palabras ni líneas.
  const shownUnit: Unit = block ? 'all' : unit
  const expressed = kind === 'animLoop' ? expressLoop(id) : expressMotion(id, kind === 'animIn' ? 'in' : 'out')
  const known = KINDS.some((k) => k.id === effect)

  return (
    <div className="timing" role="group" aria-label={label}>
      <label className="row switch">
        <span>{label}</span>
        {kind === 'animLoop' ? (
          <select value={loop?.id ?? ''} aria-label={`Elegir el ${label.toLowerCase()}`} onChange={(e) => commands.setAnimation(kind, e.target.value || undefined, clip.id)}>
            <option value="">Sin animación</option>
            {loopGroups(block).map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        ) : (
          <select
            value={motion ? effect : ''}
            aria-label={`Elegir la ${label.toLowerCase()}`}
            onChange={(e) => commands.setAnimation(kind, e.target.value ? motionId(e.target.value, shownUnit, order) : undefined, clip.id)}
          >
            <option value="">Sin animación</option>
            {motion && !known && <option value={effect}>{motion.name}</option>}
            {groups.map((group) => (
              <optgroup key={group} label={group}>
                {KINDS.filter((k) => k.group === group).map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        )}
        {id && (
          <button className="icon" onClick={() => commands.setAnimation(kind, undefined, clip.id)} aria-label={`Quitar la animación de ${label.toLowerCase()}`} title="Quitar">
            <X size={12} />
          </button>
        )}
      </label>
      {motion && !block && (
        <div className="pickers">
          <select value={unit} aria-label={`${label}: qué entra cada vez`} onChange={(e) => commands.setAnimation(kind, motionId(effect, e.target.value as Unit, order), clip.id)}>
            {UNITS.map(([u, name]) => (
              <option key={u} value={u}>
                {name}
              </option>
            ))}
          </select>
          <select
            value={ordersOf(unit).includes(order) ? order : 'forward'}
            disabled={unit === 'all'}
            aria-label={`${label}: en qué orden`}
            onChange={(e) => commands.setAnimation(kind, motionId(effect, unit, e.target.value as Order), clip.id)}
          >
            {ORDERS.filter(([o]) => ordersOf(unit).includes(o) || unit === 'all').map(([o, name]) => (
              <option key={o} value={o}>
                {name}
              </option>
            ))}
          </select>
        </div>
      )}
      {id && (
        <button
          className="secondary"
          disabled={!expressed}
          onClick={() => commands.expandAnimation(clip.id, kind)}
          title={expressed ? 'La convierte en un animador con todos sus números' : 'Esta usa una fórmula propia: solo se pueden cambiar sus trozos, su orden y lo que dura'}
        >
          <Pencil size={13} /> {expressed ? 'Editar sus números' : 'Fórmula propia: sin números sueltos'}
        </button>
      )}
    </div>
  )
}

export function TextTiming({ clip, block = false }: { clip: Clip; block?: boolean }) {
  const title = clip.title!
  // Si alguna animación depende del tiempo de entrada o salida, la duración también cuenta.
  const timed = Boolean(title.animIn || title.animOut || title.animators?.some((a) => a.when))
  let finish: (() => void) | null = null
  const ids = new Set([clip.id])
  return (
    <div className="section-body text-timing">
      <h3 className="panel-title">{block ? 'Entrada, salida y bucle del bloque' : 'Entrada, salida y bucle del texto'}</h3>
      {block && <p className="note">Una forma o una pieza no tiene letras: entra, sale y se repite entera.</p>}
      {KINDS_OF_TIME.map(([kind, label]) => (
        <Pick key={kind} clip={clip} kind={kind} label={label} block={block} />
      ))}
      {timed && (
        <div className="row">
          <label htmlFor="title-anim-time">Duración de entrada y salida</label>
          <Slider
            id="title-anim-time"
            min={0.2}
            max={3}
            step={0.1}
            value={title.animTime ?? ANIMATION_TIME}
            onChange={(e) => {
              finish ??= beginChange()
              commands.setAnimationTime(ids, Number(e.target.value))
            }}
            onPointerUp={() => (finish?.(), (finish = null))}
            onKeyUp={() => (finish?.(), (finish = null))}
            onBlur={() => (finish?.(), (finish = null))}
          />
          <output htmlFor="title-anim-time">{(title.animTime ?? ANIMATION_TIME).toFixed(1)} s</output>
        </div>
      )}
      <button className="toggle" onClick={() => useStore.setState(block ? { section: 'animations' } : { section: 'text', textTab: 'animations' })}>
        {block ? 'Ver todas en el módulo «Animaciones»' : 'Ver miles más en el módulo «Texto»'}
      </button>
    </div>
  )
}
