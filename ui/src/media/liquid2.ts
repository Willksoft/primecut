/** Piezas sueltas de cristal: etiquetas, iconos, campos, avisos cortos y llamadas a la acción. */
import { back, clamp, dot, DRAW, icon, out, rect, rgba, smooth, text, type Brush } from './elements'
import { appear, face, glass, idle, onGlass, spring } from './kit'

const WHITE = '#ffffff'
const font = (b: Brush, size: number, weight = 800) => {
  b.g.font = `${weight} ${size}px "DM Sans Variable", "DM Sans", "Segoe UI", sans-serif`
}
const wide = (b: Brush, value: string, size: number, weight = 800) => {
  font(b, size, weight)
  return b.g.measureText(value).width
}
const label = (b: Brush, value: string, x: number, y: number, size: number, weight = 800, align: CanvasTextAlign = 'center') =>
  onGlass(b, () => text(b, value, x, y, size, WHITE, weight, align))
const glyph = (b: Brush, name: string, x: number, y: number, size: number) => onGlass(b, () => icon(b, name, x, y, size, WHITE, 2.2))
const named = (b: Brush) => b.title.graphic?.icon ?? 'sparkles'
function show(b: Brush, draw: () => void, usual = 'resorte'): void {
  b.g.save()
  idle(b, 0, 7)
  if (appear(b, 0, 0, 0, usual)) draw()
  b.g.restore()
}

DRAW['lg-chip'] = (b) => {
  show(b, () => {
    const w = wide(b, b.title.text, 40) + 150
    glass(b, -w / 2, -45, w, 90, 45)
    glyph(b, named(b), -w / 2 + 56, 0, 42)
    label(b, b.title.text, 32, 2, 40)
  }, 'rebote')
}

DRAW['lg-icon'] = (b) => {
  show(b, () => {
    const press = b.t > 1.4 && b.t < 1.6 ? 0.9 : 1
    b.g.save()
    b.g.scale(press, press)
    glass(b, -90, -90, 180, 180, 56)
    glyph(b, named(b), 0, 0, 92)
    b.g.restore()
    const p = (b.t - 1.4) / 0.6
    if (p > 0 && p < 1) dot(b, 0, 0, 40 + 120 * out(p), rgba(WHITE, 0.3 * (1 - p)))
    if (b.title.text) label(b, b.title.text, 0, 140, 36)
  }, 'elastico')
}

DRAW['lg-input'] = (b) => {
  const typed = Array.from(b.second).slice(0, Math.max(0, Math.floor((b.t - 0.7) * 17))).join('')
  const w = Math.min(b.frame.w * 0.9, 760)
  show(b, () => {
    if (b.title.text) label(b, b.title.text, -w / 2 + 30, -94, 32, 800, 'left')
    glass(b, -w / 2, -56, w, 112, 36)
    glyph(b, named(b), -w / 2 + 58, 0, 42)
    font(b, 36, 600)
    const length = b.g.measureText(typed).width
    label(b, typed, -w / 2 + 108, 2, 36, 600, 'left')
    if (Math.floor(b.t * 2.4) % 2 === 0 || typed.length < b.second.length) rect(b, -w / 2 + 114 + length, -26, 4, 52, 2, b.accent)
  })
}

DRAW['lg-toast'] = (b) => {
  const w = wide(b, b.title.text, 38) + 190
  const done = b.t > 0.7
  show(b, () => {
    glass(b, -w / 2, -60, w, 120, 60)
    const s = done ? back((b.t - 0.7) / 0.45) : 0
    glass(b, -w / 2 + 14, -46, 92, 92, 46, b.accent, 3.4)
    if (s > 0) glyph(b, named(b), -w / 2 + 60, 0, 48 * s)
    label(b, b.title.text, -w / 2 + 130, 2, 38, 800, 'left')
  }, 'bajar')
}

DRAW['lg-cta'] = (b) => {
  const w = Math.max(wide(b, b.title.text, 46), wide(b, b.second, 26, 600)) + 270
  show(b, () => {
    const tall = b.second ? 156 : 128
    glass(b, -w / 2, -tall / 2, w, tall, tall / 2)
    glass(b, -w / 2 + 14, -tall / 2 + 14, tall - 28, tall - 28, tall / 2, b.accent, 3.4)
    glyph(b, named(b), -w / 2 + tall / 2, 0, 56)
    label(b, b.title.text, -w / 2 + tall + 14, b.second ? -22 : 3, 46, 800, 'left')
    if (b.second) label(b, b.second, -w / 2 + tall + 14, 32, 26, 600, 'left')
    // La flecha insiste.
    glyph(b, 'chevron-right', w / 2 - 62 + Math.max(0, Math.sin(b.t * 5)) * 14, 0, 52)
  })
}

DRAW['lg-follow'] = (b) => {
  const [handle = '@tucuenta', action = 'Seguir', done = 'Siguiendo'] = b.second.split('\n')
  const followed = b.t > 1.9
  const w = Math.max(wide(b, b.title.text, 38), wide(b, handle, 28, 600)) + 420
  show(b, () => {
    glass(b, -w / 2, -76, w, 152, 76)
    face(b, 0, -w / 2 + 78, 0, 54, b.title.text)
    label(b, b.title.text, -w / 2 + 154, -20, 38, 800, 'left')
    label(b, handle, -w / 2 + 154, 28, 28, 600, 'left')
    b.g.save()
    b.g.translate(w / 2 - 130, 0)
    const press = b.t > 1.9 && b.t < 2.08 ? 0.9 : 1
    b.g.scale(press, press)
    glass(b, -112, -44, 224, 88, 44, followed ? WHITE : b.accent, followed ? 1 : 3.6)
    label(b, followed ? done : action, 0, 2, 30)
    b.g.restore()
  })
}

DRAW['lg-banner'] = (b) => {
  const w = Math.min(b.frame.w * 0.94, 1300)
  show(b, () => {
    glass(b, -w / 2, -110, w, 220, 60)
    const size = Math.min(72, (72 * (w - 340)) / Math.max(1, wide(b, b.title.text, 72)))
    glass(b, -w / 2 + 30, -80, 160, 160, 46, b.accent, 3.4)
    glyph(b, named(b), -w / 2 + 110, 0, 86)
    label(b, b.title.text, -w / 2 + 220, b.second ? -28 : 4, size, 800, 'left')
    if (b.second) label(b, b.second, -w / 2 + 220, 44, 34, 600, 'left')
  }, 'subir')
}

DRAW['lg-countdown'] = (b) => {
  const left = Math.max(0, (b.value || 93784) - Math.floor(b.t))
  const parts = [
    [Math.floor(left / 86400), 'días'], [Math.floor(left / 3600) % 24, 'horas'], [Math.floor(left / 60) % 60, 'min'], [left % 60, 'seg'],
  ] as const
  show(b, () => {
    if (b.title.text) label(b, b.title.text, 0, -150, 46)
    parts.forEach(([amount, name], i) => {
      b.g.save()
      b.g.translate(-282 + i * 188, 0)
      if (appear(b, i, 0.15, 0.1, 'rebote')) {
        const beat = i === 3 ? 1 + 0.06 * Math.max(0, 1 - (b.t % 1) * 5) : 1
        b.g.scale(beat, beat)
        glass(b, -82, -94, 164, 188, 40, i === 3 ? b.accent : WHITE, i === 3 ? 2.6 : 1)
        label(b, String(amount).padStart(2, '0'), 0, -12, 76)
        label(b, name, 0, 58, 26, 600)
      }
      b.g.restore()
    })
    void [clamp, smooth, spring]
  })
}
