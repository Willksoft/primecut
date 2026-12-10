/**
 * El editor de texto sencillo: las tarjetas de Texto (reproducirlo y, debajo, escribir, letra, tamaño y color; se ve
 * en el visor), Animación, Tipografía y Apariencia, con controles
 * visuales, sin fotogramas clave. Cambia lo mismo que el editor de siempre («Avanzado», que sigue ahí con sus
 * fotogramas clave y todas sus propiedades): lo que se toca aquí se ve allí y al revés.
 */
import { ArrowDown, ArrowDownLeft, ArrowDownRight, ArrowLeft, ArrowRight, ArrowUp, ArrowUpLeft, ArrowUpRight, Blend, Circle, HalfCircle, Motion, Pencil, Type } from '../icons'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { commands } from '../commands'
import { expressLoop, expressMotion } from '../model/animexpress'
import { ANIMATION_TIME, emphasisWindow, KINDS, LOOPS, loopOf, motionId, motionOf, ORDERS, ordersOf, UNITS, type Order, type Unit } from '../model/anim'
import { BLENDS } from '../model/blend'
import { CURVE_GROUPS, CURVES, curveById, sampleCurve } from '../model/curves'
import { defaultStagger, directionsOf, ORIGINS, originOf, usesCurve, withTune, type Origin, type Tune, type TuneSlot } from '../model/animtune'
import { FX_START, hasLayerFx, type LayerFx } from '../model/layerfx'
import type { Clip } from '../model/timeline'
import type { Title } from '../model/title'
import { touchedOf } from '../model/touched'
import { systemFontInfo, systemFonts, type InstalledFont } from '../media/systemfonts'
import { beginChange, useStore } from '../store'
import { useShowChanges } from '../textPlayback'
import { useEditor, type MotionMode } from '../textStudio'
import { AlignButtons } from './AlignButtons'
import { FontPicker } from './FontPicker'
import { Section } from './InspectorParts'
import { LayerEffects } from './LayerEffects'
import { BackdropControl, MaterialControls } from './MaterialControls'
import { Slider } from './Slider'
import { TextPlayer } from './TextPlayer'
import '../textStudio.css'

type SliderRow = (id: string, label: string, shown: string, min: number, max: number, step: number, value: number, apply: (value: number) => void) => ReactNode

const MODES: [MotionMode, string][] = [
  ['in', 'Entrada'],
  ['out', 'Salida'],
  ['loop', 'Bucle'],
  ['emphasis', 'Énfasis'],
]

const WEIGHTS: [number, string][] = [
  [100, 'Hilo'],
  [200, 'Extra ligero'],
  [300, 'Ligero'],
  [400, 'Normal'],
  [500, 'Medio'],
  [600, 'Seminegrita'],
  [700, 'Negrita'],
  [800, 'Extra negrita'],
  [900, 'Negro'],
]

const groups = [...new Set(KINDS.map((k) => k.group))]

/** Los píxeles de un cuadro de 1080 de alto, para hablar de sombras y brillos sin fracciones. */
const px = (fraction: number) => Math.round(fraction * 1080)

