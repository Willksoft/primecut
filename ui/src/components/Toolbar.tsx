import {
  AudioLines,
  Captions,
  ArrowLeftToLine,
  ArrowRightToLine,
  Bolt,
  Camera,
  Copy,
  Film,
  Flag,
  Layers,
  Magnet,
  Mic,
  MousePointer2,
  MoveHorizontal,
  Redo2,
  Rewind,
  Scissors,
  Slice,
  Square,
  SquareSplitHorizontal,
  Trash2,
  Undo2,
  VolumeX,
  ZoomIn,
  ZoomOut,
} from '../icons'
import { useSyncExternalStore, type ReactNode } from 'react'
import { commands } from '../commands'
import { useHint } from '../shortcuts'
import { prerender } from '../prerender'
import { addSequence } from '../sequences'
import { useStore } from '../store'
import { timelineView } from '../timelineView'
import { Slider } from './Slider'
import { AudioMarks } from './AudioMarks'
import { phone } from '../demo'
import { Macros } from './Macros'
import { Mixer } from './Mixer'

/** Botón de la barra: no roba el foco, así el teclado sigue mandando en el timeline. */
function Tool({
  tip,
  icon,
  run,
  disabled,
  pressed,
}: {
  tip: string
  icon: ReactNode
  run: () => void
  disabled?: boolean
  pressed?: boolean
}) {
  return (
    <button
      className="tool"
      onMouseDown={(e) => e.preventDefault()}
      onClick={run}
      disabled={disabled}
      data-tip={tip}
      aria-label={tip}
      aria-pressed={pressed}
    >
      {icon}
    </button>
  )
}

/** Zoom del timeline: de ver varias veces todo el video a ver cuadro a cuadro. */
function ZoomSlider({ disabled }: { disabled: boolean }) {
  const level = useSyncExternalStore(timelineView.subscribe, () => Math.round(timelineView.level * 1000))
  return (
    <span className="zoom-slider">
      <Slider
        min={0}
        max={1000}
        value={Number.isFinite(level) ? level : 0}
        disabled={disabled}
        aria-label="Zoom del timeline"
        onChange={(e) => timelineView.setLevel(Number(e.target.value) / 1000)}
        // El teclado vuelve al timeline al soltar.
        onPointerUp={(e) => e.currentTarget.blur()}
      />
    </span>
  )
}

