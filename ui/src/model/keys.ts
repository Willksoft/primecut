/** Atajos de teclado que cada uno puede cambiar. */

export interface Bindable {
  /** Nombre de la acción; también sirve para identificarla. */
  label: string
  keys: string[]
}

/** Solo lo que difiere de los de fábrica: acción → combinaciones. */
export type Overrides = Record<string, string[]>

export const keysOf = (shortcut: Bindable, overrides: Overrides): string[] => overrides[shortcut.label] ?? shortcut.keys

/** Qué acción dispara cada combinación. */
export function lookup<T extends Bindable>(shortcuts: T[], overrides: Overrides): Map<string, T> {
  return new Map(shortcuts.flatMap((s) => keysOf(s, overrides).map((k) => [k, s] as const)))
}

const same = (a: string[], b: string[]) => a.length === b.length && a.every((k, i) => k === b[i])

function put(overrides: Overrides, shortcut: Bindable, keys: string[]): void {
  if (same(keys, shortcut.keys)) delete overrides[shortcut.label]
  else overrides[shortcut.label] = keys
}

/** Da una combinación a una acción; quien la tuviera la pierde. */
export function assign(
  shortcuts: Bindable[],
  overrides: Overrides,
  label: string,
  key: string,
): { overrides: Overrides; taken: string[] } {
  const next = { ...overrides }
  const taken: string[] = []
  for (const shortcut of shortcuts) {
    const current = keysOf(shortcut, overrides)
    if (shortcut.label === label) put(next, shortcut, [key])
    else if (current.includes(key)) {
      put(next, shortcut, current.filter((k) => k !== key))
      taken.push(shortcut.label)
    }
  }
  return { overrides: next, taken }
}

/** Vuelve a las teclas de fábrica de una acción, quitándoselas a quien las tenga ahora. */
export function reset(shortcuts: Bindable[], overrides: Overrides, label: string): Overrides {
  const target = shortcuts.find((s) => s.label === label)
  if (!target) return overrides
  const next = { ...overrides }
  delete next[label]
  for (const shortcut of shortcuts) {
    if (shortcut.label === label) continue
    const current = keysOf(shortcut, overrides)
    if (current.some((k) => target.keys.includes(k))) put(next, shortcut, current.filter((k) => !target.keys.includes(k)))
  }
  return next
}

export interface Pressed {
  key: string
  ctrlKey: boolean
  metaKey: boolean
  shiftKey: boolean
  altKey: boolean
}

/** La combinación pulsada ("ctrl+shift+z"), o null si solo hay modificadores. */
export function combo(e: Pressed): string | null {
  if (['Control', 'Shift', 'Alt', 'Meta', 'AltGraph', 'CapsLock', 'Dead'].includes(e.key)) return null
  const key = e.key === ' ' ? 'space' : e.key === '+' ? 'plus' : e.key.toLowerCase()
  // "+" ya lleva mayúsculas en muchos teclados.
  const shift = e.shiftKey && key !== 'plus'
  return `${e.ctrlKey || e.metaKey ? 'ctrl+' : ''}${e.altKey ? 'alt+' : ''}${shift ? 'shift+' : ''}${key}`
}

const NAMES: Record<string, string> = {
  space: 'Espacio',
  arrowleft: '←',
  arrowright: '→',
  arrowup: '↑',
  arrowdown: '↓',
  delete: 'Supr',
  backspace: 'Retroceso',
  escape: 'Esc',
  enter: 'Intro',
  home: 'Inicio',
  end: 'Fin',
  pageup: 'Re Pág',
  pagedown: 'Av Pág',
  insert: 'Ins',
  plus: '+',
  ctrl: 'Ctrl',
  shift: 'Mayús',
  alt: 'Alt',
}

export const keyName = (key: string, joint = ' '): string =>
  key
    .split('+')
    .map((part) => NAMES[part] ?? part.toUpperCase())
    .join(joint)

/** Lo guardado puede venir de otra versión o estar roto. */
/** Acciones que cambiaron de nombre: los atajos que la persona les puso siguen valiendo. */
const RENAMED: Record<string, string> = { 'Proyecto nuevo': 'Video nuevo', 'Abrir proyecto': 'Abrir archivo .primecut' }

export function parseOverrides(text: string | null): Overrides {
  try {
    const value: unknown = JSON.parse(text ?? '{}')
    if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
    return Object.fromEntries(
      Object.entries(value)
        .filter((e): e is [string, string[]] => Array.isArray(e[1]) && e[1].every((k) => typeof k === 'string'))
        .map(([label, keys]) => [RENAMED[label] ?? label, keys]),
    )
  } catch {
    return {}
  }
}
