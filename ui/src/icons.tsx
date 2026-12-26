/**
 * Los iconos de la interfaz, dibujados para la aplicación: trazo fino, puntas redondas y esquinas muy
 * suaves, todos sobre una rejilla de 24. Se usan como componentes: <Play size={14} />.
 * Para uno nuevo: una línea con `draw`, con ese mismo aire.
 */
import { cloneElement, type ReactElement, type ReactNode, type SVGProps } from 'react'

export type IconProps = Omit<SVGProps<SVGSVGElement>, 'ref'> & { size?: number }
export type Icon = (props: IconProps) => ReactElement

/** En pequeño el trazo engorda un poco para que no se pierda. */
const weight = (size: number) => (size <= 14 ? 1.8 : 1.65)

function draw(name: string, body: ReactNode, extra = ''): Icon {
  return function Drawn({ size = 24, strokeWidth, className, ...rest }: IconProps) {
    return (
      <svg
        className={['glyph', `glyph-${name}`, extra, className].filter(Boolean).join(' ')}
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth ?? weight(size)}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        {...rest}
      >
        {body}
      </svg>
    )
  }
}

/* Las piezas con las que se dibuja. */
const P = (d: string) => <path d={d} />
const R = (x: number, y: number, width: number, height: number, rx: number) => <rect x={x} y={y} width={width} height={height} rx={rx} />
const C = (cx: number, cy: number, r: number) => <circle cx={cx} cy={cy} r={r} />
const dot = (cx: number, cy: number, r = 1.1) => <circle cx={cx} cy={cy} r={r} fill="currentColor" stroke="none" />
const all = (...parts: ReactElement[]) => <>{parts.map((part, n) => cloneElement(part, { key: n }))}</>
const path = (name: string, d: string) => draw(name, P(d))

const FOLDER =
  'M3.2 8.3c0-2.3 1.55-3.9 3.85-3.9h2c.95 0 1.65.32 2.28 1.02l.8.9h4.75c2.35 0 3.92 1.62 3.92 3.92v5.35c0 2.5-1.7 4.15-4.2 4.15H7.4c-2.5 0-4.2-1.65-4.2-4.15z'
const FILE = 'M13.2 3H9C6.5 3 5 4.5 5 7v10c0 2.5 1.5 4 4 4h6c2.5 0 4-1.5 4-4V8.8zm0 .2v2.9c0 1.7 1 2.7 2.7 2.7h2.9'
const TRAY = 'M4.5 15.5v.8c0 2.4 1.5 3.9 3.9 3.9h7.2c2.4 0 3.9-1.5 3.9-3.9v-.8'
const SPEAKER = 'M11.2 5.2c.9-.8 2.3-.2 2.3 1v11.6c0 1.2-1.4 1.8-2.3 1l-3.7-3.3H5.8c-1.4 0-2.3-.9-2.3-2.3v-2.4c0-1.4.9-2.3 2.3-2.3h1.7z'
const STAR =
  'M10.9 3.9c.45-.9 1.75-.9 2.2 0l2 4.2 4.6.65c1 .15 1.4 1.4.7 2.1l-3.35 3.25.8 4.6c.17 1-.88 1.75-1.78 1.28L12 17.8l-4.1 2.18c-.9.47-1.95-.29-1.78-1.28l.8-4.6-3.35-3.25c-.72-.7-.32-1.95.68-2.1l4.6-.65z'
const FACE = C(12, 12, 8.7)
const LENS = C(10.8, 10.8, 6.8)

/* ——— Los módulos de la barra ——— */

