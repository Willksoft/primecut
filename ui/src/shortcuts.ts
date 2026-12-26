import { create } from 'zustand'
import { undoClips } from './clipUndo'
import { commands } from './commands'
import { runMacroAt, toggleMacro } from './macros'
import { assign, combo, keyName, keysOf, lookup, parseOverrides, reset, type Overrides } from './model/keys'
import { useStore } from './store'
import { timelineView } from './timelineView'

export interface Shortcut {
  /** Combinaciones: "ctrl+shift+z", "space", "delete"… */
  keys: string[]
  label: string
  group: 'Reproducir' | 'Cortar' | 'Organizar' | 'Vista y archivo'
  run: () => void
}

export const shortcuts: Shortcut[] = [
  { keys: ['space'], label: 'Reproducir o pausar', group: 'Reproducir', run: commands.togglePlay },
  { keys: ['l'], label: 'Adelante (repetir: 2x, 4x)', group: 'Reproducir', run: commands.playForward },
  { keys: ['k'], label: 'Parar', group: 'Reproducir', run: commands.stop },
  { keys: ['j'], label: 'Atrás (repetir: 2x, 4x)', group: 'Reproducir', run: commands.playBackward },
  { keys: ['arrowleft'], label: 'Un cuadro atrás', group: 'Reproducir', run: () => commands.step(-1) },
  { keys: ['arrowright'], label: 'Un cuadro adelante', group: 'Reproducir', run: () => commands.step(1) },
  { keys: ['shift+arrowleft'], label: '10 cuadros atrás', group: 'Reproducir', run: () => commands.step(-10) },
  { keys: ['shift+arrowright'], label: '10 cuadros adelante', group: 'Reproducir', run: () => commands.step(10) },
  { keys: ['arrowup'], label: 'Corte anterior', group: 'Reproducir', run: commands.previousCut },
  { keys: ['arrowdown'], label: 'Corte siguiente', group: 'Reproducir', run: commands.nextCut },
  { keys: ['home'], label: 'Ir al inicio', group: 'Reproducir', run: commands.goStart },
  { keys: ['end'], label: 'Ir al final', group: 'Reproducir', run: commands.goEnd },

  { keys: ['s', 'ctrl+b'], label: 'Dividir en el cursor', group: 'Cortar', run: commands.split },
  { keys: ['a'], label: 'Herramienta de selección', group: 'Cortar', run: commands.selectTool },
  { keys: ['b'], label: 'Herramienta cuchilla', group: 'Cortar', run: commands.bladeTool },
  { keys: ['t'], label: 'Herramienta de ajuste (rodar y deslizar)', group: 'Cortar', run: commands.trimTool },
  { keys: ['r'], label: 'Reemplazar el clip elegido', group: 'Cortar', run: commands.replace },
  { keys: ['ctrl+m'], label: 'Poner marcador', group: 'Vista y archivo', run: commands.addMarker },
  { keys: ['shift+arrowup'], label: 'Marcador anterior', group: 'Reproducir', run: commands.previousMarker },
  { keys: ['shift+arrowdown'], label: 'Marcador siguiente', group: 'Reproducir', run: commands.nextMarker },
  { keys: ['ctrl+g'], label: 'Agrupar', group: 'Organizar', run: commands.group },
  { keys: ['ctrl+shift+g'], label: 'Desagrupar', group: 'Organizar', run: commands.ungroup },
  ...[1, 2, 3, 4, 5, 6].map((n) => ({
    keys: [String(n)],
    label: n === 1 ? 'Multicámara: elegir cámara (1 a 6)' : `Cámara ${n}`,
    group: 'Organizar' as const,
    run: () => commands.angle(n),
  })),
  { keys: ['p'], label: 'Imán de pista', group: 'Organizar', run: commands.toggleMagnet },
  { keys: ['n'], label: 'Ajuste a los cortes', group: 'Organizar', run: commands.toggleSnapping },
  { keys: ['d'], label: 'Separar audio', group: 'Organizar', run: commands.detachAudio },
  { keys: ['ctrl+t'], label: 'Añadir un título en el cursor', group: 'Organizar', run: commands.addTitle },
  { keys: ['g'], label: 'Capturar fotograma', group: 'Vista y archivo', run: commands.snapshot },
  { keys: ['q'], label: 'Recortar inicio hasta el cursor', group: 'Cortar', run: commands.trimStart },
  { keys: ['w'], label: 'Recortar final desde el cursor', group: 'Cortar', run: commands.trimEnd },
  { keys: ['i'], label: 'Marcar entrada', group: 'Cortar', run: commands.markIn },
  { keys: ['o'], label: 'Marcar salida', group: 'Cortar', run: commands.markOut },
  { keys: ['alt+x'], label: 'Quitar marcas', group: 'Cortar', run: commands.clearMarks },
  { keys: ['delete', 'backspace'], label: 'Borrar y cerrar hueco', group: 'Cortar', run: commands.deleteSelection },
  { keys: ['c'], label: 'Conectar (una pista o música) en el cursor', group: 'Organizar', run: commands.connect },

  { keys: ['ctrl+a'], label: 'Seleccionar todo', group: 'Organizar', run: commands.selectAll },
  { keys: ['escape'], label: 'Quitar selección', group: 'Organizar', run: commands.deselect },
  { keys: ['ctrl+c'], label: 'Copiar', group: 'Organizar', run: commands.copy },
  { keys: ['ctrl+x'], label: 'Cortar al portapapeles', group: 'Organizar', run: commands.cut },
  { keys: ['ctrl+v'], label: 'Pegar en el cursor', group: 'Organizar', run: commands.paste },
  { keys: ['ctrl+d'], label: 'Duplicar', group: 'Organizar', run: commands.duplicate },
  { keys: ['m'], label: 'Silenciar', group: 'Organizar', run: commands.toggleMute },
  { keys: ['x'], label: 'Quitar silencios…', group: 'Cortar', run: commands.showSilence },
  { keys: ['ctrl+z'], label: 'Deshacer', group: 'Organizar', run: commands.undo },
  { keys: ['ctrl+shift+z', 'ctrl+y'], label: 'Rehacer', group: 'Organizar', run: commands.redo },
  { keys: ['ctrl+alt+z'], label: 'Deshacer en el clip elegido', group: 'Organizar', run: () => void undoClips() },

  { keys: ['ctrl+shift+m'], label: 'Grabar o terminar un macro', group: 'Organizar', run: toggleMacro },
  ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => ({ keys: [`alt+${n}`], label: `Macro ${n}`, group: 'Organizar' as const, run: () => runMacroAt(n - 1) })),

  { keys: ['f'], label: 'Pantalla completa', group: 'Reproducir', run: commands.fullScreen },
  { keys: ['shift+z'], label: 'Ajustar timeline a la ventana', group: 'Vista y archivo', run: () => timelineView.fit() },
  { keys: ['ctrl+plus', 'ctrl+='], label: 'Acercar', group: 'Vista y archivo', run: () => timelineView.zoom(1.5) },
  { keys: ['ctrl+-'], label: 'Alejar', group: 'Vista y archivo', run: () => timelineView.zoom(1 / 1.5) },
  { keys: ['ctrl+o', 'ctrl+i'], label: 'Importar videos', group: 'Vista y archivo', run: commands.importVideos },
  { keys: ['ctrl+e'], label: 'Exportar…', group: 'Vista y archivo', run: commands.showExport },
  { keys: ['ctrl+s'], label: 'Guardar una copia…', group: 'Vista y archivo', run: commands.saveProject },
  { keys: ['ctrl+shift+h'], label: 'Pantalla de inicio', group: 'Vista y archivo', run: commands.goHome },
  { keys: ['ctrl+shift+o'], label: 'Abrir archivo .primecut', group: 'Vista y archivo', run: commands.openProject },
  { keys: ['ctrl+n'], label: 'Video nuevo', group: 'Vista y archivo', run: commands.newProject },
]