export function TextStudio({ clip, mask }: { clip: Clip; mask?: ReactNode }) {
  const ids = useMemo(() => new Set([clip.id]), [clip.id])
  const setMode = useEditor((s) => s.setMode)
  const at = useStore((s) => s.items.find((i) => i.id === clip.id)?.at ?? 0)
  useShowChanges(clip, at, useEditor((s) => s.motion))
  const finish = useRef<null | (() => void)>(null)
  const start = () => {
    finish.current ??= beginChange()
  }
  const end = () => {
    finish.current?.()
    finish.current = null
  }
  /** Un cambio suelto es un paso de deshacer; los deslizadores se agrupan solos (ver `slider`). */
  const set = (change: Partial<Title>) => {
    const done = beginChange()
    commands.setTitle(ids, change)
    done()
  }
  const live = (change: Partial<Title>) => commands.setTitle(ids, change)

  const slider: SliderRow = (id, label, shown, min, max, step, value, apply) => (
    <div className="row" key={id}>
      <label htmlFor={id}>{label}</label>
      <output htmlFor={id}>{shown}</output>
      <Slider
        id={id}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => {
          start()
          apply(Number(e.target.value))
        }}
        onPointerUp={end}
        onKeyUp={end}
        onBlur={end}
      />
    </div>
  )

  return (
    <div className="text-studio">
      <Section id="studio-write" ask="video text" title="Texto" icon={Type} initially keywords="vista previa reproducir muestra visor escribir contenido fuente familia letra tamaño color alineación">
        <TextPlayer clip={clip} at={at} />
        <WriteTab clip={clip} slider={slider} live={live} set={set} start={start} end={end} />
      </Section>
      <Section id="studio-motion" ask="motion" title="Animación" icon={Motion} initially keywords="entrada salida bucle énfasis duración escalonado curva anclaje">
        <MotionTab clip={clip} slider={slider} live={live} set={set} />
      </Section>
      <Section id="studio-type" title="Tipografía" icon={Type} keywords="peso interlineado espaciado ancho mayúsculas itálica subrayado posición rotación inclinación">
        <TypeTab clip={clip} ids={ids} slider={slider} live={live} set={set} />
      </Section>
      <Section id="studio-look" ask="style color" title="Apariencia" icon={HalfCircle} keywords="color fondo caja relleno degradado contorno sombra brillo textura material efectos">
        <LookTab clip={clip} ids={ids} slider={slider} live={live} set={set} />
      </Section>
      <Section id="studio-blend" ask="more" title="Opacidad y mezcla" icon={Blend} used={Boolean(clip.blend) || (clip.opacity ?? 1) !== 1} keywords="modo de fusión">
        {slider('studio-opacity', 'Opacidad', `${Math.round((clip.opacity ?? 1) * 100)}%`, 0, 100, 1, Math.round((clip.opacity ?? 1) * 100), (v) => commands.setOpacity(ids, v / 100))}
        <Field label="Modo de fusión" wide>
          <select value={clip.blend ?? ''} aria-label="Modo de fusión" onChange={(e) => commands.setBlend(ids, e.target.value || undefined)}>
            <option value="">Normal</option>
            {[...new Set(BLENDS.map((b) => b.group))].map((group) => (
              <optgroup key={group} label={group}>
                {BLENDS.filter((b) => b.group === group).map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </Field>
      </Section>
      {mask}
      <Touches clip={clip} />
      <p className="studio-foot">
        <button className="secondary" onClick={() => setMode('advanced')} title="Fotogramas clave y propiedades están en el modo Avanzado">
          Ir a Avanzado
        </button>
      </p>
    </div>
  )
}

/** Todo lo que se ha tocado: es lo mismo que se ve en el clip de la línea de tiempo. */
export function Touches({ clip }: { clip: Clip }) {
  const touched = touchedOf(clip)
  if (!touched.length) return null
  return (
    <section className="studio-touched" aria-label="Lo que has tocado">
      <h3 className="studio-head">Lo que has tocado</h3>
      <ul>
        {touched.map((t) => (
          <li key={t.label} className={t.group}>
            {t.label}
          </li>
        ))}
      </ul>
    </section>
  )
}

function Field({ label, children, wide }: { label: string; children: ReactNode; wide?: boolean }) {
  return (
    <div className={wide ? 'studio-field wide' : 'studio-field'}>
      <span className="studio-label">{label}</span>
      {children}
    </div>
  )
}

/* ------------------------------------------------------------------ Animación */

function MotionTab({ clip, slider, live, set }: { clip: Clip; slider: SliderRow; live: (change: Partial<Title>) => void; set: (change: Partial<Title>) => void }) {
  const title = clip.title!
  const mode = useEditor((s) => s.motion)
  const setMotion = useEditor((s) => s.setMotion)
  const kind = mode === 'in' ? 'animIn' : mode === 'out' ? 'animOut' : 'animLoop'
  const stress = mode === 'emphasis'
  const id = stress ? title.animEmphasis : title[kind]
  const motion = kind === 'animLoop' ? undefined : motionOf(id)
  const loop = kind === 'animLoop' ? loopOf(id) : undefined
  const [effect, unit, order] = motion ? (motion.id.split('|') as [string, Unit, Order]) : ['', 'char' as Unit, 'forward' as Order]
  const known = KINDS.some((k) => k.id === effect)
  const expressed = stress ? undefined : kind === 'animLoop' ? expressLoop(id) : expressMotion(id, kind === 'animIn' ? 'in' : 'out')
  const timed = Boolean(title.animIn || title.animOut || title.animators?.some((a) => a.when))
  const slot: TuneSlot = mode
  const during = emphasisWindow(title, 600)
  const pick = (value: string) => (stress ? set({ animEmphasis: value || undefined, ...(value ? {} : { emphasisAt: undefined, emphasisTime: undefined }) }) : commands.setAnimation(kind, value || undefined, clip.id))
  const tune: Tune = title.animTune?.[slot] ?? {}
  const change = (next: Partial<Tune>) => live({ animTune: withTune(title.animTune, slot, next) })
  const dirs = motion && kind !== 'animLoop' ? directionsOf(effect) : undefined
  const origin = motion ? originOf(effect) : undefined
  const span = title.animTime ?? ANIMATION_TIME
  const pieces = { char: title.text.replace(/\s/g, '').length, word: title.text.split(/\s+/).filter(Boolean).length, line: title.text.split('\n').length, all: 1 }[unit] ?? 1
  const curveAccepted = Boolean(motion) && kind !== 'animLoop' && usesCurve(effect)
  const curve = curveById(tune.curve)

  return (
    <div className="studio-section">
      <Field label="Modo" wide>
        <div className="studio-segmented" role="group" aria-label="Qué animar">
          {MODES.map(([m, name]) => (
            <button key={m} aria-pressed={mode === m} onClick={() => setMotion(m)}>
              {name}
              {(m === 'in' ? title.animIn : m === 'out' ? title.animOut : m === 'loop' ? title.animLoop : title.animEmphasis) && <i className="used" aria-label="Tiene animación" />}
            </button>
          ))}
        </div>
      </Field>

      <div className="studio-grid">
        <Field label="Animación">
          {kind === 'animLoop' ? (
            <select value={loop?.id ?? ''} aria-label={stress ? 'Animación del énfasis' : 'Animación del bucle'} onChange={(e) => pick(e.target.value)}>
              <option value="">Sin animación</option>
              {LOOPS.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          ) : (
            <select
              value={motion ? effect : ''}
              aria-label={`Animación de ${mode === 'in' ? 'entrada' : 'salida'}`}
              onChange={(e) => commands.setAnimation(kind, e.target.value ? motionId(e.target.value, unit, order) : undefined, clip.id)}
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
        </Field>
        {kind !== 'animLoop' && (
          <Field label="Aplicar a">
            <select
              value={unit}
              disabled={!motion}
              aria-label="Qué entra cada vez"
              onChange={(e) => commands.setAnimation(kind, motionId(effect, e.target.value as Unit, order), clip.id)}
            >
              {UNITS.map(([u, name]) => (
                <option key={u} value={u}>
                  {{ char: 'Cada letra', word: 'Cada palabra', line: 'Cada línea', all: 'Texto completo' }[u] ?? name}
                </option>
              ))}
            </select>
          </Field>
        )}
      </div>

      {motion && (
        <div className="studio-grid">
          {kind !== 'animLoop' && (
            <Field label="Orden de aparición">
              <select
                value={ordersOf(unit).includes(order) ? order : 'forward'}
                disabled={unit === 'all'}
                aria-label="En qué orden"
                onChange={(e) => commands.setAnimation(kind, motionId(effect, unit, e.target.value as Order), clip.id)}
              >
                {ORDERS.filter(([o]) => ordersOf(unit).includes(o) || unit === 'all').map(([o, name]) => (
                  <option key={o} value={o}>
                    {name}
                  </option>
                ))}
              </select>
            </Field>
          )}
        </div>
      )}

      {kind !== 'animLoop' && timed && (
        <div className="studio-grid">
          {slider('studio-time', 'Duración', `${(title.animTime ?? ANIMATION_TIME).toFixed(1)} s`, 0.2, 3, 0.1, title.animTime ?? ANIMATION_TIME, (v) =>
            commands.setAnimationTime(new Set([clip.id]), v),
          )}
        </div>
      )}

      {stress && id && (
        <div className="studio-grid">
          {slider('studio-stress-at', 'Empieza en', `${(during?.[0] ?? 0).toFixed(1)} s`, 0, 10, 0.1, during?.[0] ?? 0, (v) => live({ emphasisAt: v }))}
          {slider('studio-stress-time', 'Dura', `${(title.emphasisTime ?? 1).toFixed(1)} s`, 0.2, 4, 0.1, title.emphasisTime ?? 1, (v) => live({ emphasisTime: v }))}
        </div>
      )}

      {dirs && (
        <Field label="Dirección de origen" wide>
          <div className="studio-dirs" role="group" aria-label="De dónde viene">
            {ORIGINS.map((o) => {
              const target = dirs.get(o)
              const Icon = ARROWS[o]
              return (
                <button
                  key={o}
                  aria-pressed={origin === o}
                  disabled={!target && o !== origin}
                  title={target || o === origin ? `Viene desde ${ORIGIN_NAMES[o]}` : 'Esta animación no tiene esa dirección'}
                  aria-label={`Desde ${ORIGIN_NAMES[o]}`}
                  onClick={() => target && commands.setAnimation(kind, motionId(target, unit, order), clip.id)}
                >
                  <Icon size={15} aria-hidden />
                </button>
              )
            })}
          </div>
        </Field>
      )}

      {id && (
        <div className="studio-grid">
          {slider(`studio-intensity-${slot}`, 'Intensidad', `${Math.round((tune.intensity ?? 1) * 100)}%`, 0, 200, 5, Math.round((tune.intensity ?? 1) * 100), (v) => change({ intensity: v / 100 }))}
          {slider(`studio-distance-${slot}`, 'Distancia', `${Math.round((tune.distance ?? 1) * 100)}%`, 0, 300, 5, Math.round((tune.distance ?? 1) * 100), (v) => change({ distance: v / 100 }))}
          {(slot === 'in' || slot === 'loop') &&
            slider(`studio-delay-${slot}`, 'Retraso inicial', `${(tune.delay ?? 0).toFixed(1)} s`, 0, 2, 0.1, tune.delay ?? 0, (v) => change({ delay: v }))}
          {slot === 'loop' && (
            <Field label="Repeticiones del bucle">
              <select value={tune.repeat ?? 0} aria-label="Repeticiones del bucle" onChange={(e) => change({ repeat: Number(e.target.value) || undefined })}>
                <option value={0}>Sin fin</option>
                {[1, 2, 3, 4, 5, 8, 10].map((n) => (
                  <option key={n} value={n}>
                    {n} {n === 1 ? 'vez' : 'veces'}
                  </option>
                ))}
              </select>
            </Field>
          )}
          {(slot === 'in' || slot === 'out') &&
            unit !== 'all' &&
            slider(
              `studio-stagger-${slot}`,
              'Escalonado',
              `${Math.round((tune.stagger ?? defaultStagger(pieces, span)) * 1000)} ms`,
              0,
              400,
              5,
              Math.round((tune.stagger ?? defaultStagger(pieces, span)) * 1000),
              (v) => change({ stagger: v / 1000 }),
            )}
        </div>
      )}

      {id && (
        <>
          <h3 className="studio-head">Punto de anclaje</h3>
          <div className="studio-dirs" role="group" aria-label="Punto de anclaje">
            {ORIGINS.map((o) => {
              const Icon = ARROWS[o]
              const here = (title.anchor ?? 'center') === o
              return (
                <button key={o} aria-pressed={here} aria-label={`Anclaje: ${ORIGIN_NAMES[o]}`} title={`Gira y crece desde ${ORIGIN_NAMES[o]}`} onClick={() => set({ anchor: o === 'center' ? undefined : o })}>
                  <Icon size={15} aria-hidden />
                </button>
              )
            })}
          </div>
        </>
      )}

      {id && kind !== 'animLoop' && (
        <>
          <h3 className="studio-head">Curvas de movimiento</h3>
          <Field label="Interpolación (Easing)" wide>
            <select
              value={curveAccepted ? (tune.curve ?? '') : ''}
              disabled={!curveAccepted}
              aria-label="Curva de movimiento"
              onChange={(e) => change({ curve: e.target.value || undefined })}
            >
              <option value="">Predeterminada de la animación</option>
              {CURVE_GROUPS.map((group) => (
                <optgroup key={group} label={group}>
                  {CURVES.filter((c) => c.group === group).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </Field>
          {!curveAccepted && <p className="note">Esta animación lleva su propia curva dentro. Elige otra animación para cambiarla.</p>}
          <CurveGraph fn={curveAccepted ? curve?.fn : undefined} />
          <label className="studio-check">
            <input type="checkbox" role="switch" checked={Boolean(tune.blur)} onChange={(e) => change({ blur: e.target.checked ? 0.6 : undefined })} />
            Desenfoque durante el movimiento
          </label>
        </>
      )}

      {id && (
        <div className="studio-actions">
          <button
            className="secondary"
            disabled={!expressed}
            onClick={() => commands.expandAnimation(clip.id, kind)}
            title={expressed ? 'La convierte en un animador con todos sus números, para cambiar cada uno (modo Avanzado)' : 'Esta usa una fórmula propia: solo se pueden cambiar sus trozos, su orden y lo que dura'}
          >
            <Pencil size={13} aria-hidden /> {expressed ? 'Editar sus números' : 'Fórmula propia'}
          </button>
          <button className="secondary" onClick={() => pick('')}>
            Quitar
          </button>
        </div>
      )}
      {!id && <p className="note">{stress ? 'Elige un movimiento: se hace una vez mientras el texto está quieto, entre la entrada y la salida.' : 'Elige una animación de la lista para verla en el visor.'}</p>}
    </div>
  )
}

const ARROWS: Record<Origin, typeof ArrowUp> = {
  'top-left': ArrowUpLeft,
  top: ArrowUp,
  'top-right': ArrowUpRight,
  left: ArrowLeft,
  center: Circle,
  right: ArrowRight,
  'bottom-left': ArrowDownLeft,
  bottom: ArrowDown,
  'bottom-right': ArrowDownRight,
}

const ORIGIN_NAMES: Record<Origin, string> = {
  'top-left': 'arriba a la izquierda',
  top: 'arriba',
  'top-right': 'arriba a la derecha',
  left: 'la izquierda',
  center: 'el centro',
  right: 'la derecha',
  'bottom-left': 'abajo a la izquierda',
  bottom: 'abajo',
  'bottom-right': 'abajo a la derecha',
}

/** La curva elegida dibujada: tiempo hacia la derecha, avance hacia arriba. Sin curva elegida, una suave de referencia. */
function CurveGraph({ fn }: { fn: ((p: number) => number) | undefined }) {
  const points = sampleCurve(fn ?? ((p) => 1 - (1 - p) ** 3))
  const W = 200
  const H = 96
  const pad = 14
  const lo = Math.min(0, ...points.map((p) => p[1]))
  const hi = Math.max(1, ...points.map((p) => p[1]))
  const y = (v: number) => H - pad - ((v - lo) / (hi - lo)) * (H - pad * 2)
  const x = (t: number) => pad + t * (W - pad * 2)
  const path = points.map(([t, v], i) => `${i ? 'L' : 'M'}${x(t).toFixed(1)} ${y(v).toFixed(1)}`).join(' ')
  return (
    <svg className={fn ? 'studio-curve' : 'studio-curve idle'} viewBox={`0 0 ${W} ${H + 14}`} role="img" aria-label="Forma de la curva">
      <line x1={pad} x2={W - pad} y1={y(0)} y2={y(0)} className="edge" />
      <line x1={pad} x2={W - pad} y1={y(1)} y2={y(1)} className="edge" />
      {[1 / 3, 2 / 3].map((g) => (
        <line key={g} y1={pad} y2={H - pad} x1={x(g)} x2={x(g)} className="grid" />
      ))}
      <path d={path} />
      <circle cx={x(1)} cy={y(1)} r={3} />
      <text x={pad} y={H + 8}>0%</text>
      <text x={W / 2} y={H + 8} textAnchor="middle">Tiempo</text>
      <text x={W - pad} y={H + 8} textAnchor="end">100%</text>
    </svg>
  )
}

/* ------------------------------------------------------------------ Texto */

/** Los pesos y la cursiva que trae de verdad una letra instalada; en las demás, todos. */
function useFamily(font: string | undefined) {
  const [installed, setInstalled] = useState<InstalledFont[]>([])
  useEffect(() => {
    let gone = false
    void systemFonts().then((list) => !gone && setInstalled(list))
    return () => {
      gone = true
    }
  }, [font])
  return systemFontInfo(font, installed)
}

/** Lo primero que se busca, junto: lo escrito, su letra, el tamaño, el color y la alineación. */
function WriteTab({ clip, slider, live, set, start, end }: Omit<Edit, 'ids'> & { start: () => void; end: () => void }) {
  const title = clip.title!
  // Con degradado, el color de la letra es el primero del degradado.
  const recolor = (color: string) => live({ color, ...(title.gradient && title.gradient.length > 1 ? { gradient: [color, ...title.gradient.slice(1)] } : {}) })
  // Compacto, para que al crear un texto se vea entero sin bajar.
  return (
    <div className="studio-section studio-write">
      <textarea rows={2} value={title.text} placeholder="Escribe aquí" aria-label="Texto en pantalla" title="Texto en pantalla" onFocus={start} onChange={(e) => live({ text: e.target.value })} onBlur={end} />
      <div className="studio-letter">
        <FontPicker value={title.font} onPick={(font) => set({ font })} text={title.text} />
        <input type="color" value={title.color} aria-label="Color del texto" title="Color del texto" onChange={(e) => recolor(e.target.value)} />
      </div>
      <div className="studio-inline">
        {slider('studio-size', 'Tamaño', `${Math.round(title.size * 1000) / 10} %`, 2, 25, 0.5, Math.round(title.size * 200) / 2, (v) => live({ size: v / 100 }))}
      </div>
      <AlignButtons className="studio-segmented" value={title.align} onPick={(align) => set({ align })} />
    </div>
  )
}

/* ------------------------------------------------------------------ Tipografía */

interface Edit {
  clip: Clip
  ids: Set<number>
  slider: SliderRow
  live: (change: Partial<Title>) => void
  set: (change: Partial<Title>) => void
}

function TypeTab({ clip, ids, slider, live, set }: Edit) {
  const title = clip.title!
  const look = clip.look
  const family = useFamily(title.font)
  const currentWeight = title.weight ?? (title.bold ? 700 : 500)
  const weights = [...new Set([...(family?.weights?.length ? family.weights : WEIGHTS.map(([w]) => w)), currentWeight])].sort((a, b) => a - b)
  return (
    <div className="studio-section">
      <Field label="Peso tipográfico" wide>
        <select
          value={title.weight ?? (title.bold ? 700 : 500)}
          aria-label="Peso"
          onChange={(e) => {
            const weight = Number(e.target.value)
            set({ weight: weight === (title.bold ? 700 : 500) ? undefined : weight, bold: weight >= 600 })
          }}
        >
          {weights.map((value) => (
            <option key={value} value={value}>
              {(WEIGHTS.find(([w]) => w === value)?.[1] ?? 'Actual')} ({value})
            </option>
          ))}
        </select>
      </Field>
      <div className="studio-grid">
        {slider('studio-leading', 'Interlineado', `${(title.leading ?? 1.25).toFixed(2)}×`, 0.7, 3, 0.05, title.leading ?? 1.25, (v) => live({ leading: v }))}
        {slider('studio-spacing', 'Espaciado de letras', `${Math.round((title.spacing ?? 0) * 100)}`, -10, 100, 1, Math.round((title.spacing ?? 0) * 100), (v) => live({ spacing: v / 100 }))}
        {slider('studio-words', 'Espaciado de palabras', `${Math.round((title.wordSpacing ?? 0) * 100)}`, -30, 150, 1, Math.round((title.wordSpacing ?? 0) * 100), (v) => live({ wordSpacing: v / 100 || undefined }))}
        {slider('studio-width', 'Ancho del bloque', `${Math.round((title.blockWidth ?? 0.9) * 100)} %`, 20, 98, 1, Math.round((title.blockWidth ?? 0.9) * 100), (v) => live({ blockWidth: v === 90 ? undefined : v / 100 }))}
        {title.figures ? slider('studio-figures', 'Ancho de las cifras', `${Math.round(title.figures * 100)}`, 30, 120, 1, Math.round(title.figures * 100), (v) => live({ figures: v / 100 })) : null}
      </div>
      <div className="studio-grid">
        <Field label="Mayúsculas y minúsculas">
          <select
            value={title.uppercase ? 'upper' : (title.textCase ?? 'original')}
            aria-label="Mayúsculas y minúsculas"
            onChange={(e) => {
              const value = e.target.value
              set({ uppercase: value === 'upper' || undefined, textCase: value === 'lower' || value === 'capitalize' ? value : undefined })
            }}
          >
            <option value="original">Original</option>
            <option value="upper">MAYÚSCULAS</option>
            <option value="lower">minúsculas</option>
            <option value="capitalize">Cada Palabra</option>
          </select>
        </Field>
        <Field label="Estilo tipográfico">
          <div className="studio-segmented" role="group" aria-label="Estilo">
            <button
              aria-pressed={Boolean(title.italic)}
              disabled={Boolean(family && !family.italic)}
              onClick={() => set({ italic: title.italic ? undefined : true })}
              title={family && !family.italic ? `«${family.name}» no trae cursiva` : 'Itálica'}
              aria-label="Itálica"
            >
              <i>I</i>
            </button>
            <button aria-pressed={Boolean(title.underline)} onClick={() => set({ underline: title.underline ? undefined : true })} title="Subrayado" aria-label="Subrayado">
              <u>S</u>
            </button>
            <button aria-pressed={Boolean(title.strike)} onClick={() => set({ strike: title.strike ? undefined : true })} title="Tachado" aria-label="Tachado">
              <s>T</s>
            </button>
            <button
              aria-pressed={Boolean(title.figures)}
              onClick={() => set({ figures: title.figures ? undefined : 0.6 })}
              title="Cifras de ancho fijo: un contador o un reloj no baila al cambiar"
              aria-label="Cifras de ancho fijo"
            >
              123
            </button>
          </div>
        </Field>
      </div>
      <div className="studio-grid">
        {slider('studio-x', 'Posición horizontal', `${Math.round(title.x * 100)} %`, 0, 100, 1, Math.round(title.x * 100), (v) => live({ x: v / 100 }))}
        {slider('studio-y', 'Posición vertical', `${Math.round(title.y * 100)} %`, 0, 100, 1, Math.round(title.y * 100), (v) => live({ y: v / 100 }))}
      </div>
      <div className="studio-grid">
        {slider('studio-rotate', 'Rotación base', `${Math.round(look?.rotate ?? 0)}°`, -180, 180, 1, Math.round(look?.rotate ?? 0), (v) => commands.setLook(ids, { rotate: v }))}
        {slider('studio-skew', 'Inclinación', `${Math.round(title.skew ?? 0)}°`, -45, 45, 1, Math.round(title.skew ?? 0), (v) => live({ skew: v || undefined }))}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ Apariencia */

function LookTab({ clip, ids, slider, live, set }: Edit) {
  const title = clip.title!
  const fx: LayerFx = title.fx ?? {}
  const gradient = title.gradient && title.gradient.length > 1
  const setFx = (change: Partial<LayerFx>) => {
    const next: LayerFx = { ...fx, ...change }
    live({ fx: hasLayerFx(next) ? next : undefined })
  }
  const shadow = fx.shadow ?? { ...FX_START.shadow, size: 0, y: 0 }
  const glow = fx.glow ?? { ...FX_START.glow, size: 0 }
  const tint = (fx.shadow ?? fx.glow)?.color ?? '#a2e06a'
  const moveShadow = (change: Partial<NonNullable<LayerFx['shadow']>>) => {
    const next = { ...shadow, ...change }
    setFx({ shadow: next.size || next.x || next.y ? next : undefined })
  }
  const moveGlow = (size: number) => setFx({ glow: size ? { ...glow, size } : undefined })
  const recolor = (color: string) =>
    setFx({ ...(fx.shadow ? { shadow: { ...fx.shadow, color } } : {}), ...(fx.glow ? { glow: { ...fx.glow, color } } : {}) })

  return (
    <div className="studio-section">
      <div className="studio-grid">
        <Field label="Color del fondo">
          <input
            type="color"
            value={title.boxColor ?? '#000000'}
            aria-label="Color del fondo del texto"
            title={title.box ? 'Color de la caja detrás del texto' : 'Al elegir un color se pone una caja detrás del texto'}
            className={title.box ? '' : 'off'}
            onChange={(e) => live({ box: true, boxColor: e.target.value })}
          />
          {title.box && (
            <button className="link" onClick={() => set({ box: false })}>
              Quitar caja
            </button>
          )}
        </Field>
      </div>
      <Field label="Tipo de relleno" wide>
        <select
          value={gradient ? 'gradient' : 'solid'}
          aria-label="Tipo de relleno"
          onChange={(e) => set({ gradient: e.target.value === 'gradient' ? [title.color, '#56733f'] : undefined })}
        >
          <option value="solid">Color sólido</option>
          <option value="gradient">Degradado</option>
        </select>
      </Field>
      {gradient && (
        <div className="studio-grid">
          <Field label="Segundo color del degradado">
            <input
              type="color"
              value={title.gradient![1]}
              aria-label="Segundo color del degradado"
              onChange={(e) => live({ gradient: [title.gradient![0], e.target.value] })}
            />
          </Field>
          {slider('studio-gradient-angle', 'Ángulo del degradado', `${Math.round(title.gradientAngle ?? 0)}°`, -180, 180, 5, Math.round(title.gradientAngle ?? 0), (v) => live({ gradientAngle: v || undefined }))}
        </div>
      )}
      <div className="studio-grid">
        {slider('studio-outline', 'Grosor del contorno', `${title.outline ? Math.round((title.outlineWidth ?? 0.1) * 100) : 0} px`, 0, 25, 1, title.outline ? Math.round((title.outlineWidth ?? 0.1) * 100) : 0, (v) =>
          live(v ? { outline: title.outline ?? '#000000', outlineWidth: v / 100 } : { outline: undefined }),
        )}
      </div>
      <div className="studio-grid">
        <Field label="Color del contorno">
          <input
            type="color"
            value={title.outline ?? '#000000'}
            aria-label="Color del contorno"
            className={title.outline ? '' : 'off'}
            onChange={(e) => live({ outline: e.target.value, outlineWidth: title.outlineWidth ?? 0.1 })}
          />
        </Field>
        <Field label="Color de sombra / brillo">
          <input type="color" value={tint} aria-label="Color de la sombra y el brillo" onChange={(e) => recolor(e.target.value)} />
        </Field>
      </div>
      <div className="studio-grid">
        {slider('studio-glow', 'Brillo (Glow)', `${px(glow.size)} px`, 0, 60, 1, px(glow.size), (v) => moveGlow(v / 1080))}
        {slider('studio-blur', 'Desenfoque de sombra', `${px(fx.shadow?.size ?? 0)} px`, 0, 60, 1, px(fx.shadow?.size ?? 0), (v) => moveShadow({ size: v / 1080 }))}
      </div>
      <div className="studio-grid">
        {slider('studio-sx', 'Sombra X', `${px(fx.shadow?.x ?? 0)} px`, -40, 40, 1, px(fx.shadow?.x ?? 0), (v) => moveShadow({ x: v / 1080 }))}
        {slider('studio-sy', 'Sombra Y', `${px(fx.shadow?.y ?? 0)} px`, -40, 40, 1, px(fx.shadow?.y ?? 0), (v) => moveShadow({ y: v / 1080 }))}
      </div>

      <details className="studio-more">
        <summary title="Texturas, materiales y más efectos">Más efectos</summary>
        <MaterialControls title={title} ids={ids} slider={slider} />
        <BackdropControl title={title} ids={ids} slider={slider} />
        <LayerEffects title={title} ids={ids} slider={slider} />
      </details>
    </div>
  )
}
