/**
 * Clics: el cursor viaja en curva, pulsa y estalla algo; arrastra, selecciona y desplaza.
 * El punto donde se hace clic es el de la capa: se arrastra sobre el video hasta lo que
 * se quiera señalar. En `style` van cursor, efecto y desde dónde llega: «mano|ondas|br».
 */
import { back, clamp, DRAW, over, rgba, smooth, type Brush } from './elements'
import { photo } from './kit'
import { burst, curve, expoInOut, expoOut, glyph, ground, lift, mixed, phase, pill, pointer, rows, springy, travel, write } from './stage'

function choice(b: Brush, kind = 'flecha', effect = 'ondas'): { kind: string; effect: string; from: [number, number] } {
  const [a, e, f] = (b.title.graphic?.style ?? '').split('|')
  const starts: Record<string, [number, number]> = { br: [420, 330], bl: [-420, 330], tr: [420, -330], tl: [-420, -330], r: [520, 40], b: [60, 450] }
  return { kind: a || kind, effect: e || effect, from: starts[f] ?? starts.br }
}

const label = (b: Brush, usual: string) => b.title.text.trim() || usual

/**
 * Un viaje con sus clics: llega en `at`, pulsa (varias veces si hace falta) y se va.
 * Se repite cada `every` segundos.
 */
function click(b: Brush, options: { kind?: string; effect?: string; times?: number; every?: number; size?: number } = {}): number {
  const { kind, effect, from } = choice(b, options.kind, options.effect)
  const every = Math.max(1.2, b.title.graphic?.interval ?? options.every ?? 2.4)
  const t = b.t % every
  const arrive = 0.8
  const times = options.times ?? 1
  let press = 0
  for (let i = 0; i < times; i++) {
    const at = arrive + i * 0.22
    press = Math.max(press, 1 - Math.abs(t - at) / 0.09)
    burst(b, effect, 0, 0, phase(t, at, 0.75), options.size ?? 1)
  }
  const leave = expoInOut(phase(t, every - 0.5, 0.5))
  const [x, y] = leave > 0 ? travel([0, 0], from, leave, -0.2) : travel(from, [0, 0], t / arrive)
  b.g.save()
  b.g.globalAlpha *= clamp(t * 6) * (1 - smooth((leave - 0.6) / 0.4))
  pointer(b, kind, x, y, 2, press)
  b.g.restore()
  return t - arrive
}

DRAW['cl-click'] = (b) => void click(b)
DRAW['cl-double'] = (b) => void click(b, { times: 2, effect: 'ondas' })
DRAW['cl-rings'] = (b) => void click(b, { effect: 'anillos' })
DRAW['cl-squares'] = (b) => void click(b, { effect: 'cuadros', kind: 'mano' })
DRAW['cl-spark'] = (b) => void click(b, { effect: 'chispas' })
DRAW['cl-shock'] = (b) => void click(b, { effect: 'choque', kind: 'blanca' })
DRAW['cl-flash'] = (b) => void click(b, { effect: 'brillo', kind: 'acento' })
DRAW['cl-tap'] = (b) => void click(b, { effect: 'ondas', kind: 'toque', every: 1.6 })

DRAW['cl-button'] = (b) => {
  const [text = 'Empezar', done = 'Listo'] = rows(b.title.text)
  const every = 3
  const t = b.t % every
  const pressed = t - 0.8
  const w = 420
  const ok = phase(t, 1.15, 0.35)
  const dip = 1 - 0.08 * clamp(1 - Math.abs(pressed) / 0.12)
  b.g.save()
  b.g.scale(dip * back(phase(b.t, 0, 0.45)), dip * back(phase(b.t, 0, 0.45)))
  lift(b, 46, rgba(b.accent, 0.6))
  // El botón se encoge hasta ser un círculo con su señal.
  const width = mixed(w, 130, expoInOut(ok))
  pill(b, 0, 0, width, 130, b.accent)
  ground(b)
  if (ok < 0.5) write(b, text, 0, 4, 52, over(b.accent))
  else {
    glyph(b, 'check', 0, 0, 78 * back(phase(t, 1.35, 0.35)), over(b.accent), 3)
    b.g.globalAlpha *= phase(t, 1.5, 0.3)
    write(b, done, 0, 130, 48, b.panel)
  }
  b.g.restore()
  click(b, { effect: 'ondas', every })
}