export const MediaStack = draw('media', all(P('M7.2 3.9h8.4c3.2 0 5.2 2 5.2 5.2v5.6'), R(3, 7.3, 14.4, 13, 4.6), P('M8.4 11.4c0-.64.64-.98 1.18-.64l3.82 2.4c.49.31.49 1 0 1.31l-3.82 2.4c-.54.34-1.18 0-1.18-.64z')))
export const AudioLines = path('audio', 'M3.6 10v4M7.8 6.5v11M12 3.5v17M16.2 7.5v9M20.4 10v4')
export const Type = path('type', 'M5.2 8.4v-.8c0-1.5 1-2.5 2.5-2.5h8.6c1.5 0 2.5 1 2.5 2.5v.8M12 5.2v13.6M9.2 18.9h5.6')
export const Captions = draw('captions', all(R(3, 4.6, 18, 14.8, 5.4), P('M7.2 12.4h3.2M13.8 12.4h3M7.2 15.8h6.6M17 15.8h-.1')))
export const Transition = draw('transition', all(R(3.2, 3.2, 12.2, 12.2, 4.4), R(8.6, 8.6, 12.2, 12.2, 4.4)))
export const Sparkles = path('sparkles', 'M10 3.6c.65 4.35 2.55 6.25 6.9 6.9-4.35.65-6.25 2.55-6.9 6.9-.65-4.35-2.55-6.25-6.9-6.9 4.35-.65 6.25-2.55 6.9-6.9zM17.6 14.4c.32 2.05 1.15 2.9 3.2 3.2-2.05.32-2.88 1.15-3.2 3.2-.32-2.05-1.15-2.88-3.2-3.2 2.05-.3 2.88-1.15 3.2-3.2z')
export const Shapes = draw('shapes', all(P('M10.65 3.9c.6-1 2.1-1 2.7 0l2.9 4.9c.62 1.05-.13 2.35-1.35 2.35H9.1c-1.22 0-1.97-1.3-1.35-2.35z'), C(7.4, 17, 3.9), R(13.2, 13.1, 7.8, 7.8, 2.7)))
export const Sphere = draw('sphere', all(C(12, 12, 8.7), P('M7.3 10.6c.45-1.65 1.65-2.85 3.3-3.3'), <path d="M4.1 14.2c4.5 2.7 11.3 2.7 15.8 0" opacity="0.55" />))
/** Un círculo que avanza dejando su rastro; se mueve al señalarlo (ver `.motion-icon`). */
export const Motion = draw(
  'motion',
  <>
    <g className="trail">
      <path d="M7 7.9H3.8M5.6 12H2.8M7 16.1H3.8" />
    </g>
    <circle className="ball" cx="15.4" cy="12" r="5.6" />
  </>,
  'motion-icon',
)
export const Video = draw('video', all(R(2.8, 6.2, 13.4, 11.6, 4.2), P('M16.2 10.3l3.1-2c.85-.55 1.95.06 1.95 1.07v5.26c0 1.01-1.1 1.62-1.95 1.07l-3.1-2z'), dot(6.9, 10.1, 0.8)))
export const Blocks = draw('blocks', all(R(3.3, 3.3, 7.6, 7.6, 2.8), C(17, 7.1, 3.85), R(3.3, 13.1, 7.6, 7.6, 2.8), R(13.1, 13.1, 7.6, 7.6, 2.8)))
export const Blend = draw('blend', all(C(12, 8.7, 5.3), C(8.4, 15, 5.3), C(15.6, 15, 5.3)))
export const Templates = draw('templates', all(P(FOLDER), P('M12 9.8c.35 2 1.2 2.85 3.2 3.2-2 .35-2.85 1.2-3.2 3.2-.35-2-1.2-2.85-3.2-3.2 2-.35 2.85-1.2 3.2-3.2z')))
/** Los signos de una etiqueta con su barra: el módulo «Código» (el mismo de la web). */
export const Code = path('code', 'M8.3 7.6 4.6 11.1c-.5.5-.5 1.3 0 1.8l3.7 3.5M15.7 7.6l3.7 3.5c.5.5.5 1.3 0 1.8l-3.7 3.5M13.3 5.6l-2.6 12.8')
/** Un enchufe con su cable: el módulo «Plugins». */
export const Plug = draw('plug', all(P('M9.2 3.6v3.9M14.8 3.6v3.9'), R(5.9, 7.5, 12.2, 6.9, 3.1), P('M12 14.4v2.2c0 2.1-1.5 3.8-3.7 3.8')))

/* ——— Flechas y puntas ——— */

export const ArrowUp = path('arrow-up', 'M12 19.5V5M6.4 10.6l4.5-4.7c.6-.6 1.6-.6 2.2 0l4.5 4.7')
export const ArrowDown = path('arrow-down', 'M12 4.5V19M6.4 13.4l4.5 4.7c.6.6 1.6.6 2.2 0l4.5-4.7')
export const ArrowLeft = path('arrow-left', 'M19.5 12H5M10.6 6.4l-4.7 4.5c-.6.6-.6 1.6 0 2.2l4.7 4.5')
export const ArrowRight = path('arrow-right', 'M4.5 12H19M13.4 6.4l4.7 4.5c.6.6.6 1.6 0 2.2l-4.7 4.5')
export const ArrowUpLeft = path('arrow-up-left', 'M17.5 17.5L7 7M6.5 15V7.8c0-.8.5-1.3 1.3-1.3H15')
export const ArrowUpRight = path('arrow-up-right', 'M6.5 17.5L17 7M17.5 15V7.8c0-.8-.5-1.3-1.3-1.3H9')
export const ArrowDownLeft = path('arrow-down-left', 'M17.5 6.5L7 17M6.5 9v7.2c0 .8.5 1.3 1.3 1.3H15')
export const ArrowDownRight = path('arrow-down-right', 'M6.5 6.5L17 17M17.5 9v7.2c0 .8-.5 1.3-1.3 1.3H9')
export const ArrowDownToLine = path('arrow-down-to-line', 'M12 3.5v12M6.8 10.6l4.1 4.3c.6.6 1.6.6 2.2 0l4.1-4.3M5 20.5h14')
export const ArrowLeftToLine = path('arrow-left-to-line', 'M3.5 5v14M20.5 12H8.5M13.4 6.8l-4.3 4.1c-.6.6-.6 1.6 0 2.2l4.3 4.1')
export const ArrowRightToLine = path('arrow-right-to-line', 'M20.5 5v14M3.5 12h12M10.6 6.8l4.3 4.1c.6.6.6 1.6 0 2.2l-4.3 4.1')
export const ArrowLeftRight = path('arrow-left-right', 'M7.8 4.2L4.4 7.1c-.6.5-.6 1.3 0 1.8l3.4 2.9M4.5 8H20M16.2 12.2l3.4 2.9c.6.5.6 1.3 0 1.8l-3.4 2.9M19.5 16H4')
export const ArrowDownUp = path('arrow-down-up', 'M8 4v15M4.5 15.8L7 18.6c.5.6 1.5.6 2 0l2.5-2.8M16 20V5M12.5 8.2L15 5.4c.5-.6 1.5-.6 2 0l2.5 2.8')
export const ArrowDownAZ = path('arrow-down-az', 'M7 4v15M3.5 15.8L6 18.6c.5.6 1.5.6 2 0l2.5-2.8M14.6 10l2.3-5.4c.2-.5.8-.5 1 0l2.3 5.4M15.4 8.3h4M15 14h4.6L15 20h4.8')
export const ChevronUp = path('chevron-up', 'M6.2 14.6l4.7-4.7c.6-.6 1.6-.6 2.2 0l4.7 4.7')
export const ChevronDown = path('chevron-down', 'M6.2 9.4l4.7 4.7c.6.6 1.6.6 2.2 0l4.7-4.7')
export const ChevronLeft = path('chevron-left', 'M14.6 6.2l-4.7 4.7c-.6.6-.6 1.6 0 2.2l4.7 4.7')
export const ChevronRight = path('chevron-right', 'M9.4 6.2l4.7 4.7c.6.6.6 1.6 0 2.2l-4.7 4.7')
export const MoveHorizontal = path('move-horizontal', 'M3.5 12h17M7 8.5l-3 2.6c-.5.5-.5 1.3 0 1.8l3 2.6M17 8.5l3 2.6c.5.5.5 1.3 0 1.8l-3 2.6')
export const MoveVertical = path('move-vertical', 'M12 3.5v17M8.5 7l2.6-3c.5-.5 1.3-.5 1.8 0l2.6 3M8.5 17l2.6 3c.5.5 1.3.5 1.8 0l2.6-3')
export const Maximize2 = path('maximize', 'M14 4h3.5C19.1 4 20 4.9 20 6.5V10M20 4l-6 6M10 20H6.5C4.9 20 4 19.1 4 17.5V14M4 20l6-6')
export const Undo2 = path('undo', 'M8.5 5L5.1 8.1c-.6.5-.6 1.3 0 1.8L8.5 13M5 9h9.5c3.3 0 5.5 2.2 5.5 5.2s-2.2 5.3-5.5 5.3H11')
export const Redo2 = path('redo', 'M15.5 5l3.4 3.1c.6.5.6 1.3 0 1.8L15.5 13M19 9H9.5C6.2 9 4 11.2 4 14.2s2.2 5.3 5.5 5.3H13')
export const RotateCcw = path('rotate', 'M5 8.5C6.4 6 9 4.3 12 4.3c4.3 0 7.7 3.4 7.7 7.7s-3.4 7.7-7.7 7.7c-3.8 0-6.9-2.7-7.6-6.3M4.4 4v3.6c0 .9.6 1.5 1.5 1.5h3.6')
export const RefreshCw = path('refresh', 'M19.5 11C19 7.3 15.9 4.5 12 4.5c-2.4 0-4.5 1.1-5.9 2.8M6 3.8v2.6c0 .8.5 1.2 1.2 1.2h2.6M4.5 13c.5 3.7 3.6 6.5 7.5 6.5 2.4 0 4.5-1.1 5.9-2.8M18 20.2v-2.6c0-.8-.5-1.2-1.2-1.2h-2.6')
export const Repeat = path('repeat', 'M4.5 11.5V10c0-2 1.5-3.5 3.5-3.5h11M16.5 3.9l2.6 2c.4.3.4.9 0 1.2l-2.6 2M19.5 12.5V14c0 2-1.5 3.5-3.5 3.5H5M7.5 20.1l-2.6-2c-.4-.3-.4-.9 0-1.2l2.6-2')
export const Shuffle = path('shuffle', 'M3.5 7h3c1.4 0 2.4.6 3.2 1.7l4.6 6.6c.8 1.1 1.8 1.7 3.2 1.7H20M3.5 17h3c1.4 0 2.4-.6 3.2-1.7l.5-.7M13.8 9.4l.5-.7c.8-1.1 1.8-1.7 3.2-1.7H20M17.8 4.5l2.3 1.9c.4.3.4.9 0 1.2l-2.3 1.9M17.8 14.5l2.3 1.9c.4.3.4.9 0 1.2l-2.3 1.9')

