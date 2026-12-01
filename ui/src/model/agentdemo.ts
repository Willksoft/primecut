/**
 * «Que se sienta premium»: el anuncio de un editor de código con agentes, recreado en capas a partir
 * de lo que se ve en la pantalla del video de referencia (16:9, 13,1 s). Cada cosa es una forma o un
 * texto con su nombre y los grupos siguen a una «Guía» invisible, que hace de cámara. Los textos son
 * los del original; el nombre y el dibujo de la marca son genéricos.
 */
import type { Item } from './connected.ts'
import type { Bezier, Keyframe, KeyEase } from './keyframes.ts'
import { key, layer, shape, text } from './layered.ts'
import type { MotionPlan } from './motionplans.ts'
import type { Shape } from './shapes.ts'
import type { Title } from './title.ts'

const SECONDS = 13.1
/** Ancho del cuadro en altos: las formas se miden en altos. */
const W = 16 / 9
const INK = '#e8e6e2'
const SOFT = '#8d8a86'
const BRAND = 'TU APP'
const ORANGE = '#ff5a14'
const GLIDE: Bezier = [0.16, 1, 0.3, 1]
const SNAP: Bezier = [0.87, 0, 0.13, 1]
const INTER = 'web:inter:latin:500-600:Inter'
const MONO = 'consolas'

interface Move {
  at: number
  x?: number
  y?: number
  zoom?: number
  rotate?: number
  opacity?: number
  curve?: Bezier
}