DRAW['cl-multi'] = (b) => {
  const spots: [number, number][] = [[-360, -140], [120, -210], [330, 120], [-130, 190]]
  const every = 0.85
  const total = every * spots.length
  const t = b.t % total
  const i = Math.floor(t / every)
  const local = t - i * every
  const from = spots[(i + spots.length - 1) % spots.length]
  const { kind, effect } = choice(b, 'flecha', 'ondas')
  spots.forEach(([x, y], n) => {
    lift(b, 26)
    pill(b, x, y, 190, 100, n === i && local > 0.55 ? b.accent : b.panel, 28)
    ground(b)
    write(b, rows(b.second)[n] ?? String(n + 1), x, y + 3, 40, n === i && local > 0.55 ? over(b.accent) : b.ink)
  })
  burst(b, effect, ...spots[i], phase(local, 0.55, 0.3), 0.8)
  const [x, y] = travel(from, spots[i], local / 0.55, i % 2 ? 0.25 : -0.25)
  pointer(b, kind, x + 14, y + 14, 1.4, clamp(1 - Math.abs(local - 0.57) / 0.08))
}

DRAW['cl-hover'] = (b) => {
  const names = rows(b.second)
  const list = names.length ? names.slice(0, 4) : ['Plan', 'Crear', 'Publicar']
  const w = 300
  const gap = 34
  const total = list.length * w + (list.length - 1) * gap
  const s = Math.min(1, (b.frame.w * 0.92) / total)
  b.g.scale(s, s)
  const every = 3.4
  const t = b.t % every
  const along = expoInOut(phase(t, 0.5, 1.6))
  const x = mixed(-total / 2 + w / 2, total / 2 - w / 2, along)
  list.forEach((name, i) => {
    const cx = -total / 2 + w / 2 + i * (w + gap)
    const near = clamp(1 - Math.abs(cx - x) / w)
    const k = springy(phase(b.t, i * 0.1, 0.8))
    b.g.save()
    b.g.translate(cx, -near * 22)
    b.g.scale(k * (1 + near * 0.08), k * (1 + near * 0.08))
    lift(b, 30 + near * 30, near > 0.3 ? rgba(b.accent, 0.7) : undefined)
    pill(b, 0, 0, w, 190, near > 0.5 ? b.accent : b.panel, 34)
    ground(b)
    write(b, name, 0, 3, 46, near > 0.5 ? over(b.accent) : b.ink)
    b.g.restore()
  })
  const done = t > 2.4
  if (done) burst(b, 'ondas', x, 40, phase(t, 2.4, 0.7))
  pointer(b, 'mano', x + 30, mixed(240, 50, expoOut(phase(t, 0, 0.5))), 1.5, clamp(1 - Math.abs(t - 2.42) / 0.09))
}