/* ——— Signos y avisos ——— */

export const Plus = path('plus', 'M12 5.5v13M5.5 12h13')
export const Minus = path('minus', 'M5.5 12h13')
export const X = path('x', 'M6.5 6.5l11 11M17.5 6.5l-11 11')
export const Check = path('check', 'M4.8 12.8l4 4c.6.6 1.4.6 2 0l8.4-8.9')
export const Ellipsis = draw('ellipsis', all(dot(5.5, 12, 1.4), dot(12, 12, 1.4), dot(18.5, 12, 1.4)))
export const Circle = draw('circle', FACE)
export const Square = draw('square', R(4, 4, 16, 16, 5.4))
export const Box = path('box', 'M10.6 3.4c.9-.5 1.9-.5 2.8 0l5.2 3c.9.5 1.4 1.4 1.4 2.4v6.4c0 1-.5 1.9-1.4 2.4l-5.2 3c-.9.5-1.9.5-2.8 0l-5.2-3C4.5 17.1 4 16.2 4 15.2V8.8c0-1 .5-1.9 1.4-2.4zM4.6 7.8L12 12l7.4-4.2M12 12v8.8')
export const Diamond = path('diamond', 'M10.4 4c.9-.9 2.3-.9 3.2 0L20 10.4c.9.9.9 2.3 0 3.2L13.6 20c-.9.9-2.3.9-3.2 0L4 13.6c-.9-.9-.9-2.3 0-3.2z')
export const Star = path('star', STAR)
export const CircleAlert = draw('circle-alert', all(FACE, P('M12 7.8v4.7'), dot(12, 16)))
export const CircleCheck = draw('circle-check', all(FACE, P('M8.2 12.3l2.2 2.2c.5.5 1.1.5 1.6 0l3.9-4.2')))
export const CircleHelp = draw('circle-help', all(FACE, P('M9.4 9.6c.3-1.4 1.3-2.2 2.7-2.2 1.6 0 2.7.9 2.7 2.3 0 2-2.8 2-2.8 3.8'), dot(12, 16.4)))
export const Info = draw('info', all(FACE, P('M12 11.3v5'), dot(12, 7.9)))
export const TriangleAlert = draw('triangle-alert', all(P('M10.2 4.8c.8-1.4 2.8-1.4 3.6 0l7 12.2c.8 1.4-.2 3.1-1.8 3.1H5c-1.6 0-2.6-1.7-1.8-3.1z'), P('M12 9v4.5'), dot(12, 16.7)))