export function Toolbar() {
  const empty = useStore((s) => s.clips.length === 0)
  const canUndo = useStore((s) => s.past.length > 0)
  const canRedo = useStore((s) => s.future.length > 0)
  const tool = useStore((s) => s.tool)
  const magnet = useStore((s) => s.magnet)
  const snapping = useStore((s) => s.snapping)
  const recording = useStore((s) => s.recording)
  const hint = useHint()

  return (
    <div className="toolbar" role="toolbar" aria-label="Herramientas">
      <div>
        <div className="segmented">
          <Tool tip={`Seleccionar${hint('Herramienta de selección')}`} icon={<MousePointer2 size={15} />} run={commands.selectTool} pressed={tool === 'select'} />
          <Tool tip={`Cuchilla${hint('Herramienta cuchilla')}`} icon={<Slice size={15} />} run={commands.bladeTool} pressed={tool === 'blade'} />
          <Tool tip={`Ajustar: rodar un corte o deslizar el contenido${hint('Herramienta de ajuste (rodar y deslizar)')}`} icon={<MoveHorizontal size={15} />} run={commands.trimTool} pressed={tool === 'trim'} />
        </div>
        <Tool
          tip={`${magnet ? 'Imán de pista activado: no quedan huecos' : 'Imán de pista desactivado: quedan huecos'}${hint('Imán de pista')}`}
          icon={<Magnet size={15} />}
          run={commands.toggleMagnet}
          pressed={magnet}
        />
        <Tool
          tip={`Ajustar a cortes y cursor${hint('Ajuste a los cortes')}`}
          icon={<SquareSplitHorizontal size={15} />}
          run={commands.toggleSnapping}
          pressed={snapping}
        />
        <span className="separator" />
        <Tool tip={`Dividir en el cursor${hint('Dividir en el cursor')}`} icon={<Scissors size={15} />} run={commands.split} disabled={empty} />
        <Tool tip={`Recortar inicio hasta el cursor${hint('Recortar inicio hasta el cursor')}`} icon={<ArrowLeftToLine size={15} />} run={commands.trimStart} disabled={empty} />
        <Tool tip={`Recortar final desde el cursor${hint('Recortar final desde el cursor')}`} icon={<ArrowRightToLine size={15} />} run={commands.trimEnd} disabled={empty} />
        <Tool tip={`Borrar${hint('Borrar y cerrar hueco')}`} icon={<Trash2 size={15} />} run={commands.deleteSelection} disabled={empty} />
        <Tool tip={`Duplicar${hint('Duplicar')}`} icon={<Copy size={15} />} run={commands.duplicate} disabled={empty} />
        <Tool tip={`Separar audio${hint('Separar audio')}`} icon={<AudioLines size={15} />} run={commands.detachAudio} disabled={empty} />
        <Tool tip="Invertir el clip (se ve al revés)" icon={<Rewind size={15} />} run={() => void commands.reverse()} disabled={empty} />
        <Tool tip={`Capturar fotograma${hint('Capturar fotograma')}`} icon={<Camera size={15} />} run={commands.snapshot} disabled={empty} />
        <Tool tip={`Marcador en el cursor${hint('Poner marcador')}`} icon={<Flag size={15} />} run={commands.addMarker} />
        <AudioMarks disabled={empty} />
        <Mixer disabled={empty} />
        {/* En una ventana normal van arriba, con los botones de archivo. */}
        {phone && <Macros className="tool" size={15} tip={(text) => ({ 'data-tip': text })} />}
        <span className="separator" />
        <Tool tip={`Deshacer${hint('Deshacer')}`} icon={<Undo2 size={15} />} run={commands.undo} disabled={!canUndo} />
        <Tool tip={`Rehacer${hint('Rehacer')}`} icon={<Redo2 size={15} />} run={commands.redo} disabled={!canRedo} />
        <span className="separator" />
        <Tool tip={`Quitar silencios${hint('Quitar silencios…')}`} icon={<VolumeX size={15} />} run={commands.showSilence} disabled={empty} />
        <Tool tip="Poner en una pista, encima de la principal, en el cursor" icon={<Film size={15} />} run={commands.addBroll} />
        <Tool
          tip={recording ? 'Parar la grabación' : 'Grabar voz en off desde el cursor'}
          icon={recording ? <Square size={15} /> : <Mic size={15} />}
          run={commands.voiceover}
          pressed={recording}
        />
        <Tool tip="Subtítulos" icon={<Captions size={15} />} run={commands.showSubtitles} />
        <Tool tip="Prerenderizar el tramo marcado o los clips elegidos, para verlos fluidos" icon={<Bolt size={15} />} run={() => void prerender()} disabled={empty} />
        <Tool tip="Nueva línea de tiempo en este video" icon={<Layers size={15} />} run={() => addSequence()} />
      </div>
      <div>
        <ZoomSlider disabled={false} />
        <Tool tip={`Alejar${hint('Alejar')}`} icon={<ZoomOut size={15} />} run={() => timelineView.zoom(1 / 1.5)} />
        <Tool tip={`Ajustar a la ventana${hint('Ajustar timeline a la ventana')}`} icon={<span className="fit">↔</span>} run={() => timelineView.fit()} />
        <Tool tip={`Acercar${hint('Acercar')}`} icon={<ZoomIn size={15} />} run={() => timelineView.zoom(1.5)} />
      </div>
    </div>
  )
}