function dragged(b: Brush, file: boolean): void {
  const every = 3.6
  const t = b.t % every
  const start: [number, number] = [-420, 210]
  const end: [number, number] = [230, -20]
  const grab = 0.7
  const drop = 2.05
  const move = expoInOut(phase(t, grab, drop - grab))
  const [ix, iy] = curve(start, [-260, -260], [100, -300], end, move)
  // Dónde se suelta: se ilumina al acercarse y late al caer.
  const near = smooth((move - 0.6) / 0.4)
  lift(b, 40)
  pill(b, end[0] + 90, end[1], 520, 250, rgba(b.ink, 0.92), 40)
  ground(b)
  b.g.setLineDash([18, 14])
  b.g.lineWidth = 5
  b.g.strokeStyle = rgba(b.accent, 0.35 + 0.65 * near)
  b.g.beginPath()
  b.g.roundRect(end[0] - 95, end[1] - 95, 190, 190, 30)
  b.g.stroke()
  b.g.setLineDash([])
  write(b, label(b, 'Suelta aquí'), end[0] + 215, end[1], 38, rgba(b.panel, 0.75), 600)
  burst(b, choice(b, 'abierta', 'cuadros').effect, ...end, phase(t, drop, 0.8), 0.85)

  const held = t > grab && t < drop
  const size = 160 * (held ? 1.08 : 1)
  b.g.save()
  b.g.translate(ix, iy)
  b.g.rotate(held ? Math.sin(move * Math.PI) * -0.14 : 0)
  if (t > drop) b.g.scale(1 + 0.12 * Math.sin(phase(t, drop, 0.3) * Math.PI), 1 + 0.12 * Math.sin(phase(t, drop, 0.3) * Math.PI))
  lift(b, held ? 60 : 26)
  if (file) {
    pill(b, 0, 0, size * 0.82, size, b.panel, 20)
    ground(b)
    glyph(b, 'file', 0, -8, size * 0.48, b.ink, 1.8)
    write(b, 'guion.pdf', 0, size * 0.34, 22, b.ink, 700)
  } else {
    pill(b, 0, 0, size, size, b.panel, 26)
    ground(b)
    photo(b, 0, 0, 0, size - 14, size - 14, 20)
  }
  b.g.restore()

  // La mano llega, agarra, lleva y suelta.
  const hand: [number, number] =
    t < grab ? travel([-250, 460], start, phase(t, 0, grab * 0.9)) : t < drop ? [ix, iy] : travel(end, [end[0] + 320, end[1] + 300], phase(t, drop + 0.35, 0.8))
  pointer(b, held ? 'puno' : 'abierta', hand[0] + 34, hand[1] + 34, 1.7, held ? 0.4 : 0)
}
DRAW['cl-drag'] = (b) => dragged(b, false)
DRAW['cl-dragfile'] = (b) => dragged(b, true)

DRAW['cl-select'] = (b) => {
  const value = label(b, 'Selecciona la frase que importa')
  b.g.font = '800 68px "DM Sans Variable", "DM Sans", sans-serif'
  const w = b.g.measureText(value).width
  const s = Math.min(1, (b.frame.w * 0.88) / (w + 80))
  b.g.scale(s, s)
  const every = 3.2
  const t = b.t % every
  const p = expoInOut(phase(t, 0.7, 1.2))
  lift(b, 40)
  pill(b, 0, 0, w + 80, 150, b.panel, 30)
  ground(b)
  pill(b, -w / 2 + (w * p) / 2, 0, w * p, 88, rgba(b.accent, 0.75), 8)
  write(b, value, 0, 4, 68, b.ink)
  const [x, y] = t < 0.7 ? travel([-w / 2 - 220, 260], [-w / 2, 20], t / 0.65) : [-w / 2 + w * p, 20]
  pointer(b, 'flecha', x, y, 1.4, t > 0.7 && p < 1 ? 0.6 : 0)
}

DRAW['cl-scroll'] = (b) => {
  const items = rows(b.second)
  const list = items.length ? items : ['Anuncio de producto', 'Video para redes', 'Presentación', 'Historia', 'Tráiler', 'Intro de canal', 'Resumen']
  const every = 4
  const t = b.t % every
  const move = expoInOut(phase(t, 0.7, 1.4))
  const back2 = expoInOut(phase(t, every - 0.6, 0.6))
  const offset = -320 * move * (1 - back2)
  lift(b, 50)
  pill(b, 0, 0, 640, 520, b.panel, 44)
  ground(b)
  b.g.save()
  b.g.beginPath()
  b.g.roundRect(-300, -230, 600, 460, 30)
  b.g.clip()
  list.forEach((name, i) => {
    const y = -180 + i * 110 + offset
    pill(b, 0, y, 580, 90, rgba(b.ink, 0.07), 22)
    pill(b, -240, y, 56, 56, b.accent, 14)
    write(b, name, -190, y + 2, 36, b.ink, 700, 'left')
  })
  b.g.restore()
  const finger = t < 0.7 ? travel([260, 420], [180, 160], t / 0.65) : ([180, 160 - 260 * move] as [number, number])
  b.g.save()
  b.g.globalAlpha *= 1 - phase(t, 2.3, 0.4)
  pointer(b, 'toque', finger[0], finger[1], 1.3, move > 0 && move < 1 ? 0.5 : 0)
  b.g.restore()
}