/* ——— Las formas de las máscaras ——— */

export const MaskNone = draw('mask-none', all(FACE, P('M6 6l12 12')))
export const MaskRect = draw('mask-rect', R(3, 6, 18, 12, 4))
/** La máscara «Mitad» deja ver lo que queda por debajo de la línea. */
export const MaskHalf = draw('mask-half', all(R(4, 4, 16, 16, 5.4), <path d="M4 12h16v2.6c0 3.4-2 5.4-5.4 5.4H9.4C6 20 4 18 4 14.6z" fill="currentColor" />))
export const MaskBand = draw('mask-band', all(P('M3.5 5.5h17M3.5 18.5h17'), <rect x={3.5} y={9} width={17} height={6} rx={1.6} fill="currentColor" />))
export const Heart = path('heart', 'M12 19.8c-.5 0-8.3-4.6-8.3-10.4 0-2.8 2.1-4.8 4.6-4.8 1.6 0 2.9.8 3.7 2.1.8-1.3 2.1-2.1 3.7-2.1 2.5 0 4.6 2 4.6 4.8 0 5.8-7.8 10.4-8.3 10.4z')
export const MaskFree = draw('mask-free', all(P('M5.6 8.2l8.2-3.4 5 6.6-3.2 8-9.8-2.2z'), dot(5.6, 8.2, 1.7), dot(13.8, 4.8, 1.7), dot(18.8, 11.4, 1.7), dot(15.6, 19.4, 1.7), dot(5.8, 17.2, 1.7)))

/* ——— Reproducir y sonar ——— */

export const Play = path('play', 'M7.5 6c0-1.5 1.6-2.4 2.9-1.6l9 5.9c1.2.8 1.2 2.6 0 3.4l-9 5.9c-1.3.8-2.9-.1-2.9-1.6z')
export const Pause = draw('pause', all(R(6.4, 4.5, 3.8, 15, 1.9), R(13.8, 4.5, 3.8, 15, 1.9)))
export const SkipForward = path('skip-forward', 'M5 6.8c0-1.3 1.4-2.1 2.5-1.4l7.6 5.2c1 .7 1 2.1 0 2.8l-7.6 5.2c-1.1.7-2.5-.1-2.5-1.4zM19 5.5v13')
export const Rewind = path('rewind', 'M11.5 7.3v9.4c0 1.2-1.3 1.9-2.3 1.2L3 13.4c-.9-.7-.9-2.1 0-2.8l6.2-4.5c1-.7 2.3 0 2.3 1.2zM21 7.3v9.4c0 1.2-1.3 1.9-2.3 1.2l-6.2-4.5c-.9-.7-.9-2.1 0-2.8l6.2-4.5c1-.7 2.3 0 2.3 1.2z')
export const Volume2 = draw('volume', all(P(SPEAKER), P('M16.8 9.2c.7.8 1.1 1.7 1.1 2.8s-.4 2-1.1 2.8M19.5 6.8c1.4 1.4 2.2 3.2 2.2 5.2s-.8 3.8-2.2 5.2')))
export const VolumeX = draw('volume-off', all(P(SPEAKER), P('M17 9.5l5 5M22 9.5l-5 5')))
export const Mic = draw('mic', all(R(8.5, 3, 7, 11.5, 3.5), P('M5.5 11.5c0 3.8 2.7 6.3 6.5 6.3s6.5-2.5 6.5-6.3M12 18v3')))
export const Music = draw('music', all(P('M9.1 17.5V7.2c0-.9.5-1.6 1.4-1.8l7.4-1.8c1.1-.3 2.2.5 2.2 1.7v10.2'), C(6.4, 17.5, 2.7), C(17.4, 15.5, 2.7)))
export const Bolt = draw('bolt', P('M13 3.5 5.5 13.5H11l-1 7 7.5-10H12l1-7Z'))
export const Activity = path('activity', 'M3 12h3.2c.6 0 1-.3 1.2-.9l1.9-5.3c.3-.9 1.5-.9 1.8 0l3.8 12.4c.3.9 1.5.9 1.8 0l1.9-5.3c.2-.6.6-.9 1.2-.9H21')

/* ——— Ver, mirar y capturar ——— */

export const Eye = draw('eye', all(P('M2.9 12c1.9-4.2 5.1-6.3 9.1-6.3s7.2 2.1 9.1 6.3c-1.9 4.2-5.1 6.3-9.1 6.3S4.8 16.2 2.9 12z'), C(12, 12, 3)))
export const EyeOff = path('eye-off', 'M9.2 6.1c.9-.3 1.8-.4 2.8-.4 4 0 7.2 2.1 9.1 6.3-.5 1.2-1.2 2.2-2 3M6.2 7.8C4.8 8.8 3.7 10.2 2.9 12c1.9 4.2 5.1 6.3 9.1 6.3 1.6 0 3.1-.3 4.4-1M9.9 10c-.6.5-.9 1.2-.9 2 0 1.7 1.3 3 3 3 .8 0 1.5-.3 2-.9M4 4l16 16')
export const Camera = draw('camera', all(P('M7.3 6h1.1l1-1.4c.4-.6.9-.9 1.6-.9h2.2c.7 0 1.2.3 1.6.9l1 1.4h1c2.7 0 4.2 1.7 4.2 4.3v5.4c0 2.7-1.7 4.3-4.4 4.3H7.4C4.7 20 3 18.4 3 15.7v-5.4C3 7.7 4.6 6 7.3 6z'), C(12, 12.8, 3.5)))
export const Search = draw('search', all(LENS, P('M16 16l4.5 4.5')))
export const ZoomIn = draw('zoom-in', all(LENS, P('M16 16l4.5 4.5M8 10.8h5.6M10.8 8v5.6')))
export const ZoomOut = draw('zoom-out', all(LENS, P('M16 16l4.5 4.5M8 10.8h5.6')))
export const Crosshair = draw('crosshair', all(C(12, 12, 7.5), P('M12 2.5v4M12 17.5v4M2.5 12h4M17.5 12h4')))
export const Monitor = draw('monitor', all(R(3, 4, 18, 13, 4.5), P('M12 17v3.5M8.5 20.5h7')))
export const Smartphone = draw('smartphone', all(R(6.5, 2.8, 11, 18.4, 3.8), P('M10.5 17.8h3')))
export const Sun = draw('sun', all(C(12, 12, 4), P('M12 2.8v2M12 19.2v2M2.8 12h2M19.2 12h2M5.5 5.5l1.4 1.4M17.1 17.1l1.4 1.4M5.5 18.5l1.4-1.4M17.1 6.9l1.4-1.4')))
export const Moon = path('moon', 'M20 14.2c-1.1.5-2.2.7-3.4.7-4.4 0-7.6-3.2-7.6-7.5 0-1.2.3-2.4.8-3.4C6 5 3.5 8.3 3.5 12.2c0 4.8 3.7 8.3 8.4 8.3 3.8 0 7-2.5 8.1-6.3z')

