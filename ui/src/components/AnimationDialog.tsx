import { useEffect, useRef, useState } from 'react'
import { ArrowDownToLine, ArrowRightToLine, MoveHorizontal, MoveVertical, Sparkles, X } from '../icons'
import { applyProposal, applyStates, distributeSelection, alignSelection, staggerSelection, twoGroups, unitCount, useAnimationDialog, visualLayers } from '../animationTools'
import { ALINEAR, ORDENES, propuestas, type Alinear, type Intencion, type Orden } from '../model/organizar'
import { CURVAS_ESTADO, type CurveEstado } from '../model/estados'
import { notify, player, useStore } from '../store'
import { Slider } from './Slider'

const INTENCIONES: [Intencion, string][] = [
  ['aparecer', 'Aparecer'],
  ['destacar', 'Destacar'],
  ['salir', 'Salir'],
]

/** Los tres diálogos de animación: organizar capas, «Animar esto» y la transición entre estados. */
export function AnimationDialog() {
  const mode = useAnimationDialog((s) => s.mode)
  if (!mode) return null
  return <Panel mode={mode} />
}

function Panel({ mode }: { mode: 'estados' | 'intencion' | 'organizar' }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const close = useAnimationDialog((s) => s.close)
  useEffect(() => {
    dialog.current?.showModal()
  }, [])
  return (
    <dialog ref={dialog} className="sheet glass animation-dialog" onClose={close} onCancel={close}>
      <div className="sheet-title">
        <h2>{mode === 'estados' ? 'Transición entre estados' : mode === 'intencion' ? 'Animar esto' : 'Organizar capas'}</h2>
        <button type="button" className="icon" onClick={close} aria-label="Cerrar">
          <X size={15} />
        </button>
      </div>
      <div className="sheet-body">
        {mode === 'estados' ? <Estados /> : mode === 'intencion' ? <Intencion /> : <Organizar />}
      </div>
    </dialog>
  )
}

