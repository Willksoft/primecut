/**
 * Exportar en la demo web: sin FFmpeg, se reproduce el proyecto de principio a fin y se graba lo que pinta el visor
 * con todo su sonido (MediaRecorder). Tarda lo que dura el video y sale a la medida del visor.
 */
import { player } from './store'

/** Por orden: MP4 donde el navegador lo graba (Chrome y Edge recientes, Safari) y, si no, WebM. */
const FORMATS = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']

export function recordingFormat(): { mime: string; extension: 'mp4' | 'webm' } | null {
  if (typeof MediaRecorder === 'undefined') return null
  const mime = FORMATS.find((f) => MediaRecorder.isTypeSupported(f))
  return mime ? { mime, extension: mime.startsWith('video/mp4') ? 'mp4' : 'webm' } : null
}

/** Graba el proyecto entero. `onProgress` va de 0 a 1; `signal` lo cancela (y entonces se rechaza). */
export async function recordProject(onProgress: (fraction: number) => void, signal: AbortSignal): Promise<{ blob: Blob; extension: 'mp4' | 'webm' }> {
  const format = recordingFormat()
  if (!format) throw new Error('Este navegador no puede grabar video. Prueba con Chrome, Edge o Safari al día.')
  const length = player.duration
  if (!(length > 0)) throw new Error('El proyecto está vacío.')
  const tap = player.recordingTap()
  if (!tap) throw new Error('No se encontró el visor.')
  const backdrop = player.backdrop
  player.backdrop = 'black'
  player.pause()
  player.seek(0)
  const video = tap.canvas.captureStream(30)
  const stream = new MediaStream([...video.getVideoTracks(), ...tap.audio.getAudioTracks()])
  const recorder = new MediaRecorder(stream, { mimeType: format.mime, videoBitsPerSecond: 10_000_000, audioBitsPerSecond: 192_000 })
  const chunks: Blob[] = []
  recorder.ondataavailable = (e) => {
    if (e.data.size) chunks.push(e.data)
  }
  const stopped = new Promise<void>((resolve) => {
    recorder.onstop = () => resolve()
  })
  try {
    // Un momento para que el visor pinte el primer cuadro antes de empezar a grabar.
    await new Promise((resolve) => setTimeout(resolve, 300))
    recorder.start(1000)
    await player.play(1)
    let started = false
    await new Promise<void>((resolve, reject) => {
      const timer = window.setInterval(() => {
        if (signal.aborted) {
          window.clearInterval(timer)
          reject(new DOMException('Cancelada', 'AbortError'))
          return
        }
        if (player.playing) started = true
        onProgress(Math.min(1, player.time / length))
        // Llega al final: el reproductor se para solo (o ya pasó del último cuadro).
        if ((started && !player.playing) || player.time >= length - 1 / 60) {
          window.clearInterval(timer)
          resolve()
        }
      }, 100)
    })
    // El último cuadro también tiene que entrar.
    await new Promise((resolve) => setTimeout(resolve, 250))
  } finally {
    player.pause()
    if (recorder.state !== 'inactive') recorder.stop()
    await stopped
    for (const track of stream.getTracks()) track.stop()
    tap.release()
    player.backdrop = backdrop
  }
  if (signal.aborted) throw new DOMException('Cancelada', 'AbortError')
  onProgress(1)
  return { blob: new Blob(chunks, { type: format.mime.split(';')[0] }), extension: format.extension }
}

/** Baja el archivo grabado con el nombre del proyecto. */
export function saveRecording(blob: Blob, name: string, extension: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${name.replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'Prime Cut Pro'}.${extension}`
  document.body.append(link)
  link.click()
  link.remove()
  // El navegador ya tiene el archivo; se suelta la memoria un poco después.
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