/* ——— Archivos, carpetas y biblioteca ——— */

export const Film = draw('film', all(R(3.2, 3.8, 17.6, 16.4, 5), P('M8 4v16M16 4v16M3.4 9H8M3.4 15H8M16 9h4.6M16 15h4.6')))
export const Images = draw('images', all(R(7, 3.2, 13.8, 13.8, 4.4), P('M3.4 8v7.8c0 3 1.8 4.8 4.8 4.8H16M7.4 15l3.6-3.4c.7-.7 1.8-.7 2.5 0l1 1 2-2c.7-.7 1.8-.7 2.5 0l1.6 1.6'), dot(11.4, 7.8)))
export const ImagePlus = draw('image-plus', all(P('M12.5 4H8C5 4 3.5 5.5 3.5 8.5v7c0 3 1.5 4.5 4.5 4.5h8c3 0 4.5-1.5 4.5-4.5V12M3.8 17l3.9-3.9c.8-.8 2-.8 2.8 0l6.3 6.6M17.8 3v6M14.8 6h6'), dot(8.6, 9, 1.3)))
export const FolderOpen = path('folder-open', 'M3.4 16V8.3c0-2.3 1.5-3.9 3.8-3.9h1.9c.9 0 1.6.3 2.2 1l.8.9h4.2c2 0 3.3 1.2 3.5 3.1M3.6 17.5l2-5.8c.4-1.1 1.2-1.7 2.4-1.7h11c1.6 0 2.5 1.4 2 2.9l-1.6 4.5c-.5 1.4-1.6 2.2-3.1 2.2H6.2c-1.9 0-3.1-.8-2.6-2.1z')
export const Folder = path('folder', FOLDER)
export const Briefcase = draw('briefcase', all(R(3.2, 7.2, 17.6, 13, 4), P('M8.6 7.1v-.6c0-1.5.9-2.4 2.4-2.4h2c1.5 0 2.4.9 2.4 2.4v.6M3.4 12.4c5.4 2.5 11.8 2.5 17.2 0M12 12.9v2.2')))
export const FolderPlus = draw('folder-plus', all(P(FOLDER), P('M12 10v6M9 13h6')))
export const FolderInput = path('folder-input', 'M3.3 10.5V8.3c0-2.3 1.5-3.9 3.8-3.9h2c1 0 1.7.3 2.3 1l.8.9h4.7c2.4 0 3.9 1.6 3.9 3.9v5.4c0 2.5-1.7 4.1-4.2 4.1H13M2.5 15h7.2M7 12l2.6 2.4c.4.4.4.8 0 1.2L7 18')
export const FileText = draw('file-text', all(P(FILE), P('M9 13.2h6M9 16.6h3.6')))
export const FileDown = draw('file-down', all(P(FILE), P('M12 11.5V17M9.6 14.8l1.7 1.8c.4.4 1 .4 1.4 0l1.7-1.8')))
export const FileUp = draw('file-up', all(P(FILE), P('M12 17v-5.5M9.6 13.7l1.7-1.8c.4-.4 1-.4 1.4 0l1.7 1.8')))
export const FileJson = draw('file-json', all(P(FILE), P('M10.3 12c-1 0-1.1.5-1.1 1.4s-.2 1.1-.9 1.1c.7 0 .9.2.9 1.1s.1 1.4 1.1 1.4M13.7 12c1 0 1.1.5 1.1 1.4s.2 1.1.9 1.1c-.7 0-.9.2-.9 1.1s-.1 1.4-1.1 1.4')))
export const FilePlus2 = draw('file-plus', all(P(FILE), P('M12 11.5v6M9 14.5h6')))
export const Download = draw('download', all(P('M12 4v10.5M7.5 10.6l3.4 3.5c.6.6 1.6.6 2.2 0l3.4-3.5'), P(TRAY)))
export const Upload = draw('upload', all(P('M12 14.5V4.2M7.5 7.8l3.4-3.5c.6-.6 1.6-.6 2.2 0l3.4 3.5'), P(TRAY)))
export const Save = path('save', 'M7.5 3.5h8.1c.9 0 1.6.3 2.2.9l1.8 1.8c.6.6.9 1.3.9 2.2v8.1c0 2.5-1.5 4-4 4h-9c-2.5 0-4-1.5-4-4v-9c0-2.5 1.5-4 4-4zM8 3.8v3.4c0 .9.5 1.3 1.3 1.3h4.4c.8 0 1.3-.4 1.3-1.3V3.8M7.5 20.2v-5c0-1.2.8-2 2-2h5c1.2 0 2 .8 2 2v5')
export const PackageOpen = path('package', 'M4.5 8.4L12 4.8l7.5 3.6L12 12zM4.5 8.4l-1.7 3.4 7.3 3.6L12 12l1.9 3.4 7.3-3.6-1.7-3.4M12 12v9M4.8 13v2.6c0 1.3.7 2.3 1.9 2.8l4.2 2.1c.7.3 1.5.3 2.2 0l4.2-2.1c1.2-.5 1.9-1.5 1.9-2.8V13')
export const Library = draw('library', all(R(3.5, 4, 4.4, 16, 2), R(10, 4, 4.4, 16, 2), P('M17.3 5l3.4 14.2')))
export const Layers = path('layers', 'M10.8 3.8c.8-.4 1.6-.4 2.4 0l6.6 3.3c1 .5 1 1.7 0 2.2l-6.6 3.3c-.8.4-1.6.4-2.4 0L4.2 9.3c-1-.5-1-1.7 0-2.2zM3.8 13l7 3.5c.8.4 1.6.4 2.4 0l7-3.5M3.8 17l7 3.5c.8.4 1.6.4 2.4 0l7-3.5')
export const List = draw('list', all(P('M9 6.5h11M9 12h11M9 17.5h11'), dot(4.5, 6.5, 1.2), dot(4.5, 12, 1.2), dot(4.5, 17.5, 1.2)))

