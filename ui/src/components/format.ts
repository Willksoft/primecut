/** mm:ss.cc, redondeando en centésimas para que 12 s no se vean como 11,99. */
export function timecode(seconds: number): string {
  const total = Math.round(seconds * 100)
  const m = Math.floor(total / 6000)
  const s = Math.floor(total / 100) % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(total % 100).padStart(2, '0')}`
}

/** Código de tiempo de edición: horas:minutos:segundos:cuadros. */
export function frames(seconds: number, fps: number): string {
  const rate = Math.round(fps) || 30
  const total = Math.floor(seconds * (fps || 30) + 0.01)
  const parts = [
    Math.floor(total / (rate * 3600)),
    Math.floor(total / (rate * 60)) % 60,
    Math.floor(total / rate) % 60,
    total % rate,
  ]
  return parts.map((n) => String(n).padStart(2, '0')).join(':')
}

/** Duración corta: 3:07 o 1:02:15. */
export function clock(seconds: number): string {
  const total = Math.round(seconds)
  const h = Math.floor(total / 3600)
  const m = Math.floor(total / 60) % 60
  const s = String(total % 60).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`
}