/** Ancho aproximado de un texto en Inter, en altos de letra: sirve para alinear por la izquierda. */
const wide = (value: string) =>
  [...value].reduce((sum, c) => sum + (/[ .,:;'|!il]/.test(c) ? 0.27 : /[fjrtI()/-]/.test(c) ? 0.37 : /[mwMW@]/.test(c) ? 0.86 : /[A-Z+]/.test(c) ? 0.66 : 0.55), 0)

export function planAgentDemo(): MotionPlan {
  const made: Item[] = []
  let links = 0

  /** Una capa encima de las anteriores que coincidan con ella en el tiempo. */
  const put = (name: string, title: Title, from: number, to: number, moves: Move[] = [], more: Partial<Item> = {}, ease: KeyEase = 'smooth') => {
    const lane = 1 + Math.max(0, ...made.filter((i) => i.at < to - 0.001 && i.at + i.to > from + 0.001).map((i) => i.lane))
    const keys: Keyframe[] = moves.map(({ at, curve, ...change }) => ({ ...key(at - from, change), ...(curve ? { curve } : {}) }))
    const item = { ...layer(name, title, from, to, lane, keys.length ? { keys, keyEase: ease } : {}), ...more }
    made.push(item)
    return item
  }

  const box = (width: number, height: number, x: number, y: number, color: string, more: Partial<Shape> = {}, look: Partial<Title> = {}) =>
    shape({ kind: 'rect', width, height, corner: 0, ...more }, x, y, color, look)
  const dot = (size: number, x: number, y: number, color: string, more: Partial<Shape> = {}, look: Partial<Title> = {}) =>
    shape({ kind: 'circle', width: size, height: size, ...more }, x, y, color, look)
  const words = (value: string, x: number, y: number, size: number, color = INK, more: Partial<Title> = {}) =>
    text(value, x, y, size, color, { font: INTER, ...more })
  /** Texto alineado por su borde izquierdo (las líneas que se escriben no se mueven). */
  const left = (value: string, x: number, y: number, size: number, color = INK, more: Partial<Title> = {}) => {
    const longest = Math.max(...value.split('\n').map(wide))
    return words(value, x + (longest * size) / (2 * W), y, size, color, { align: 'left', ...more })
  }
  const glow = (color: string, size = 0.012, strength = 1) => ({ fx: { glow: { color, size, strength } } })
  const blur = (value: number) => ({ fx: { blur: value } })
  const typing = (seconds: number, unit: 'type' | 'type-word' | 'type-line' = 'type') => ({ animIn: unit, animTime: seconds })

  /** Una forma libre dada por sus puntos en fracción del cuadro. */
  const figure = (name: string, corners: [number, number][], color: string, from: number, to: number, moves: Move[] = [], more: Partial<Item> = {}, look: Partial<Title> = {}) => {
    const xs = corners.map((c) => c[0])
    const ys = corners.map((c) => c[1])
    const [l, r, t, b] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
    const [cx, cy, w, h] = [(l + r) / 2, (t + b) / 2, Math.max(0.001, r - l), Math.max(0.001, b - t)]
    const points = corners.map(([x, y]): [number, number] => [(x - cx) / w, (y - cy) / h])
    return put(name, shape({ kind: 'free', width: w * W, height: h, points, closed: true, smooth: false }, cx, cy, color, look), from, to, moves, more)
  }

  /** La marca: un cubo visto de frente (hexágono) con una muesca. `r` en altos. */
  const mark = (name: string, x: number, y: number, r: number, color: string, from: number, to: number, moves: Move[] = [], more: Partial<Item> = {}, look: Partial<Title> = {}, tint?: number) => {
    const at = (dx: number, dy: number): [number, number] => [x + (dx * r) / W, y + dy * r]
    const hexagon = [at(0, -1), at(0.87, -0.5), at(0.87, 0.5), at(0, 1), at(-0.87, 0.5), at(-0.87, -0.5)]
    figure(`${name}: cubo`, hexagon, color, from, to, moves, more, look)
    // Encendida en naranja hasta que se enfría.
    if (tint) figure(`${name}: naranja`, hexagon, '#ff7a14', from, tint, [...(moves.length ? moves.filter((m) => m.at < tint - 0.09) : [{ at: from }]), { at: tint - 0.09 }, { at: tint, opacity: 0 }], more, glow('#ff5a14', 0.05, 2.5))
    figure(`${name}: muesca`, [at(-0.66, -0.4), at(0.66, -0.4), at(0, 0.74), at(0, -0.02)], '#0b0d10', from, to, moves, more)
  }

  /** Una guía invisible con sus movimientos: lo que la siga se mueve con ella. */
  const guide = (name: string, from: number, to: number, moves: Move[], x = 0.5, y = 0.5) => {
    const link = ++links
    put(`Guía: ${name}`, box(0.01, 0.01, x, y, '#00000000'), from, to, moves, { link }, 'brake')
    return { follow: { link, x, y, zoom: 1, rotate: 0 } }
  }

  // ---------- Fondo ----------
  put('Fondo', box(W + 0.04, 1.04, 0.5, 0.5, '#06080b'), 0, SECONDS)
  const redLight = (name: string, from: number, to: number, x: number, y: number, size: number, strength: number, moves: Move[] = []) =>
    put(name, dot(size, x, y, '#8a1406', {}, blur(0.16)), from, to, moves, { opacity: strength })
  redLight('Luz roja de esquina', 0, 0.75, 0.02, 0.02, 0.6, 0.5)
  redLight('Luz roja de abajo', 0, 0.75, 0.8, 1.05, 0.8, 0.45)

  // ---------- 1. El cubo naranja y el estallido ----------
  const cube = (name: string, color: string, corners: [number, number][], moves: Move[]) =>
    figure(name, corners, color, 0, 0.75, moves, {}, glow('#ff3a00', 0.035, 2))
  const flight: Move[] = [
    { at: 0, y: 0.34, x: -0.02, zoom: 1.5, rotate: -30, curve: GLIDE },
    { at: 0.4, y: 0.02, x: 0, zoom: 0.85, rotate: 35 },
    { at: 0.75, y: 0, x: 0.02, zoom: 1.05, rotate: -8 },
  ]
  cube('Cubo: cara de arriba', '#ff9a1e', [[0.5, 0.44], [0.536, 0.473], [0.5, 0.506], [0.464, 0.473]], flight)
  cube('Cubo: cara izquierda', '#e8420a', [[0.464, 0.473], [0.5, 0.506], [0.5, 0.566], [0.464, 0.533]], flight)
  cube('Cubo: cara derecha', '#ff6a12', [[0.536, 0.473], [0.5, 0.506], [0.5, 0.566], [0.536, 0.533]], flight)
  figure('Flecha que cruza', [[0.2, 0.83], [0.29, 0.74], [0.26, 0.82], [0.245, 0.79]], '#ff9a4a', 0.5, 0.75, [{ at: 0.5, x: -0.08, y: 0.1, opacity: 0 }, { at: 0.62, opacity: 1 }, { at: 0.75, x: 0.12, y: -0.12, opacity: 0.2 }], {}, glow('#ff6a12', 0.02, 2))

  /** El destello rojo con su anillo: abre cada bloque. */
  const burst = (name: string, from: number, to: number) => {
    put(`${name}: rojo`, box(W + 0.04, 1.04, 0.5, 0.5, '#6e1608'), from, to, [{ at: from, opacity: 1 }, { at: to, opacity: 0 }])
    put(`${name}: luz`, dot(0.5, 0.5, 0.5, '#ff4a0a', {}, blur(0.09)), from, to, [{ at: from, zoom: 0.4, curve: GLIDE }, { at: to, zoom: 1.5, opacity: 0 }])
    put(`${name}: anillo`, dot(0.5, 0.5, 0.5, '#c8300c', { fill: false, stroke: 0.016 }, blur(0.008)), from, to, [{ at: from, zoom: 0.3, curve: GLIDE }, { at: to, zoom: 2.1, opacity: 0 }])
  }
  burst('Estallido', 0.75, 1.08)
  put('Marca: halo', dot(0.2, 0.5, 0.5, '#ffffff', {}, blur(0.06)), 0.75, 1.55, [{ at: 0.75, opacity: 0.5, zoom: 1.4 }, { at: 1.05, opacity: 0.1, zoom: 0.8 }, { at: 1.35, opacity: 0.15 }, { at: 1.46, opacity: 0.9, zoom: 1.2 }, { at: 1.55, opacity: 0.2 }])
  mark('Marca', 0.5, 0.5, 0.09, '#ffffff', 0.78, 1.55, [{ at: 0.78, zoom: 1.35, curve: GLIDE }, { at: 1.15, zoom: 1 }, { at: 1.55, zoom: 1.05 }], {}, glow('#ffd9c2', 0.02, 1.4), 1.1)

  // ---------- 2. La ventana: se acerca a la lista y se aleja hasta verla entera ----------
  // La ventana se dibuja a tamaño completo y la «cámara» es una guía que la amplía.
  /** Para ver el punto (px, py) de la ventana en el centro del cuadro con ese acercamiento. */
  const look = (at: number, px: number, py: number, zoom: number, curve?: Bezier): Move => ({
    at,
    x: -(px - 0.5) * zoom,
    y: -(py - 0.5) * zoom,
    zoom,
    ...(curve ? { curve } : {}),
  })
  const camera = guide('cámara de la ventana', 1.55, 5.8, [
    look(1.55, 0.02, 0.2, 3.2, GLIDE),
    look(1.95, 0.08, 0.22, 2.9),
    look(2.25, 0.11, 0.26, 3.2, GLIDE),
    look(2.75, 0.4, 0.4, 1.36),
    look(3.6, 0.46, 0.45, 1.22),
    look(4.5, 0.5, 0.49, 1.12),
    look(5.4, 0.5, 0.51, 1.08),
    look(5.8, 0.5, 0.51, 1.1),
  ])
  const win = (name: string, title: Title, from = 1.55, moves: Move[] = []) => put(name, title, from, 5.8, moves, camera)
  win('Ventana: fondo', box(0.95 * W, 0.92, 0.5, 0.52, '#0e0f10', { corner: 0.03, stroke: 0.0016 }, { outline: '#34353a' }))
  win('Ventana: botones', shape({ kind: 'free', width: 0.07, height: 0.013, closed: true, smooth: false, points: [0, 1, 2].flatMap((i): [number, number][] => {
    const cx = -0.4 + i * 0.4
    return [[cx, 0], ...Array.from({ length: 9 }, (_, k): [number, number] => [cx + Math.cos((k * Math.PI) / 4) * 0.093, Math.sin((k * Math.PI) / 4) * 0.5]), [cx, 0]]
  }) }, 0.072, 0.095, '#6c6d72'))
  win('Ventana: título', words(BRAND.replace('TU APP', 'Tu App'), 0.5, 0.095, 0.022, SOFT))
  win('Ventana: líneas', shape({ kind: 'custom', width: 0.93 * W, height: 0.8, fill: false, stroke: 0.0014, smooth: false, points: [[-0.5, -0.5], [0.5, -0.5], [0.5, -0.5], [-0.26, -0.5], [-0.26, 0.5], [-0.26, -0.5], [0.054, -0.5], [0.054, 0.5], [0.054, -0.5]] }, 0.5, 0.53, '#232428'))

  // La lista de tareas, a la izquierda.
  mark('Ventana: marca', 0.062, 0.165, 0.026, '#ffffff', 1.55, 5.8, [], camera, glow('#ffffff', 0.01, 1))
  win('Lista: cabecera', left('IN PROGRESS 3', 0.048, 0.225, 0.02, SOFT))
  win('Lista: fila marcada', box(0.215 * W, 0.092, 0.147, 0.31, '#232220', { corner: 0.1 }))
  /** Varias líneas separadas `gap` del alto, con la del medio en `y`. */
  const lines = (values: string[], x: number, y: number, gap: number, size: number, color = INK, more: Partial<Title> = {}) =>
    left(values.join('\n'), x, y, size, color, { leading: gap / size, ...more })
  win('Lista: giros', words('✳\n✳\n✳', 0.056, 0.408, 0.026, '#bdbab4', { leading: 0.1 / 0.026 }))
  win('Lista: tareas', lines(['Build Landing Page', 'Analyze Tab vs Agent Usag...', 'Bioinformatics Tools'], 0.075, 0.392, 0.1, 0.022, INK, { bold: true }))
  win('Lista: estados', lines(['Reading docs', 'Fetching data'], 0.075, 0.378, 0.1, 0.019, SOFT))
  /** «+135 -21 · Bioinformatics Tools», cada color en su capa. */
  const totals = (name: string, x: number, y: number, size: number, add: (n: string, t: Title) => void) => {
    const after = (value: string) => (wide(value) * size) / W
    add(`${name}: sumas`, left('+135', x, y, size, '#3ecf6e'))
    add(`${name}: restas`, left('-21', x + after('+135 '), y, size, '#ef5a6f'))
    add(`${name}: proyecto`, left('· Bioinformatics Tools', x + after('+135 -21  '), y, size, SOFT))
  }
  totals('Lista', 0.075, 0.528, 0.019, (n, t) => win(n, t))

  // La conversación, en el centro: va apareciendo.
  win('Chat: encabezado', left('Build Landing Page', 0.27, 0.17, 0.023, INK, { bold: true }), 2.25)
  win('Chat: caja de la petición', box(0.31 * W, 0.092, 0.43, 0.248, '#151617', { corner: 0.14 }), 2.4)
  win('Chat: petición', left('make a landing page based on attached docs\nexplaining what we do', 0.285, 0.248, 0.022, INK, { bold: true, leading: 1.4, ...typing(0.5) }), 2.4)
  const step = (name: string, value: string, y: number, from: number, color = SOFT, size = 0.019, more: Partial<Title> = {}) =>
    win(`Chat: ${name}`, left(value, 0.285, y, size, color, { ...typing(0.2), ...more }), from)
  step('lecturas', 'Read about-acme.md\nRead brand-guidelines.pdf\nThought 6s', 0.36, 2.8, SOFT, 0.019, { leading: 0.035 / 0.019, ...typing(0.55, 'type-line') })
  step('plan', "I'll create a minimal, serif-based landing page that\nmatches your brand voice.", 0.455, 3.5, INK, 0.021, { bold: true, leading: 1.4, ...typing(0.45, 'type-word') })
  // Los dos archivos cambiados.
  win('Chat: cajas de archivo', shape({ kind: 'free', width: 0.31 * W, height: 0.108, closed: true, smooth: false, points: [[-0.5, -0.5], [0.5, -0.5], [0.5, -0.06], [-0.5, -0.06], [-0.5, -0.5], [-0.5, 0.06], [0.5, 0.06], [0.5, 0.5], [-0.5, 0.5], [-0.5, 0.06], [-0.5, -0.5]] }, 0.43, 0.575, '#17181a'), 3.75)
  win('Chat: archivos', lines(['▯ app/page.tsx', '▯ app/globals.css'], 0.29, 0.575, 0.06, 0.019), 3.75)
  win('Chat: cambios', lines(['+52 -0', '+16 -0'], 0.29 + (wide('▯ app/globals.css') * 0.019) / W + 0.008, 0.575, 0.06, 0.019, '#3ecf6e'), 3.95)
  step('hecho', 'Done. Fonts preload in the head, critical CSS is\ninlined, and I added a color-scheme meta tag so\ndark mode renders instantly without flash. 280ms\nfirst paint.', 0.715, 4.2, INK, 0.019, { leading: 1.45, ...typing(0.9, 'type-word') })
  win('Chat: caja de escribir', box(0.31 * W, 0.1, 0.43, 0.895, '#141516', { corner: 0.16 }), 4.4)
  win('Chat: pista y modo', lines(['Plan, search, build anything...', '∞ Agent ˅    Composer 1.5 ˅'], 0.285, 0.896, 0.043, 0.018, SOFT), 4.4)

  // El código que se escribe, a la derecha: una capa por color, con las líneas en su sitio.
  const CODE: [color: string, name: string, glowColor: string, lines: string[]][] = [
    ['#6fd6c8', 'importación', '#2fbfae', ['import { BrandLogoSvg } from "@/components";', '', 'export default function Home() {', '  return (']],
    ['#e79ad8', 'etiquetas', '#b44aa6', ['', '', '', '', '    <main className="font-serif min-h-screen', '      px-6 py-8">', '      <a href="https://tumarca.com" aria-label="', '        className="mb-8">', '        <BrandLogoSvg className="h-12 w-12" />', '      </a>', '', '      <div className="flex-1 max-w-[48ch] text-lg', '        leading-relaxed">', '        <p className="indent-[0.1rem]">']],
    ['#f2c94c', 'párrafo', '#c99a12', [...Array(14).fill(''), "          We're an applied research lab working on the", '          future of programming. We are a group of', '          researchers, engineers and technologists', "          at the edge of what's useful and possible.", '        </p>', '', '        <p className="mt-4">We have much to learn, try,', '          and build.', '        </p>']],
    ['#e79ad8', 'cierre', '#b44aa6', [...Array(23).fill(''), '        <a', '          href="/careers" className="mt-4 underline">', '          Join our team →', '        </a>', '      </div>', '    </main>', '  );', '}']],
  ]
  const CODE_SIZE = 0.0208
  const CODE_STEP = 1.38
  win('Código: barra', left('←   →   ↻      http://localhost:3000', 0.58, 0.17, 0.018, SOFT), 3.3)
  const starts = [3.55, 3.9, 4.35, 4.85]
  CODE.forEach(([color, name, glowColor, rows], i) => {
    const longest = Math.max(...rows.map((l) => l.length))
    const height = rows.length * CODE_SIZE * CODE_STEP
    win(
      `Código: ${name}`,
      text(rows.join('\n'), 0.568 + (longest * 0.55 * CODE_SIZE) / (2 * W), 0.215 + height / 2, CODE_SIZE, color, {
        font: MONO,
        align: 'left',
        leading: CODE_STEP,
        ...typing(0.75, 'type-line'),
        ...glow(glowColor, 0.012, 0.7),
      }),
      starts[i],
    )
  })

  // ---------- 3. La lista, de cerca: se revisan las tareas y empieza otra ----------
  const near = guide('cámara de la lista', 5.8, 7.95, [
    { at: 5.8, zoom: 1, curve: GLIDE },
    { at: 6.4, zoom: 1.04, curve: SNAP },
    { at: 6.85, y: -0.5, zoom: 1.06, curve: GLIDE },
    { at: 7.95, y: -0.53, zoom: 1.1 },
  ])
  const close = (name: string, title: Title, from = 5.8, to = 7.95, moves: Move[] = []) => put(name, title, from, to, moves, near)
  close('Cerca: panel', box(0.45 * W, 1.7, 0.32, 0.85, '#101112'))
  close('Cerca: separación', box(0.002, 1.7, 0.545, 0.85, '#26272b'))
  mark('Cerca: marca', 0.17, 0.09, 0.04, '#ffffff', 5.8, 6.85, [], near)
  close('Cerca: cabecera', left('READY FOR REVIEW 3', 0.135, 0.19, 0.036, SOFT), 5.8, 6.85)
  // El resalte baja por las filas.
  close('Cerca: resalte', box(0.41 * W, 0.17, 0.32, 0.31, '#8a7a4a', { corner: 0.04 }, glow('#c9a94a', 0.03, 1)), 5.92, 6.75, [
    { at: 5.92, opacity: 0, curve: GLIDE },
    { at: 6.02, opacity: 0.85 },
    { at: 6.22, y: 0.17, opacity: 0.85, curve: GLIDE },
    { at: 6.45, y: 0.34, opacity: 0.9 },
    { at: 6.75, y: 0.34, opacity: 0 },
  ])
  close('Cerca: aros', words('○\n○\n○', 0.152, 0.48, 0.05, '#d9d6d0', { leading: 0.17 / 0.05 }))
  close('Cerca: vistos', words('✓\n✓\n✓', 0.152, 0.48, 0.024, '#d9d6d0', { leading: 0.17 / 0.024, ...typing(0.6, 'type-line') }), 6.05)
  close('Cerca: tareas', lines(['Build Landing Page', 'Analyze Tab vs Agent Usag...', 'Bioinformatics Tools'], 0.178, 0.475, 0.17, 0.04, INK, { bold: true }))
  close('Cerca: estados', lines(['Reading docs', 'Fetching data'], 0.178, 0.45, 0.17, 0.032, SOFT))
  totals('Cerca', 0.178, 0.705, 0.032, (n, t) => close(n, t))
  // Un texto no se puede colocar fuera del cuadro: va donde queda al subir y se engancha desde ahí.
  const below = { follow: { ...near.follow, y: near.follow.y - 0.5 } }
  const later = (name: string, title: Title, from = 5.8, to = 7.95, moves: Move[] = []) => put(name, title, from, to, moves, below)
  later('Cerca: en marcha', left('IN PROGRESS 1', 0.135, 0.4, 0.036, SOFT))
  later('Cerca: fila nueva', box(0.41 * W, 0.17, 0.32, 0.53, '#1d1d1d', { corner: 0.04 }))
  later('Cerca: giro nuevo', words('✳', 0.152, 0.5, 0.045, '#d9d6d0'), 6.75)
  later('Cerca: plan', left('Plan Mission Control', 0.178, 0.5, 0.04, INK, { bold: true, ...typing(0.35) }), 6.75)
  later('Cerca: generando', left('Generating plan', 0.178, 0.565, 0.032, SOFT), 7.05)
  later('Cerca: brillo del plan', left('Plan Mission Control', 0.178, 0.5, 0.04, '#ffffff', { bold: true, ...glow('#ffffff', 0.025, 3) }), 7.65, 7.95, [{ at: 7.65, opacity: 0 }, { at: 7.9, opacity: 1 }])
  close('Cerca: chat', left("make a landing pa\nexplaining what w\n\nRead about-acme.m\nRead brand-guidelin\n\nThought 6s\n\nI'll create a minima\nmatches your bran", 0.575, 0.42, 0.038, INK, { leading: 1.5 }))
  later('Cerca: cajas de archivo', shape({ kind: 'free', width: 0.2 * W, height: 0.2, closed: true, smooth: false, points: [[-0.5, -0.5], [0.5, -0.5], [0.5, -0.1], [-0.5, -0.1], [-0.5, -0.5], [-0.5, 0.1], [0.5, 0.1], [0.5, 0.5], [-0.5, 0.5], [-0.5, 0.1], [-0.5, -0.5]] }, 0.665, 0.465, '#17181a'))
  later('Cerca: archivos', left('▯ app/page.tsx\n\n▯ app/globals.css\n\n\nDone. Fonts prel\ninlined, and I add\ndark mode rend\nfirst paint.', 0.575, 0.64, 0.038, INK, { leading: 1.5 }))

  // ---------- 4. La caja de pedir, entre estelas naranjas ----------
  burst('Segundo estallido', 7.95, 8.4)
  redLight('Resplandor tras la caja', 8.0, 11.75, 0.5, 0.5, 0.55, 0.28)
  const streak = (n: number, x: number, y: number, size: number, turn: number, from: number, to: number, color: string) =>
    put(`Estela ${n}`, shape({ kind: 'custom', width: size, height: size, fill: false, stroke: 0.017, smooth: true, points: [[-0.5, 0.1], [-0.2, -0.35], [0.2, -0.45], [0.5, -0.2]] }, x, y, color, glow('#ff5a0a', 0.018, 3)), from, to, [
      { at: from, rotate: turn - 70, x: -0.03 },
      { at: to - 0.18, rotate: turn + 50, x: 0.03, y: 0.02 },
      { at: to, rotate: turn + 90, x: 0.05, y: 0.03, opacity: 0 },
    ], {}, 'linear')
  streak(1, 0.2, 0.14, 0.2, -20, 8.0, 8.75, '#ff8a2a')
  streak(2, 0.34, 0.1, 0.17, 60, 8.0, 8.7, '#ff6a1a')
  streak(3, 0.47, 0.1, 0.22, 20, 8.0, 8.5, '#ffd9a0')
  streak(4, 0.3, 0.25, 0.14, 120, 8.7, 9.15, '#ffd9b0')
  streak(5, 0.4, 0.12, 0.13, -80, 8.75, 9.1, '#ff6a1a')

  // La caja: se asienta, se acerca para elegir el modo y vuelve.
  const ask = guide('cámara de la caja', 8.0, 11.75, [
    { at: 8.0, y: -0.02, zoom: 1.06, curve: GLIDE },
    { at: 8.7, zoom: 1, y: -0.04 },
    { at: 9.5, zoom: 0.98, y: -0.02, curve: SNAP },
    { at: 9.9, zoom: 2.05, x: 0.28, y: 0.2, curve: GLIDE },
    { at: 10.95, zoom: 2.1, x: 0.28, y: 0.2, curve: SNAP },
    { at: 11.2, zoom: 1.02, y: -0.03 },
    { at: 11.75, zoom: 0.96, y: -0.02 },
  ])
  const inBox = (name: string, title: Title, from: number, to = 11.75, moves: Move[] = []) => put(name, title, from, to, moves, ask)
  inBox('Caja: fondo', box(0.56 * W, 0.21, 0.5, 0.42, '#141211', { corner: 0.14 }), 8.0)
  inBox('Caja: borde naranja', box(0.56 * W, 0.21, 0.5, 0.42, ORANGE, { corner: 0.14, fill: false, stroke: 0.004 }, glow(ORANGE, 0.02, 2)), 8.0, 8.8, [{ at: 8.0, opacity: 1 }, { at: 8.8, opacity: 0.1 }])
  inBox('Caja: borde', box(0.56 * W, 0.21, 0.5, 0.42, '#2c2926', { corner: 0.14, fill: false, stroke: 0.002 }), 8.6)
  inBox('Caja: texto', left('Mission control interface', 0.245, 0.375, 0.046, INK, { bold: true, ...typing(0.6) }), 8.7)
  inBox('Caja: texto encendido', left('Mission control interface', 0.245, 0.375, 0.046, '#ffd2b0', { bold: true, ...typing(0.6), ...glow(ORANGE, 0.025, 2) }), 8.7, 9.45, [{ at: 8.7, opacity: 1 }, { at: 9.45, opacity: 0 }])
  inBox('Caja: píldora del modo', box(0.095 * W, 0.058, 0.29, 0.472, '#262320', { corner: 1 }), 9.15, 11.1)
  inBox('Caja: modo Agent', left('∞  Agent  ˅', 0.255, 0.472, 0.032, INK), 9.15, 11.1)
  inBox('Caja: modelo', left('Composer 1.5  ˅', 0.35, 0.472, 0.032, INK), 9.35)
  inBox('Caja: enviar', dot(0.056, 0.752, 0.472, '#4a4642'), 9.4, 11.15)
  inBox('Caja: flecha', words('↑', 0.752, 0.47, 0.038, '#ffffff', { bold: true }), 9.4)
  // El menú de modos, que sube desde la píldora.
  const menu = (name: string, title: Title, from = 9.8, to = 11.05, moves: Move[] = []) =>
    inBox(name, title, from, to, [{ at: from, y: 0.04, opacity: 0, curve: GLIDE }, { at: from + 0.2, y: 0, opacity: 1 }, ...moves])
  menu('Menú: fondo', box(0.185 * W, 0.26, 0.333, 0.29, '#191715', { corner: 0.12 }))
  menu('Menú: fila elegida', box(0.17 * W, 0.054, 0.333, 0.197, '#24211e', { corner: 0.35 }), 9.8, 10.55)
  menu('Menú: fila Plan', box(0.17 * W, 0.054, 0.333, 0.255, '#2b2724', { corner: 0.35 }), 10.45, 11.05)
  menu('Menú: dibujos', words('∞\n≔\n✱\n▢', 0.262, 0.284, 0.03, INK, { leading: 0.058 / 0.03 }))
  menu('Menú: opciones', lines(['Agent', 'Plan', 'Debug', 'Ask'], 0.282, 0.284, 0.058, 0.03))
  menu('Menú: visto en Agent', words('✓', 0.405, 0.197, 0.03, INK), 9.8, 10.55)
  menu('Menú: visto en Plan', words('✓', 0.405, 0.255, 0.03, '#ffffff', glow('#ffffff', 0.016, 2)), 10.55, 11.05)

  // Elegido «Plan»: la píldora y el botón se encienden y la caja se tiñe.
  inBox('Caja: píldora Plan', box(0.082 * W, 0.058, 0.283, 0.472, '#4a2c08', { corner: 1 }, glow('#ff9a14', 0.02, 2)), 11.1)
  inBox('Caja: modo Plan', left('≔  Plan  ˅', 0.253, 0.472, 0.032, '#ffb02e', { bold: true }), 11.1)
  inBox('Caja: enviar encendido', dot(0.056, 0.752, 0.472, '#ff9a14', {}, glow('#ff9a14', 0.025, 2)), 11.15)
  inBox('Caja: flecha encendida', words('↑', 0.752, 0.47, 0.038, '#2a1400', { bold: true }), 11.15)
  inBox('Caja: tinte', box(0.56 * W, 0.21, 0.5, 0.42, '#b4461a', { corner: 0.14 }), 11.45, 11.75, [{ at: 11.45, opacity: 0 }, { at: 11.7, opacity: 0.5 }])

  // ---------- 5. Cierre: estallido, marca y nombre ----------
  burst('Último estallido', 11.75, 12.05)
  put('Cierre: halo', dot(0.22, 0.5, 0.34, '#ffffff', {}, blur(0.06)), 11.85, 12.4, [{ at: 11.85, opacity: 0.8 }, { at: 12.4, opacity: 0 }])
  // La marca aparece en el centro y se aparta para dejar sitio al nombre.
  const side = guide('marca que se aparta', 11.8, SECONDS, [{ at: 11.8, zoom: 1.25, curve: GLIDE }, { at: 12.1, zoom: 1, x: 0, curve: GLIDE }, { at: 12.45, x: -0.14 }], 0.5, 0.34)
  mark('Cierre: marca', 0.5, 0.34, 0.062, '#ffffff', 11.8, SECONDS, [], side, glow('#ffffff', 0.016, 1), 12.08)
  put('Cierre: nombre', words(BRAND, 0.535, 0.34, 0.105, '#ffffff', { bold: true, ...typing(0.35), ...glow('#ffffff', 0.012, 0.8) }), 12.12, SECONDS)

  return { ratio: '16:9', seconds: SECONDS, items: made, sounds: [], original: 'Que se sienta premium' }
}