/* ——— Editar ——— */

export const Copy = draw('copy', all(R(8.5, 8.5, 12, 12, 4), P('M5.6 15.2c-1.4-.4-2.1-1.4-2.1-3V7.4c0-2.4 1.5-3.9 3.9-3.9h4.8c1.6 0 2.6.7 3 2.1')))
export const Trash2 = path('trash', 'M4 6.8h16M9 6.5V5.7c0-1.4.9-2.2 2.3-2.2h1.4c1.4 0 2.3.8 2.3 2.2v.8M6 7l.7 10.5c.15 2.3 1.4 3.5 3.7 3.5h3.2c2.3 0 3.55-1.2 3.7-3.5L18 7M10.2 11v5.5M13.8 11v5.5')
export const Pencil = path('pencil', 'M15.2 4.8c1.1-1.1 2.9-1.1 4 0s1.1 2.9 0 4l-9.8 9.8c-.4.4-.9.7-1.4.8l-3.6.8c-.7.1-1.3-.5-1.2-1.2l.8-3.6c.1-.5.4-1 .8-1.4zM13.5 6.5l4 4')
export const Pipette = path('pipette', 'M11.5 6l6.5 6.5M13.2 7.7l-7.4 7.4c-.5.5-.8 1.1-.9 1.8l-.4 2.6 2.6-.4c.7-.1 1.3-.4 1.8-.9l7.4-7.4M15 7.5l2.1-2.8c.9-1 2.4-1 3.2-.1.8.9.8 2.3-.2 3.1L17.2 10')
export const Scissors = draw('scissors', all(C(6, 6.5, 2.8), C(6, 17.5, 2.8), P('M8.2 8.3L20 18M8.2 15.7L20 6')))
export const Slice = path('slice', 'M13.5 6.5l3-3c.9-.9 2.4-.9 3.3 0l.2.2c.9.9.9 2.4 0 3.3l-8.5 8.5c-1.6 1.6-4.7 2-7.5 1.2zM3.5 20.5l4-4')
export const Replace = draw('replace', all(R(3.2, 3.2, 8.4, 8.4, 3), R(12.4, 12.4, 8.4, 8.4, 3), P('M14.5 5h1.8c2 0 3.2 1.2 3.2 3.2V9M17.3 7.5l1.6 1.7c.3.3.9.3 1.2 0l1.6-1.7M9.5 19H7.7c-2 0-3.2-1.2-3.2-3.2V15M2.3 16.5l1.6-1.7c.3-.3.9-.3 1.2 0l1.6 1.7')))
export const Wand2 = path('wand', 'M4.5 19.5L14.5 9.5M17.5 3c.25 1.9 1.1 2.75 3 3-1.9.25-2.75 1.1-3 3-.25-1.9-1.1-2.75-3-3 1.9-.25 2.75-1.1 3-3zM7.5 3.8v3M6 5.3h3M19 13.8v3M17.5 15.3h3')
/** Un trozo del aro de «Color»: es el único icono con colores propios. */
const arc = (color: string, d: string) => <path d={d} stroke={color} strokeWidth={3.8} strokeLinecap="butt" />
export const ColorRing = draw(
  'color-ring',
  all(
    arc('#ff453a', 'M12 4.4A7.6 7.6 0 0 1 18.52 8.09'),
    arc('#ff9f0a', 'M18.58 8.2A7.6 7.6 0 0 1 18.65 15.68'),
    arc('#ffd60a', 'M18.58 15.8A7.6 7.6 0 0 1 12.13 19.6'),
    arc('#30d158', 'M12 19.6A7.6 7.6 0 0 1 5.48 15.91'),
    arc('#0a84ff', 'M5.42 15.8A7.6 7.6 0 0 1 5.35 8.32'),
    arc('#bf5af2', 'M5.42 8.2A7.6 7.6 0 0 1 11.87 4.4'),
  ),
)
export const Droplet = draw('droplet', all(P('M12 3.5c3.7 4 6.4 7.2 6.4 10.6a6.4 6.4 0 0 1-12.8 0c0-3.4 2.7-6.6 6.4-10.6z'), P('M9 14.4c.15 1.6 1.25 2.8 2.8 3.05')))
export const HalfCircle = draw('half-circle', all(C(12, 12, 8.6), <path d="M12 3.4a8.6 8.6 0 0 1 0 17.2z" fill="currentColor" />))
export const Flag = path('flag', 'M5.5 21V4.8c4.2-2.4 8 2.2 13 .2v8.6c-5 2-8.8-2.6-13-.2')
export const Magnet = path('magnet', 'M4 11.5V6c0-1.2.7-2 1.9-2h1.7c1.2 0 1.9.8 1.9 2v5.5c0 1.6 1 2.7 2.5 2.7s2.5-1.1 2.5-2.7V6c0-1.2.7-2 1.9-2h1.7c1.2 0 1.9.8 1.9 2v5.5c0 5-3.3 8.5-8 8.5s-8-3.5-8-8.5zM4.2 8.5h5.1M14.7 8.5h5.1')
export const MousePointer2 = path('pointer', 'M5.2 4.2c-.6-.2-1.2.4-1 1L9 19.5c.3.9 1.5.9 1.9.1l2.3-5.1c.1-.3.4-.6.7-.7l5.1-2.3c.8-.4.8-1.6-.1-1.9z')
export const Lock = draw('lock', all(R(4.5, 10, 15, 10.8, 4.4), P('M8 10V7.6c0-2.4 1.6-4.1 4-4.1s4 1.7 4 4.1V10'), dot(12, 15.4, 1.3)))
export const LockOpen = draw('lock-open', all(R(4.5, 10, 15, 10.8, 4.4), P('M8 10V7.6c0-2.4 1.6-4.1 4-4.1 1.9 0 3.3 1 3.8 2.7'), dot(12, 15.4, 1.3)))

