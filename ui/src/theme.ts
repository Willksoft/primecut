/** Apariencia: oscura (la de siempre), clara o la del sistema. */
import { create } from 'zustand'

export type Theme = 'dark' | 'light' | 'system'

const meta = () => document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]')!
const system = window.matchMedia('(prefers-color-scheme: dark)')

const saved = (): Theme => {
  const value = localStorage.getItem('theme')
  return value === 'light' || value === 'system' ? value : 'dark'
}

const isDark = (theme: Theme) => theme === 'dark' || (theme === 'system' && system.matches)

export const useTheme = create<{ theme: Theme; dark: boolean }>()(() => ({ theme: saved(), dark: isDark(saved()) }))

/** La barra de título de la ventana la pinta Windows: hay que avisarle. */
let tellHost: (dark: boolean, theme: Theme) => void = () => {}

function apply(theme: Theme): void {
  meta().content = theme === 'system' ? 'light dark' : theme
  useTheme.setState({ theme, dark: isDark(theme) })
  tellHost(isDark(theme), theme)
}

export function setTheme(theme: Theme): void {
  if (theme === 'dark') localStorage.removeItem('theme')
  else localStorage.setItem('theme', theme)
  apply(theme)
}

export function startTheme(host: typeof tellHost): void {
  tellHost = host
  system.addEventListener('change', () => apply(useTheme.getState().theme))
  apply(useTheme.getState().theme)
}

/** Tamaños de la interfaz que se pueden elegir; el segundo es el de fábrica. */
export const SCALES = [0.75, 0.85, 1]
const USUAL = 0.85

const savedScale = () => {
  const value = Number(localStorage.getItem('ui-scale'))
  return SCALES.includes(value) ? value : USUAL
}

export const useScale = create<{ scale: number }>()(() => ({ scale: savedScale() }))

/** El tamaño lo pone la ventana: así se achica todo, texto incluido. */
let zoomHost: (factor: number) => void = () => {}

export function setScale(scale: number): void {
  if (scale === USUAL) localStorage.removeItem('ui-scale')
  else localStorage.setItem('ui-scale', String(scale))
  useScale.setState({ scale })
  zoomHost(scale)
}

export function startScale(host: typeof zoomHost): void {
  zoomHost = host
  host(useScale.getState().scale)
}

/** Colores de lo que se dibuja en canvas, donde la hoja de estilos no llega. */
export const canvasColors = (dark: boolean) =>
  dark
    ? {
        gutter: '#18181b',
        edge: 'rgb(255 255 255 / 0.08)',
        ruler: '#6f6f77',
        label: '#b8b8c0',
        track: 'rgb(255 255 255 / 0.05)',
        free: 'rgb(255 255 255 / 0.028)',
        hint: '#5d5d66',
        gap: '#7d7d86',
        gapLine: 'rgb(255 255 255 / 0.18)',
        strong: '#ffffff',
        cut: 'rgb(255 255 255 / 0.75)',
        mark: '#ffd60a',
        markFill: 'rgb(255 214 10 / 0.14)',
        marker: '#30d5c8',
        markerFill: 'rgb(48 213 200 / 0.28)',
        markerText: '#9ee9e2',
        veil: 'rgb(0 0 0 / 0.22)',
        veilLine: 'rgb(255 255 255 / 0.13)',
        videoLabel: '#7aa7e6',
        audioLabel: '#4cc980',
        peak: '#f2f2f4',
      }
    : {
        gutter: '#ffffff',
        edge: 'rgb(0 0 0 / 0.1)',
        ruler: '#6a6a73',
        label: '#4a4a52',
        track: 'rgb(0 0 0 / 0.06)',
        free: 'rgb(0 0 0 / 0.032)',
        hint: '#85858e',
        gap: '#6a6a73',
        gapLine: 'rgb(0 0 0 / 0.22)',
        strong: '#1d1d1f',
        cut: 'rgb(0 0 0 / 0.7)',
        mark: '#a06c00',
        markFill: 'rgb(176 120 0 / 0.16)',
        marker: '#00857c',
        markerFill: 'rgb(0 133 124 / 0.2)',
        markerText: '#005c56',
        veil: 'rgb(255 255 255 / 0.45)',
        veilLine: 'rgb(0 0 0 / 0.14)',
        videoLabel: '#2c5a99',
        audioLabel: '#1d7a4a',
        peak: '#1d1d1f',
      }

export type CanvasInk = ReturnType<typeof canvasColors>

/**
 * La letra de la interfaz en lo que se dibuja en canvas (el timeline, los marcos 3D del visor): la misma que
 * --letra-interfaz en 00-base.css: Google Sans Flex y, de reserva, Inter; las dos van con la aplicación.
 */
export const LETRA_INTERFAZ = '"Google Sans Flex Variable", "Inter Variable", Inter, "Segoe UI", sans-serif'

/** El azul del recuadro de elegir (en la hoja de estilos, --select-blue): se reconoce igual sobre cualquier clip. */
export const SELECT_BLUE = '47 140 255'

/** Los tonos del degradado de la marca (--holo en 00-base.css); con tema claro, los hondos de --holo-line. */
const HOLO = ['#c9b8ff', '#9fd8ff', '#b8ffe4', '#ffe9b0', '#ffc2ea', '#b9a6ff']
const HOLO_DEEP = ['#8f74ff', '#35a9ea', '#2cc196', '#e2a832', '#e66bb2', '#8467ff']

/**
 * El degradado de la marca entre dos puntos de un canvas, para lo que en la hoja de estilos va con el degradado
 * (la pista principal). `alpha` lo aclara para rellenos.
 */
export function holoPaint(g: CanvasRenderingContext2D, dark: boolean, x0: number, y0: number, x1: number, y1: number, alpha = 1): CanvasGradient {
  const paint = g.createLinearGradient(x0, y0, x1, y1)
  const tones = dark ? HOLO : HOLO_DEEP
  tones.forEach((tone, i) => {
    const [r, gr, b] = [1, 3, 5].map((at) => parseInt(tone.slice(at, at + 2), 16))
    paint.addColorStop(i / (tones.length - 1), `rgb(${r} ${gr} ${b} / ${alpha})`)
  })
  return paint
}