/** Los cambios del usuario sobre los atajos de fábrica. */
export const useKeys = create<{ overrides: Overrides }>()(() => ({ overrides: parseOverrides(localStorage.getItem('shortcuts')) }))

let byKey = lookup(shortcuts, useKeys.getState().overrides)

function save(overrides: Overrides): void {
  byKey = lookup(shortcuts, overrides)
  if (Object.keys(overrides).length) localStorage.setItem('shortcuts', JSON.stringify(overrides))
  else localStorage.removeItem('shortcuts')
  useKeys.setState({ overrides })
}

/** Devuelve las acciones que se han quedado sin esa tecla. */
export function rebind(label: string, key: string): string[] {
  const next = assign(shortcuts, useKeys.getState().overrides, label, key)
  save(next.overrides)
  return next.taken
}

export const resetKey = (label: string) => save(reset(shortcuts, useKeys.getState().overrides, label))
export const resetKeys = () => save({})

/** " (S)" para añadir a un texto de ayuda, con la tecla que tenga ahora. */
export function useHint(): (label: string) => string {
  const overrides = useKeys((s) => s.overrides)
  return (label) => {
    const key = keysOf(shortcuts.find((s) => s.label === label)!, overrides)[0]
    return key ? ` (${keyName(key, '+')})` : ''
  }
}

export function handleKey(e: KeyboardEvent): void {
  const target = e.target as HTMLElement | null
  // Los controles con teclas propias las conservan.
  if (target?.closest?.('dialog')) return
  if (target?.closest?.('input, select, textarea') && !e.ctrlKey) return
  const pressed = combo(e)
  // Pegar lo resuelve el evento `paste`: así también entran los SVG copiados de Figma.
  if (pressed === 'ctrl+v') return
  const shortcut = pressed ? byKey.get(pressed) : undefined
  if (!shortcut) return
  // En la pantalla de inicio solo valen los atajos de proyectos.
  if (useStore.getState().screen === 'home' && !['Video nuevo', 'Abrir archivo .primecut'].includes(shortcut.label)) return
  e.preventDefault()
  // Mantener pulsada una tecla solo repite el movimiento, no las ediciones.
  if (e.repeat && shortcut.group !== 'Reproducir') return
  shortcut.run()
}