/* ——— Colocar ——— */

export const AlignLeft = path('align-text-left', 'M4 6h16M4 10h9M4 14h16M4 18h9')
export const AlignCenter = path('align-center', 'M4 6h16M7.5 10h9M4 14h16M7.5 18h9')
export const AlignRight = path('align-text-right', 'M4 6h16M11 10h9M4 14h16M11 18h9')
export const AlignJustify = path('align-justify', 'M4 6h16M4 10h16M4 14h16M4 18h16')
export const AlignStartHorizontal = draw('align-top', all(P('M3.5 3h17'), R(5, 6.5, 5, 13, 2.2), R(14, 6.5, 5, 8, 2.2)))
export const AlignEndHorizontal = draw('align-bottom', all(P('M3.5 21h17'), R(5, 4.5, 5, 13, 2.2), R(14, 9.5, 5, 8, 2.2)))
export const AlignStartVertical = draw('align-left', all(P('M3 3.5v17'), R(6.5, 5, 13, 5, 2.2), R(6.5, 14, 8, 5, 2.2)))
export const AlignEndVertical = draw('align-right', all(P('M21 3.5v17'), R(4.5, 5, 13, 5, 2.2), R(9.5, 14, 8, 5, 2.2)))
export const AlignCenterVertical = draw('align-center-x', all(P('M12 2.8v2.2M12 10.2v3.6M12 19v2.2'), R(5, 5, 14, 5, 2.2), R(8, 14, 8, 5, 2.2)))
export const AlignCenterHorizontal = draw('align-center-y', all(P('M2.8 12H5M10.2 12h3.6M19 12h2.2'), R(5, 5, 5, 14, 2.2), R(14, 8, 5, 8, 2.2)))
export const DistributeHorizontal = draw('distribute-x', all(P('M3.5 3.5v17M20.5 3.5v17'), R(9, 6.5, 6, 11, 2.4)))
export const DistributeVertical = draw('distribute-y', all(P('M3.5 3.5h17M3.5 20.5h17'), R(6.5, 9, 11, 6, 2.4)))
export const ArrangeRow = draw('arrange-row', all(R(2.8, 7.5, 4.8, 9, 1.9), R(9.6, 7.5, 4.8, 9, 1.9), R(16.4, 7.5, 4.8, 9, 1.9)))
export const ArrangeColumn = draw('arrange-column', all(R(7.5, 2.8, 9, 4.8, 1.9), R(7.5, 9.6, 9, 4.8, 1.9), R(7.5, 16.4, 9, 4.8, 1.9)))
export const Columns3 = draw('columns-3', all(R(2.8, 3.5, 4.8, 17, 1.9), R(9.6, 3.5, 4.8, 17, 1.9), R(16.4, 3.5, 4.8, 17, 1.9)))
export const Grid2x2 = draw('grid', all(R(3.5, 3.5, 17, 17, 5.4), P('M12 3.8v16.4M3.8 12h16.4')))
export const LayoutGrid = draw('layout-grid', all(R(3.5, 3.5, 7.2, 7.2, 2.7), R(13.3, 3.5, 7.2, 7.2, 2.7), R(3.5, 13.3, 7.2, 7.2, 2.7), R(13.3, 13.3, 7.2, 7.2, 2.7)))
/** Una lista de pasos que se reproduce: los macros. */
export const MacroIcon = draw('macro', all(P('M4 5.8h15M4 12h6.4M4 18.2h5'), P('M13.4 11.9c0-1 1-1.6 1.9-1.1l5 3.1c.8.5.8 1.7 0 2.2l-5 3.1c-.9.5-1.9-.1-1.9-1.1z')))
/** Tres cuadros de distinto tamaño: la distribución de la ventana. */
export const LayoutTres = draw('layout-tres', all(R(3.5, 3.5, 7.2, 17, 2.7), R(13.3, 3.5, 7.2, 7.2, 2.7), R(13.3, 13.3, 7.2, 7.2, 2.7)))
export const LayoutPanelLeft = draw('layout-panel', all(R(3.2, 3.8, 17.6, 16.4, 5), P('M9.5 4v16')))
export const Brackets = path('brackets', 'M8.5 3.8h-.7c-2 0-3.3 1.3-3.3 3.3v9.8c0 2 1.3 3.3 3.3 3.3h.7M15.5 3.8h.7c2 0 3.3 1.3 3.3 3.3v9.8c0 2-1.3 3.3-3.3 3.3h-.7')
export const SquareSplitHorizontal = path('split', 'M8.5 4.5h-.7C5 4.5 3.5 6 3.5 8.8v6.4c0 2.8 1.5 4.3 4.3 4.3h.7M15.5 4.5h.7c2.8 0 4.3 1.5 4.3 4.3v6.4c0 2.8-1.5 4.3-4.3 4.3h-.7M12 3v18')