DRAW['cl-swipe'] = (b) => {
  const every = 2
  const t = b.t % every
  const index = Math.floor(b.t / every)
  const move = expoInOut(phase(t, 0.45, 0.75))
  const card = (i: number, x: number, angle: number, alpha: number) => {
    b.g.save()
    b.g.translate(x, 0)
    b.g.rotate(angle)
    b.g.globalAlpha *= alpha
    lift(b, 50)
    pill(b, 0, 0, 420, 540, b.panel, 46)
    ground(b)
    photo(b, i, 0, -20, 388, 468, 32)
    write(b, rows(b.second)[i % Math.max(1, rows(b.second).length)] ?? label(b, 'Desliza'), 0, 242, 34, b.ink, 800)
    b.g.restore()
  }
  card(index + 1, 0, 0, 1)
  card(index, -820 * move, -0.4 * move, 1 - smooth((move - 0.7) / 0.3))
  b.g.save()
  b.g.globalAlpha *= clamp(1 - Math.abs(t - 0.8) / 0.7)
  pointer(b, 'toque', mixed(200, -200, move), 130, 1.5, 0.4)
  b.g.restore()
}

DRAW['cl-longpress'] = (b) => {
  const every = 3
  const t = b.t % every
  const hold = phase(t, 0.7, 1.3)
  lift(b, 40)
  pill(b, 0, 0, 220, 220, hold >= 1 ? b.accent : b.panel, 60)
  ground(b)
  glyph(b, hold >= 1 ? 'check' : 'sparkles', 0, 0, 100, hold >= 1 ? over(b.accent) : b.ink, 2.2)
  if (hold > 0 && hold < 1) {
    b.g.beginPath()
    b.g.arc(0, 0, 160, -Math.PI / 2, -Math.PI / 2 + hold * Math.PI * 2)
    b.g.strokeStyle = b.accent
    b.g.lineWidth = 16
    b.g.lineCap = 'round'
    b.g.stroke()
  }
  burst(b, 'choque', 0, 0, phase(t, 2, 0.6), 0.9)
  b.g.globalAlpha *= 1 - phase(t, 2.4, 0.4)
  const [x, y] = travel([300, 380], [30, 40], t / 0.65)
  pointer(b, 'mano', x, y, 1.6, hold > 0 && hold < 1 ? 1 : 0)
}

DRAW['cl-toggle'] = (b) => {
  const every = 2.6
  const t = b.t % every
  const on = expoInOut(phase(t, 0.85, 0.35)) * (1 - expoInOut(phase(t, every - 0.35, 0.3)))
  const text = label(b, 'Modo automático')
  lift(b, 44)
  pill(b, 0, 0, 720, 170, b.panel, 48)
  ground(b)
  write(b, text, -320, 3, 46, b.ink, 700, 'left')
  pill(b, 250, 0, 150, 86, rgba(b.ink, 0.16))
  b.g.globalAlpha = on
  pill(b, 250, 0, 150, 86, b.accent)
  b.g.globalAlpha = 1
  lift(b, 14)
  pill(b, 218 + 64 * on, 0, 70, 70, '#ffffff')
  ground(b)
  burst(b, 'ondas', 250, 0, phase(t, 0.85, 0.6), 0.8)
  const [x, y] = travel([480, 330], [265, 22], t / 0.75)
  pointer(b, 'mano', x, y, 1.5, clamp(1 - Math.abs(t - 0.87) / 0.09))
}