function Organizar() {
  const close = useAnimationDialog((s) => s.close)
  const count = useStore(() => visualLayers().length)
  const units = useStore(() => unitCount())
  const [order, setOrder] = useState<Orden>('arribaAbajo')
  const [step, setStep] = useState(60)
  return (
    <div className="organizar">
      <p className="note">{count} capas elegidas. {count < 2 ? 'Elige al menos dos capas del timeline.' : ''}</p>
      <span className="label">Alinear</span>
      <div className="align-grid" role="group" aria-label="Alinear">
        {ALINEAR.map(([id, name]) => (
          <button key={id} className="secondary" disabled={count < 2} onClick={(e) => alignSelection(id as Alinear, e.altKey)}>
            {id === 'izquierda' ? <ArrowRightToLine size={13} style={{ transform: 'scaleX(-1)' }} /> : id === 'derecha' ? <ArrowRightToLine size={13} /> : id === 'arriba' ? <ArrowDownToLine size={13} style={{ transform: 'scaleY(-1)' }} /> : id === 'abajo' ? <ArrowDownToLine size={13} /> : null}
            {name}
          </button>
        ))}
      </div>
      <p className="note">Con el cuadro: mantén Alt al pulsar.</p>
      <span className="label">Repartir</span>
      <div className="fx-actions">
        <button className="secondary" disabled={units < 3} onClick={(e) => distributeSelection('horizontal', e.altKey)}>
          <MoveHorizontal size={13} /> En horizontal
        </button>
        <button className="secondary" disabled={units < 3} onClick={(e) => distributeSelection('vertical', e.altKey)}>
          <MoveVertical size={13} /> En vertical
        </button>
      </div>
      <span className="label">Escalonar en el tiempo</span>
      <div className="row">
        <label htmlFor="stagger-ms">Entre capas</label>
        <Slider id="stagger-ms" min={0} max={400} step={10} value={step} onChange={(e) => setStep(Number(e.target.value))} />
        <output htmlFor="stagger-ms">{step} ms</output>
      </div>
      <div className="row">
        <label htmlFor="stagger-order">Orden</label>
        <select id="stagger-order" value={order} onChange={(e) => setOrder(e.target.value as Orden)}>
          {ORDENES.map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
      </div>
      <div className="fx-actions">
        <button
          className="primary"
          disabled={count < 2}
          onClick={() => {
            staggerSelection(step, order)
            notify(`Entradas escalonadas ${step} ms entre capas.`, { kind: 'success' })
            close()
          }}
        >
          <Sparkles size={13} /> Escalonar
        </button>
        <button className="secondary" disabled={count < 2} onClick={() => useAnimationDialog.getState().open('intencion')}>
          Animar esto…
        </button>
        <button className="secondary" disabled={count < 2} onClick={() => useAnimationDialog.getState().open('estados')}>
          Transición entre estados…
        </button>
      </div>
    </div>
  )
}

function Intencion() {
  const close = useAnimationDialog((s) => s.close)
  const count = useStore(() => visualLayers().length)
  const [intent, setIntent] = useState<Intencion>('aparecer')
  const [step, setStep] = useState(60)
  const [order, setOrder] = useState<Orden>('arribaAbajo')
  const list = propuestas(intent)
  return (
    <div className="intencion">
      <div className="segmented" role="group" aria-label="Qué quieres">
        {INTENCIONES.map(([id, name]) => (
          <button key={id} aria-pressed={intent === id} onClick={() => setIntent(id)}>
            {name}
          </button>
        ))}
      </div>
      <p className="note">{count} capas elegidas. Elige una propuesta: se aplica con un clic y se deshace como un solo paso.</p>
      <div className="proposals">
        {list.map((proposal) => (
          <button
            key={proposal.id}
            className="proposal"
            disabled={!count}
            onClick={() => {
              applyProposal(proposal, step, order)
              notify(`«${proposal.nombre}» aplicado a ${count} ${count === 1 ? 'capa' : 'capas'}.`, { kind: 'success' })
              close()
            }}
          >
            <i className={`proposal-demo ${intent}`} aria-hidden />
            <strong>{proposal.nombre}</strong>
            <span>{proposal.descripcion}</span>
          </button>
        ))}
      </div>
      {intent !== 'destacar' && (
        <>
          <div className="row">
            <label htmlFor="intent-step">Entre capas</label>
            <Slider id="intent-step" min={0} max={300} step={10} value={step} onChange={(e) => setStep(Number(e.target.value))} />
            <output htmlFor="intent-step">{step} ms</output>
          </div>
          <div className="row">
            <label htmlFor="intent-order">Orden</label>
            <select id="intent-order" value={order} onChange={(e) => setOrder(e.target.value as Orden)}>
              {ORDENES.map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </div>
        </>
      )}
    </div>
  )
}

function Estados() {
  const close = useAnimationDialog((s) => s.close)
  const groups = twoGroups()
  const count = useStore(() => visualLayers().length)
  const [duration, setDuration] = useState(0.5)
  const [curve, setCurve] = useState<CurveEstado>('suave')
  const [step, setStep] = useState(0)
  const [from, setFrom] = useState(Math.round(player.time * 100) / 100)
  const [to, setTo] = useState(Math.round((player.time + 0.5) * 100) / 100)
  return (
    <div className="estados">
      <p className="note">
        {groups
          ? `Dos grupos elegidos: ${groups[0] ? 'A' : ''} y ${groups[1] ? 'B' : ''}. Las capas con el mismo nombre se convierten una en otra; las que sobran salen y las nuevas entran.`
          : 'Se usan las capas visibles en el segundo A y en el B. Elige dos grupos en el timeline para emparejar capas con nombre.'}
      </p>
      {!groups && (
        <div className="row">
          <label htmlFor="state-from">Segundo A</label>
          <input id="state-from" type="number" min={0} step={0.1} value={from} onChange={(e) => setFrom(Number(e.target.value))} />
          <label htmlFor="state-to">Segundo B</label>
          <input id="state-to" type="number" min={0} step={0.1} value={to} onChange={(e) => setTo(Number(e.target.value))} />
        </div>
      )}
      <div className="row">
        <label htmlFor="state-duration">Duración</label>
        <Slider id="state-duration" min={10} max={120} step={5} value={Math.round(duration * 100)} onChange={(e) => setDuration(Number(e.target.value) / 100)} />
        <output htmlFor="state-duration">{duration.toFixed(2)} s</output>
      </div>
      <div className="row">
        <label htmlFor="state-curve">Curva</label>
        <select id="state-curve" value={curve} onChange={(e) => setCurve(e.target.value as CurveEstado)}>
          {CURVAS_ESTADO.map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
      </div>
      <div className="row">
        <label htmlFor="state-step">Escalonado</label>
        <Slider id="state-step" min={0} max={200} step={10} value={Math.round(step * 1000)} onChange={(e) => setStep(Number(e.target.value) / 1000)} />
        <output htmlFor="state-step">{Math.round(step * 1000)} ms</output>
      </div>
      <footer className="dialog-actions">
        <button type="button" className="secondary" onClick={close}>
          Cancelar
        </button>
        <button
          type="button"
          className="primary"
          disabled={!groups && !count}
          onClick={() => {
            const result = applyStates({ groups: groups ?? undefined, desdeSegundo: from, hastaSegundo: to, duracion: duration, curva: curve, escalonado: step })
            if (!result) return notify('No hay capas visibles en esos dos segundos. Elige las capas o cambia los segundos.', { kind: 'error' })
            notify(`Transición creada: ${result.parejas} emparejadas, ${result.salen} salen y ${result.entran} entran.`, { kind: 'success' })
            close()
          }}
        >
          Crear la transición
        </button>
      </footer>
    </div>
  )
}