/* ——— La aplicación ——— */

export const House = path('house', 'M4 10.6c0-1 .4-1.8 1.2-2.4l5-3.9c1.1-.9 2.5-.9 3.6 0l5 3.9c.8.6 1.2 1.4 1.2 2.4v5.9c0 2.2-1.4 3.6-3.6 3.6H7.6C5.4 20.1 4 18.7 4 16.5zM9.8 20v-3.6c0-1.2.8-2 2.2-2s2.2.8 2.2 2V20')
export const Settings = draw(
  'settings',
  all(
    P('M9.93 5.31l.53-2.28h3.08l.53 2.28a7 7 0 0 1 1.2.5l1.98-1.24 2.18 2.18-1.24 1.98a7 7 0 0 1 .5 1.2l2.28.53v3.08l-2.28.53a7 7 0 0 1-.5 1.2l1.24 1.98-2.18 2.18-1.98-1.24a7 7 0 0 1-1.2.5l-.53 2.28h-3.08l-.53-2.28a7 7 0 0 1-1.2-.5l-1.98 1.24-2.18-2.18 1.24-1.98a7 7 0 0 1-.5-1.2l-2.28-.53v-3.08l2.28-.53a7 7 0 0 1 .5-1.2L4.57 6.75l2.18-2.18 1.98 1.24a7 7 0 0 1 1.2-.5z'),
    C(12, 12, 3),
  ),
)
export const Settings2 = draw('sliders-two', all(P('M4 7.5h8.8M17.6 7.5H20M4 16.5h2.4M11.2 16.5H20'), C(15.2, 7.5, 2.4), C(8.8, 16.5, 2.4)))
export const SlidersHorizontal = path('sliders', 'M4 6h8M16 6h4M14 3.8v4.4M4 12h3M11 12h9M9 9.8v4.4M4 18h10M18 18h2M16 15.8v4.4')
export const Keyboard = draw('keyboard', all(R(2.8, 6, 18.4, 12, 4.4), P('M8.5 14.3h7'), dot(7, 10.2), dot(10.3, 10.2), dot(13.7, 10.2), dot(17, 10.2)))
export const User = draw('user', all(C(12, 8, 4.2), P('M4.5 20c.4-3.9 3.4-6 7.5-6s7.1 2.1 7.5 6')))
/** Varias personas: compartir y lo compartido. */
export const Mail = draw('mail', all(R(3, 4.8, 18, 14.4, 4.4), P('M6.8 9.2l3.4 2.6c1.1.8 2.5.8 3.6 0l3.4-2.6')))
export const Users = draw('users', all(C(9, 8.2, 3.7), P('M2.6 19.4c.3-3.4 2.9-5.2 6.4-5.2s6.1 1.8 6.4 5.2M15.8 4.9c1.7.3 2.8 1.6 2.8 3.3s-1.1 3-2.8 3.3M18 14.6c2 .6 3.2 2.2 3.4 4.8')))
/** Una pieza que encaja: los programas de fuera que se conectan (MCP). */
export const Puzzle = path('puzzle', 'M9.6 4.6c0-1.1.9-1.9 2-1.9s2 .8 2 1.9v.9h2.6c1.5 0 2.5 1 2.5 2.5v2.6h.9c1.1 0 1.9.9 1.9 2s-.8 2-1.9 2h-.9v2.9c0 1.5-1 2.5-2.5 2.5h-2.6v-.9c0-1.1-.9-2-2-2s-2 .9-2 2v.9H6.9c-1.5 0-2.5-1-2.5-2.5V14h.9c1.1 0 2-.9 2-2s-.9-2-2-2h-.9V8c0-1.5 1-2.5 2.5-2.5h2.7z')
/** El agente que monta videos: un cuadro con «play» y un destello. */
export const Agent = draw('agent', all(P('M12.6 4.2H8.4C5 4.2 3.4 6 3.4 9.4v6.2c0 3.4 1.8 5 5 5h6.4c3.4 0 5-1.6 5-5v-3.8'), P('M9.2 10.1c0-.8.8-1.2 1.5-.8l3.6 2.3c.6.4.6 1.2 0 1.6l-3.6 2.3c-.7.4-1.5 0-1.5-.8z'), <path d="M18 2.6c.3 2.1 1.2 3.1 3.3 3.4-2.1.3-3 1.3-3.3 3.4-.3-2.1-1.2-3.1-3.3-3.4 2.1-.3 3-1.3 3.3-3.4z" fill="currentColor" stroke="none" />))
export const Bot = draw('bot', all(R(4, 8, 16, 12, 5.4), P('M12 8V5.4M2.5 13v2M21.5 13v2M9.5 16.6c1.5.9 3.5.9 5 0'), C(12, 4.2, 1.1), dot(9, 13, 1.2), dot(15, 13, 1.2)))
export const MessageSquare = path('message', 'M8 4h8c3 0 4.5 1.5 4.5 4.5V13c0 3-1.5 4.5-4.5 4.5h-4.2l-3.6 2.9c-.8.6-1.7.1-1.7-.8v-2.3c-2-.6-3-2-3-4.3V8.5C3.5 5.5 5 4 8 4z')
