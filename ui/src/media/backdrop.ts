/**
 * Fondo propio desenfocado detrás de una pieza, como una cámara con poca profundidad de
 * campo: la foto, unas luces o un color suave. Se queda casi quieto mientras la cámara de
 * la pieza se mueve, y esa diferencia es la que da profundidad.
 */
import { sampleOf, picture } from './samples'
import type { Size } from '../model/compose'
import type { Title } from '../model/title'
import { pictures } from './pictures'

type G = OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D

/**
 * Desenfocar a tamaño completo cada cuadro es muy caro: se desenfoca una vez una copia
 * pequeñita y luego se estira.
 */
const soft = new WeakMap<ImageBitmap, OffscreenCanvas>()

function blurred(image: ImageBitmap): OffscreenCanvas {
  let made = soft.get(image)
  if (made) return made
  const width = 96
  const height = Math.max(2, Math.round((image.height * width) / image.width))
  const small = new OffscreenCanvas(width, height)
  const s = small.getContext('2d')!
  s.filter = 'blur(3px) saturate(1.2)'
  s.drawImage(image, -6, -6, width + 12, height + 12)
  made = new OffscreenCanvas(width * 4, height * 4)
  const m = made.getContext('2d')!
  m.imageSmoothingQuality = 'high'
  m.filter = 'blur(6px)'
  m.drawImage(small, -8, -8, made.width + 16, made.height + 16)
  soft.set(image, made)
  return made
}

const hash = (n: number) => {
  const v = Math.sin(n * 127.1 + 11.7) * 43758.5453
  return v - Math.floor(v)
}
const rgba = (hex: string, alpha: number) => {
  const part = (at: number) => parseInt(hex.slice(at, at + 2), 16)
  return `rgba(${part(1)}, ${part(3)}, ${part(5)}, ${alpha})`
}

export function backdrop(g: G, title: Title, size: Size, t: number): void {
  const graphic = title.graphic!
  if (!graphic.back) return
  const { width: W, height: H } = size
  const [accent = '#c6f432'] = graphic.colors ?? []
  const image = graphic.images?.length ? picture(graphic.images[0]) : graphic.back === 'foto' ? sampleOf(graphic.kind, 0) : undefined
  g.save()
  if (graphic.back === 'foto' && image) {
    const small = blurred(image)
    const scale = Math.max(W / small.width, H / small.height) * (1.08 + 0.015 * Math.sin(t * 0.5))
    g.imageSmoothingQuality = 'high'
    g.drawImage(small, (W - small.width * scale) / 2, (H - small.height * scale) / 2, small.width * scale, small.height * scale)
    g.fillStyle = 'rgba(8,10,16,0.42)'
    g.fillRect(0, 0, W, H)
  } else {
    g.fillStyle = graphic.back === 'color' ? rgba(accent, 1) : '#0d1017'
    g.fillRect(0, 0, W, H)
    // Luces fuera de foco: discos grandes y blandos que flotan.
    const count = graphic.back === 'color' ? 7 : 16
    for (let i = 0; i < count; i++) {
      const r = Math.min(W, H) * (0.07 + 0.17 * hash(i + 5))
      const x = W * hash(i) + Math.sin(t * 0.4 + i) * r * 0.5
      const y = H * hash(i + 31) + Math.cos(t * 0.3 + i * 2) * r * 0.4
      const color = graphic.back === 'color' ? (i % 2 ? '#ffffff' : '#000000') : [accent, '#ffffff', '#6a5cff', '#ff6b8a'][i % 4]
      const glow = g.createRadialGradient(x, y, r * 0.2, x, y, r)
      glow.addColorStop(0, rgba(color, graphic.back === 'color' ? 0.2 : 0.42))
      glow.addColorStop(0.7, rgba(color, graphic.back === 'color' ? 0.1 : 0.22))
      glow.addColorStop(1, rgba(color, 0))
      g.fillStyle = glow
      g.fillRect(x - r, y - r, r * 2, r * 2)
    }
  }
  g.restore()
}