DRAW['cl-menu'] = (b) => {
  const options = rows(b.second)
  const list = options.length ? options.slice(0, 5) : ['Retro', 'Minimalista', 'Neón', 'Cine']
  const every = 3.8
  const t = b.t % every
  const open = springy(phase(t, 0.75, 0.8)) * (1 - phase(t, every - 0.3, 0.3))
  const pick = Math.min(2, list.length - 1)
  const picked = t > 2.35
  lift(b, 40)
  pill(b, 0, -210, 460, 110, picked ? b.accent : b.panel, 30)
  ground(b)
  write(b, picked ? list[pick] : label(b, 'Elige un estilo'), -30, -207, 40, picked ? over(b.accent) : b.ink, 700)
  glyph(b, 'chevron-down', 175, -210, 40, picked ? over(b.accent) : b.ink, 2.4)
  burst(b, 'ondas', 0, -210, phase(t, 0.75, 0.5), 0.7)
  if (open > 0.01 && t < 2.5) {
    const h = list.length * 88 + 24
    b.g.save()
    b.g.translate(0, -140)
    b.g.scale(1, open)
    lift(b, 50)
    pill(b, 0, h / 2, 460, h, b.panel, 30)
    ground(b)
    list.forEach((name, i) => {
      const over2 = i === pick && t > 1.75
      if (over2) pill(b, 0, 56 + i * 88, 430, 78, rgba(b.accent, 0.8), 20)
      write(b, name, -185, 59 + i * 88, 36, b.ink, 700, 'left')
    })
    b.g.restore()
  }
  const target: [number, number] = [60, -140 + 56 + pick * 88]
  const [x, y] = t < 1.1 ? travel([380, 300], [60, -190], t / 0.7) : travel([60, -190], target, phase(t, 1.2, 0.65), 0.15)
  pointer(b, 'flecha', x, y, 1.4, Math.max(clamp(1 - Math.abs(t - 0.75) / 0.09), clamp(1 - Math.abs(t - 2.3) / 0.09)))
}

DRAW['cl-slider'] = (b) => {
  const every = 3.4
  const t = b.t % every
  const v = mixed(0.15, 0.86, expoInOut(phase(t, 0.8, 1.4))) - 0.71 * expoInOut(phase(t, every - 0.6, 0.6))
  lift(b, 44)
  pill(b, 0, 0, 760, 230, b.panel, 48)
  ground(b)
  write(b, label(b, 'Intensidad'), -320, -50, 42, b.ink, 700, 'left')
  write(b, `${Math.round(v * 100)} %`, 320, -50, 46, b.ink, 800, 'right')
  pill(b, 0, 45, 640, 22, rgba(b.ink, 0.14))
  pill(b, -320 + 320 * v, 45, 640 * v, 22, b.accent)
  const knob = -320 + 640 * v
  lift(b, 18)
  pill(b, knob, 45, 66, 66, '#ffffff')
  ground(b)
  const [x, y] = t < 0.8 ? travel([-420, 330], [-224, 60], t / 0.72) : [knob, 60]
  pointer(b, t > 0.8 && t < 2.2 ? 'puno' : 'mano', x + 8, y, 1.5)
}

DRAW['cl-check'] = (b) => {
  const options = rows(b.second)
  const list = options.length ? options.slice(0, 4) : ['Guion', 'Imágenes', 'Voz', 'Música']
  const every = 0.75
  const total = every * list.length + 1
  const t = b.t % total
  const h = list.length * 112 + 40
  lift(b, 46)
  pill(b, 0, 0, 640, h, b.panel, 46)
  ground(b)
  list.forEach((name, i) => {
    const y = -h / 2 + 76 + i * 112
    const done = phase(t, i * every + 0.5, 0.3)
    pill(b, -240, y, 68, 68, done > 0 ? b.accent : rgba(b.ink, 0.12), 18)
    if (done > 0) glyph(b, 'check', -240, y, 46 * back(done), over(b.accent), 3.4)
    write(b, name, -180, y + 3, 42, b.ink, 700, 'left')
    burst(b, 'ondas', -240, y, phase(t, i * every + 0.5, 0.45), 0.5)
  })
  const i = Math.min(list.length - 1, Math.floor(t / every))
  const at = (n: number): [number, number] => [-228, -h / 2 + 90 + n * 112]
  const [x, y] = travel(i ? at(i - 1) : [260, 360], at(i), phase(t, i * every, 0.48), 0.2)
  pointer(b, 'mano', x, y, 1.4, clamp(1 - Math.abs(t - i * every - 0.52) / 0.08))
}
